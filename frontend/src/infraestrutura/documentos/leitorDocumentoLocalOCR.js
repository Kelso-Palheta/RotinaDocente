/**
 * Infraestrutura — IA-03 B3.2a: Leitura local por página de PDF (PDF.js) e OCR impresso local (Tesseract v7)
 * Camada: src/infraestrutura/documentos/
 *
 * Nunca importa headers/provedores de IA, nunca chama /api/extrair ou /api/maritaca
 * e nunca envia conteúdo documental ou nomes de alunos pela rede.
 */

import {
  LIMITE_PAGINAS_OCR_ALUNOS,
  validarArquivoImportacaoAlunos,
} from '@/dominio/diario/importacaoAlunosLocal';

async function carregarPdfjsPadrao() {
  const mod = await import('@/utils/atividades/pdfExtractor');
  return mod.getPdfjsLib();
}

export const RECURSOS_ESTATICOS_OCR_LOCAL = Object.freeze([
  Object.freeze({
    recurso: 'worker_tesseract_v7_browser',
    tipo: 'script_worker_estatico',
    origemPadrao: 'https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js',
    contemPII: false,
  }),
  Object.freeze({
    recurso: 'core_wasm_tesseract',
    tipo: 'wasm_engine_estatico',
    origemPadrao: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@v7.0.0',
    contemPII: false,
  }),
  Object.freeze({
    recurso: 'modelo_idioma_por',
    tipo: 'traineddata_estatico',
    origemPadrao: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz',
    contemPII: false,
  }),
]);

function criarCanvasDom() {
  if (typeof document === 'undefined') {
    throw new Error('Ambiente visual indisponível para renderizar páginas de PDF.');
  }
  return document.createElement('canvas');
}

async function criarWorkerTesseractPadrao() {
  const mod = await import('tesseract.js');
  const createWorker = mod.createWorker || mod.default?.createWorker;
  if (typeof createWorker !== 'function') {
    throw new Error('Worker de OCR local indisponível.');
  }
  return createWorker('por');
}

function agruparItensTextoPdfPorLinhas(items = []) {
  if (!Array.isArray(items) || items.length === 0) return '';

  const linhas = [];
  let partesLinha = [];
  let yAnterior = null;

  const fecharLinha = () => {
    const linhaTexto = partesLinha.join(' ').replace(/\s+/g, ' ').trim();
    if (linhaTexto) linhas.push(linhaTexto);
    partesLinha = [];
  };

  for (const item of items) {
    const str = String(item?.str || '').replace(/\s+/g, ' ').trim();
    const yAtual = Array.isArray(item?.transform) ? Number(item.transform[5]) : null;

    if (
      yAnterior !== null &&
      yAtual !== null &&
      Number.isFinite(yAtual) &&
      Math.abs(yAtual - yAnterior) > 3
    ) {
      fecharLinha();
    }

    if (str) {
      partesLinha.push(str);
    }

    if (yAtual !== null && Number.isFinite(yAtual)) {
      yAnterior = yAtual;
    }

    if (item?.hasEOL) {
      fecharLinha();
      yAnterior = null;
    }
  }

  fecharLinha();
  return linhas.join('\n').trim();
}

function foiCancelada(signal, validarContinuacao) {
  return (
    Boolean(signal?.aborted) ||
    (typeof validarContinuacao === 'function' && validarContinuacao() !== true)
  );
}

async function encerrarRecursosOCR({
  workerRef,
  canvas,
  page,
  pdf,
  loadingTask,
}) {
  if (canvas) {
    try {
      canvas.width = 0;
      canvas.height = 0;
    } catch {
      // Ignora se mock impedir mutação
    }
  }
  try {
    page?.cleanup?.();
  } catch {
    // Cleanup defensivo
  }
  if (workerRef?.current) {
    const worker = workerRef.current;
    workerRef.current = null;
    try {
      await worker.terminate?.();
    } catch {
      // Ignora falha ao encerrar worker já abortado
    }
  }
  try {
    await pdf?.destroy?.();
  } catch {
    // Cleanup defensivo
  }
  try {
    await loadingTask?.destroy?.();
  } catch {
    // Cleanup defensivo
  }
}

/**
 * Extrai texto de um PDF página a página localmente.
 * Páginas digitais permanecem 100% textuais; somente páginas sem texto utilizável passam por OCR local.
 */
export async function extrairTextoPdfPorPaginaLocal(
  arquivo,
  {
    signal,
    validarContinuacao,
    onProgress,
    carregarPdfjs = carregarPdfjsPadrao,
    criarWorkerOCR = criarWorkerTesseractPadrao,
    criarCanvas = criarCanvasDom,
  } = {},
) {
  const validacao = validarArquivoImportacaoAlunos({
    nome: arquivo?.name,
    tipo: arquivo?.type,
    tamanhoBytes: arquivo?.size ?? 0,
  });
  if (!validacao.valido || validacao.categoria !== 'pdf') {
    throw new Error(validacao.motivo || 'Selecione um arquivo PDF válido até 15 MB.');
  }

  if (foiCancelada(signal, validarContinuacao)) {
    return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
  }

  const workerRef = { current: null };
  let canvas = null;
  let pageAtual = null;
  let pdf = null;
  let loadingTask = null;

  const onAbort = () => {
    const w = workerRef.current;
    workerRef.current = null;
    if (w) {
      Promise.resolve(w.terminate?.()).catch(() => {});
    }
  };
  signal?.addEventListener?.('abort', onAbort, { once: true });

  try {
    const pdfjsLib = await carregarPdfjs();
    if (foiCancelada(signal, validarContinuacao)) {
      return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
    }

    const buffer = await arquivo.arrayBuffer();
    if (foiCancelada(signal, validarContinuacao)) {
      return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
    }

    loadingTask = pdfjsLib.getDocument({ data: buffer });
    pdf = await loadingTask.promise;

    const totalPaginas = Number(pdf?.numPages || 0);
    const partes = [];
    const paginas = [];
    let paginasOCR = 0;

    for (let i = 1; i <= totalPaginas; i += 1) {
      if (foiCancelada(signal, validarContinuacao)) {
        return {
          abortado: true,
          texto: '',
          paginasProcessadas: i - 1,
          paginasOCR,
        };
      }

      onProgress?.({ etapa: 'pdf_pagina', paginaAtual: i, totalPaginas });
      pageAtual = await pdf.getPage(i);
      if (foiCancelada(signal, validarContinuacao)) {
        return {
          abortado: true,
          texto: '',
          paginasProcessadas: i - 1,
          paginasOCR,
        };
      }

      const textContent = await pageAtual.getTextContent();
      if (foiCancelada(signal, validarContinuacao)) {
        return {
          abortado: true,
          texto: '',
          paginasProcessadas: i - 1,
          paginasOCR,
        };
      }

      const textoDigital = agruparItensTextoPdfPorLinhas(textContent?.items);
      if (textoDigital.length > 0) {
        partes.push(textoDigital);
        paginas.push({ numero: i, modo: 'texto_digital', texto: textoDigital });
        pageAtual.cleanup?.();
        pageAtual = null;
        continue;
      }

      if (paginasOCR >= LIMITE_PAGINAS_OCR_ALUNOS) {
        throw new Error(
          `Este PDF excede o limite de ${LIMITE_PAGINAS_OCR_ALUNOS} páginas escaneadas para OCR local. Divida o arquivo ou use planilha/texto.`,
        );
      }

      paginasOCR += 1;
      const viewport = pageAtual.getViewport({ scale: 2.0 });
      canvas = criarCanvas();
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Contexto gráfico indisponível para renderizar página para OCR local.');
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await pageAtual.render({ canvasContext: ctx, viewport }).promise;
      pageAtual.cleanup?.();
      pageAtual = null;

      if (foiCancelada(signal, validarContinuacao)) {
        return {
          abortado: true,
          texto: '',
          paginasProcessadas: i - 1,
          paginasOCR,
        };
      }

      if (!workerRef.current) {
        workerRef.current = await criarWorkerOCR();
      }
      if (foiCancelada(signal, validarContinuacao)) {
        return {
          abortado: true,
          texto: '',
          paginasProcessadas: i - 1,
          paginasOCR,
        };
      }

      onProgress?.({ etapa: 'ocr_local', paginaAtual: i, totalPaginas });
      const ocrResp = await workerRef.current.recognize(canvas);

      canvas.width = 0;
      canvas.height = 0;
      canvas = null;

      if (foiCancelada(signal, validarContinuacao)) {
        return {
          abortado: true,
          texto: '',
          paginasProcessadas: i,
          paginasOCR,
        };
      }

      const textoOcr = String(ocrResp?.data?.text || '').trim();
      if (textoOcr) {
        partes.push(textoOcr);
      }
      paginas.push({ numero: i, modo: 'ocr_local', texto: textoOcr });
    }

    return {
      abortado: false,
      texto: partes.join('\n').trim(),
      paginasProcessadas: totalPaginas,
      paginasOCR,
      paginas,
    };
  } catch (err) {
    if (foiCancelada(signal, validarContinuacao)) {
      return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
    }
    const msg = String(err?.message || '');
    if (msg.includes('limite de') || msg.includes('Contexto gráfico')) {
      throw err;
    }
    throw new Error(
      'Não foi possível ler o PDF localmente. Cole o texto da lista ou use planilha XLSX/CSV.',
    );
  } finally {
    signal?.removeEventListener?.('abort', onAbort);
    await encerrarRecursosOCR({
      workerRef,
      canvas,
      page: pageAtual,
      pdf,
      loadingTask,
    });
  }
}

/**
 * Executa OCR impresso 100% local em uma imagem usando Tesseract.js, sem rede para provedores IA.
 */
export async function extrairTextoImagemLocalOCR(
  arquivo,
  {
    signal,
    validarContinuacao,
    onProgress,
    criarWorkerOCR = criarWorkerTesseractPadrao,
  } = {},
) {
  const validacao = validarArquivoImportacaoAlunos({
    nome: arquivo?.name,
    tipo: arquivo?.type,
    tamanhoBytes: arquivo?.size ?? 0,
  });
  if (!validacao.valido || validacao.categoria !== 'imagem') {
    throw new Error(
      validacao.motivo || 'Selecione uma imagem JPG, PNG ou WebP até 7 MB.',
    );
  }

  if (foiCancelada(signal, validarContinuacao)) {
    return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
  }

  const workerRef = { current: null };
  const onAbort = () => {
    const w = workerRef.current;
    workerRef.current = null;
    if (w) {
      Promise.resolve(w.terminate?.()).catch(() => {});
    }
  };
  signal?.addEventListener?.('abort', onAbort, { once: true });

  try {
    onProgress?.({ etapa: 'ocr_local', paginaAtual: 1, totalPaginas: 1 });
    workerRef.current = await criarWorkerOCR();
    if (foiCancelada(signal, validarContinuacao)) {
      return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
    }

    const ocrResp = await workerRef.current.recognize(arquivo);
    if (foiCancelada(signal, validarContinuacao)) {
      return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
    }

    const textoFinal = String(ocrResp?.data?.text || '').trim();
    return {
      abortado: false,
      texto: textoFinal,
      paginasProcessadas: 1,
      paginasOCR: 1,
      paginas: [{ numero: 1, modo: 'ocr_local', texto: textoFinal }],
    };
  } catch {
    if (foiCancelada(signal, validarContinuacao)) {
      return { abortado: true, texto: '', paginasProcessadas: 0, paginasOCR: 0 };
    }
    throw new Error(
      'Não foi possível ler a imagem localmente. Para listas manuscritas ou fotos com pouca nitidez, cole os nomes ou importe uma planilha XLSX/CSV.',
    );
  } finally {
    signal?.removeEventListener?.('abort', onAbort);
    await encerrarRecursosOCR({ workerRef });
  }
}
