/**
 * Infraestrutura — IA-03 B2.2: Preparação Local, Rasterização e Achatamento de Arquivos
 * Camada: src/infraestrutura/documentos/
 *
 * Responsável por decodificar documentos/imagens 100% no dispositivo do usuário,
 * sem chamar fetch, /api/extrair ou obterHeadersAutenticadosIA:
 *  - DOCX / DOC / TXT / MD -> extração local via documentExtractor ({ allowImages: false })
 *  - PDF -> classificação digital/visual por página (texto curto preservado), limite <= 10 OCR
 *  - Imagens / HEIC -> conversão local, correção de orientação EXIF na decodificação,
 *    exportação obrigatória de NOVO bitmap achatado (canvas -> toDataURL) mesmo com 0 retângulos
 *  - Limpeza determinística de canvases, ImageBitmap e blob: URLs
 */

import {
  COR_COBERTURA_OPACA_PADRAO,
  MAX_PAGINAS_VISAO_REVISAO,
  atualizarBitmapAchatadoPagina,
  classificarPaginasExtracaoPDF,
  criarSessaoRevisaoArquivo,
  validarArquivoBrutoParaPreparacao,
} from '@/dominio/ai/revisaoArquivoIA';

function criarCanvasDom(largura, altura) {
  if (typeof document === 'undefined') {
    throw new Error('Ambiente sem suporte a canvas para preparo local.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(largura));
  canvas.height = Math.max(1, Math.round(altura));
  return canvas;
}

function obterDimensoesFonte(fonte, largura, altura) {
  const w =
    Number(largura) ||
    Number(fonte?.naturalWidth) ||
    Number(fonte?.width) ||
    0;
  const h =
    Number(altura) ||
    Number(fonte?.naturalHeight) ||
    Number(fonte?.height) ||
    0;
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    throw new Error('Dimensões inválidas da imagem para preparo local.');
  }
  return { larguraNatural: Math.round(w), alturaNatural: Math.round(h) };
}

function extrairBase64DataUrl(dataUrl) {
  const texto = String(dataUrl || '');
  const idx = texto.indexOf(',');
  if (!texto.startsWith('data:') || idx < 0) {
    throw new Error('Falha ao gerar bitmap achatado válido.');
  }
  const cabecalho = texto.slice(5, idx);
  const mediaType = cabecalho.split(';')[0] || 'image/jpeg';
  const base64 = texto.slice(idx + 1).trim();
  if (!base64) {
    throw new Error('Bitmap achatado resultante está vazio.');
  }
  return { mediaTypeSaida: mediaType, base64 };
}

/**
 * Gera um NOVO bitmap achatado em canvas isolado, desenhando a imagem base
 * e todos os retângulos opacos em escala natural.
 * Mesmo com 0 retângulos, re-encodeia um bitmap limpo (removendo EXIF e bytes brutos).
 */
export function exportarBitmapAchatado(
  fonteCanvasOuImagem,
  retangulos = [],
  {
    mimeType = 'image/jpeg',
    qualidade = 0.92,
    corPadrao = COR_COBERTURA_OPACA_PADRAO,
    largura,
    altura,
    criarCanvas = criarCanvasDom,
  } = {},
) {
  if (!fonteCanvasOuImagem) {
    throw new Error('Fonte visual ausente para gerar bitmap achatado.');
  }
  const { larguraNatural, alturaNatural } = obterDimensoesFonte(
    fonteCanvasOuImagem,
    largura,
    altura,
  );

  const canvasDestino = criarCanvas(larguraNatural, alturaNatural);
  if (!canvasDestino || typeof canvasDestino.getContext !== 'function') {
    throw new Error('Falha ao alocar canvas para bitmap achatado.');
  }

  try {
    canvasDestino.width = larguraNatural;
    canvasDestino.height = alturaNatural;
    const ctx = canvasDestino.getContext('2d');
    if (!ctx) {
      throw new Error('Contexto 2D indisponível para achatar imagem.');
    }

    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 1;
      ctx.fillRect(0, 0, larguraNatural, alturaNatural);
    }

    ctx.globalAlpha = 1;
    ctx.drawImage(fonteCanvasOuImagem, 0, 0, larguraNatural, alturaNatural);

    if (Array.isArray(retangulos)) {
      for (const rect of retangulos) {
        if (!rect || rect.width <= 0 || rect.height <= 0) continue;
        ctx.globalAlpha = 1;
        ctx.fillStyle = rect.cor || corPadrao;
        ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      }
    }

    const dataUrl = canvasDestino.toDataURL(mimeType, qualidade);
    const { mediaTypeSaida, base64 } = extrairBase64DataUrl(dataUrl);

    return {
      dataUrl,
      base64,
      mediaTypeSaida,
      larguraNatural,
      alturaNatural,
    };
  } finally {
    try {
      canvasDestino.width = 0;
      canvasDestino.height = 0;
    } catch {
      // Ignora caso mock de canvas não permita mutação após uso
    }
  }
}

async function decodificarBlobEmImagemLocal(blob, criarCanvas = criarCanvasDom) {
  if (typeof createImageBitmap === 'function') {
    let bitmap;
    try {
      bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      bitmap = await createImageBitmap(blob);
    }
    try {
      const larguraNatural = bitmap.width;
      const alturaNatural = bitmap.height;
      const canvasLimpo = criarCanvas(larguraNatural, alturaNatural);
      const ctx = canvasLimpo.getContext('2d');
      if (!ctx) {
        throw new Error('Contexto 2D indisponível na decodificação de imagem.');
      }
      ctx.drawImage(bitmap, 0, 0, larguraNatural, alturaNatural);
      return {
        fonte: canvasLimpo,
        larguraNatural,
        alturaNatural,
        revogar: () => {
          try {
            canvasLimpo.width = 0;
            canvasLimpo.height = 0;
          } catch {
            // Ignora
          }
        },
      };
    } finally {
      bitmap.close?.();
    }
  }

  if (typeof URL === 'undefined' || typeof Image === 'undefined') {
    throw new Error('Ambiente sem decodificador local de imagem.');
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Não foi possível decodificar a imagem selecionada.'));
      el.src = objectUrl;
    });

    const larguraNatural = img.naturalWidth || img.width;
    const alturaNatural = img.naturalHeight || img.height;
    const canvasLimpo = criarCanvas(larguraNatural, alturaNatural);
    const ctx = canvasLimpo.getContext('2d');
    if (!ctx) {
      throw new Error('Contexto 2D indisponível na decodificação da imagem.');
    }
    ctx.drawImage(img, 0, 0, larguraNatural, alturaNatural);
    return {
      fonte: canvasLimpo,
      larguraNatural,
      alturaNatural,
      revogar: () => {
        try {
          canvasLimpo.width = 0;
          canvasLimpo.height = 0;
        } catch {
          // Ignora
        }
      },
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function criarContextoLocal() {
  return {
    fontesPorPaginaId: new Map(),
    urlsObjeto: new Set(),
    revogadores: new Set(),
  };
}

/**
 * Libera recursos de memória (canvases, ImageBitmap e blob: URLs) da preparação.
 */
export function liberarRecursosPreparacao(contextoLocal) {
  if (!contextoLocal) return;

  if (contextoLocal.urlsObjeto instanceof Set) {
    for (const url of contextoLocal.urlsObjeto) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignora
      }
    }
    contextoLocal.urlsObjeto.clear();
  }

  if (contextoLocal.revogadores instanceof Set) {
    for (const fn of contextoLocal.revogadores) {
      try {
        fn?.();
      } catch {
        // Ignora
      }
    }
    contextoLocal.revogadores.clear();
  }

  if (contextoLocal.fontesPorPaginaId instanceof Map) {
    for (const fonte of contextoLocal.fontesPorPaginaId.values()) {
      try {
        fonte?.close?.();
        if (fonte && 'width' in fonte && 'height' in fonte && typeof fonte.getContext === 'function') {
          fonte.width = 0;
          fonte.height = 0;
        }
      } catch {
        // Ignora
      }
    }
    contextoLocal.fontesPorPaginaId.clear();
  }
}

/**
 * Re-renderiza o bitmap achatado final de uma página visual após edição de tarjas.
 */
export async function regerarBitmapAchatadoPagina(
  sessao,
  paginaId,
  contextoLocal,
  opcoes = {},
) {
  const pagina = sessao?.paginas?.find((p) => p.id === paginaId);
  if (!pagina || pagina.tipo !== 'visual') {
    throw new Error('Página visual não encontrada para gerar bitmap achatado.');
  }
  const fonte = contextoLocal?.fontesPorPaginaId?.get(paginaId);
  if (!fonte) {
    throw new Error(
      'Fonte visual original foi liberada. Selecione o arquivo novamente para revisar.',
    );
  }

  const exportado = exportarBitmapAchatado(fonte, pagina.retangulos, {
    mimeType: opcoes.mimeType || pagina.mediaTypeSaida || 'image/jpeg',
    qualidade: opcoes.qualidade,
    criarCanvas: opcoes.criarCanvas,
  });

  return atualizarBitmapAchatadoPagina(sessao, paginaId, {
    bitmapAchatadoBase64: exportado.base64,
    mediaTypeSaida: exportado.mediaTypeSaida,
    bitmapAchatadoPreviewUrl: exportado.dataUrl,
    revisaoEsperada: pagina.revisaoPagina,
  });
}

async function prepararDocumentoLocal(file, validacao, dependencias = {}) {
  const extrairFn =
    dependencias.extractTextFromDocument ||
    (await import('@/utils/atividades/documentExtractor')).extractTextFromDocument;

  const extraido = await extrairFn(file, { allowImages: false });
  const textoLocal =
    typeof extraido === 'string'
      ? extraido
      : String(extraido?.texto || '');
  if (!textoLocal.trim()) {
    throw new Error('Nenhum texto legível encontrado no documento.');
  }

  return {
    tipoResultado: 'texto_local',
    textoLocal,
    fonte: {
      nome: (typeof extraido === 'object' && extraido?.nomeArquivo) || file.name,
      tipo: (typeof extraido === 'object' && extraido?.tipo) || validacao.extensao || file.type || 'txt',
      tamanhoBytes:
        typeof extraido === 'object' && typeof extraido?.tamanhoBytes === 'number'
          ? extraido.tamanhoBytes
          : file.size,
      totalCaracteres:
        typeof extraido === 'object' && typeof extraido?.totalCaracteres === 'number'
          ? extraido.totalCaracteres
          : textoLocal.trim().length,
    },
    avisos: [],
  };
}

async function lerArrayBufferArquivo(file) {
  if (typeof file?.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  if (typeof Response !== 'undefined') {
    return new Response(file).arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Falha ao ler bytes do arquivo localmente.'));
    reader.readAsArrayBuffer(file);
  });
}

async function prepararPDFLocal(
  file,
  { finalidade, maxPaginasVisao, onProgress, dependencias = {} },
) {
  const getPdfjs =
    dependencias.getPdfjsLib ||
    (await import('@/utils/atividades/pdfExtractor')).getPdfjsLib;
  const criarCanvas = dependencias.criarCanvas || criarCanvasDom;

  const pdfjs = await getPdfjs();
  const arrayBuffer = await lerArrayBufferArquivo(file);
  const tarefa = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    verbosity: 0,
  });

  const contextoLocal = criarContextoLocal();

  try {
    const pdf = await tarefa.promise;
    const total = Number(pdf?.numPages) || 0;
    const paginasExtraidas = [];
    const objetosPagina = new Map();

    for (let num = 1; num <= total; num += 1) {
      onProgress?.({ fase: 'texto_local', pagina: num, total });
      const page = await pdf.getPage(num);
      const textContent = await page.getTextContent();
      const textoPagina = (textContent?.items || [])
        .map((item) => item.str || '')
        .join(' ')
        .trim();

      paginasExtraidas.push({ numeroPagina: num, textoDigital: textoPagina });
      if (!textoPagina) {
        objetosPagina.set(num, page);
      } else {
        page.cleanup?.();
      }
    }

    const classificacao = classificarPaginasExtracaoPDF(paginasExtraidas);
    if (!classificacao.requerRevisaoVisual) {
      const textoLocal = classificacao.paginas
        .map((p) => p.textoDigital.trim())
        .filter(Boolean)
        .join('\n\n');
      if (!textoLocal) {
        throw new Error('Nenhum texto legível encontrado no PDF.');
      }
      return {
        tipoResultado: 'texto_local',
        textoLocal,
        fonte: { nome: file.name, tipo: file.type },
        avisos: [],
      };
    }

    if (classificacao.paginasVisuais.length > maxPaginasVisao) {
      throw new Error(
        `O PDF possui ${classificacao.paginasVisuais.length} páginas para OCR. Máximo permitido: ${maxPaginasVisao}.`,
      );
    }

    const paginasSessao = [];
    for (const pag of classificacao.paginas) {
      if (pag.tipo === 'digital') {
        paginasSessao.push(pag);
        continue;
      }

      onProgress?.({
        fase: 'renderizacao_local',
        pagina: pag.numeroPagina,
        total,
      });

      const page = objetosPagina.get(pag.numeroPagina);
      const viewportBase = page.getViewport({ scale: 1 });
      const maiorLado = Math.max(viewportBase.width || 1, viewportBase.height || 1);
      const escala = Math.min(2, 3000 / maiorLado);
      const viewport = page.getViewport({ scale: escala });

      const canvasPagina = criarCanvas(viewport.width, viewport.height);
      const ctx = canvasPagina.getContext('2d');
      if (!ctx) {
        throw new Error(`Contexto 2D indisponível ao renderizar página ${pag.numeroPagina}.`);
      }

      await page.render({ canvasContext: ctx, viewport }).promise;
      page.cleanup?.();

      const exportado = exportarBitmapAchatado(canvasPagina, [], {
        mimeType: 'image/jpeg',
        qualidade: 0.92,
        largura: canvasPagina.width,
        altura: canvasPagina.height,
        criarCanvas,
      });

      contextoLocal.fontesPorPaginaId.set(pag.id, canvasPagina);
      paginasSessao.push({
        ...pag,
        larguraNatural: exportado.larguraNatural,
        alturaNatural: exportado.alturaNatural,
        mediaTypeSaida: exportado.mediaTypeSaida,
        bitmapAchatadoBase64: exportado.base64,
        bitmapAchatadoPreviewUrl: exportado.dataUrl,
        previewOriginalUrl: exportado.dataUrl,
      });
    }

    const sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: file.name,
      tipoOrigem: 'pdf',
      finalidade,
      paginas: paginasSessao,
      maximoPaginasVisao: maxPaginasVisao,
    });

    return {
      tipoResultado: 'requer_revisao_visual',
      sessao,
      contextoLocal,
    };
  } catch (erro) {
    liberarRecursosPreparacao(contextoLocal);
    throw erro;
  } finally {
    try {
      await tarefa?.destroy?.();
    } catch {
      // Ignora erro de cleanup do pdfjs
    }
  }
}

async function prepararImagemLocal(
  file,
  validacao,
  { finalidade, onProgress, dependencias = {} },
) {
  const criarCanvas = dependencias.criarCanvas || criarCanvasDom;
  const contextoLocal = criarContextoLocal();

  try {
    let blob = file;
    if (validacao.ehHeic) {
      onProgress?.({ fase: 'convertendo_heic' });
      const converter =
        dependencias.converterHeic ||
        (await import('heic2any')).default;
      const resultado = await converter({
        blob: file,
        toType: 'image/jpeg',
        quality: 0.92,
      });
      blob = Array.isArray(resultado) ? resultado[0] : resultado;
    }

    onProgress?.({ fase: 'decodificando_imagem' });
    const decodificada = dependencias.decodificarImagem
      ? await dependencias.decodificarImagem(blob, criarCanvas)
      : await decodificarBlobEmImagemLocal(blob, criarCanvas);

    if (decodificada.revogar) {
      contextoLocal.revogadores.add(decodificada.revogar);
    }

    const exportado = exportarBitmapAchatado(decodificada.fonte, [], {
      mimeType: 'image/jpeg',
      qualidade: 0.92,
      largura: decodificada.larguraNatural,
      altura: decodificada.alturaNatural,
      criarCanvas,
    });

    const idPagina = 'pag-1';
    contextoLocal.fontesPorPaginaId.set(idPagina, decodificada.fonte);

    const sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: file.name,
      tipoOrigem: 'imagem',
      finalidade,
      paginas: [
        {
          id: idPagina,
          numeroPagina: 1,
          tipo: 'visual',
          larguraNatural: exportado.larguraNatural,
          alturaNatural: exportado.alturaNatural,
          mediaTypeSaida: exportado.mediaTypeSaida,
          bitmapAchatadoBase64: exportado.base64,
          bitmapAchatadoPreviewUrl: exportado.dataUrl,
          previewOriginalUrl: exportado.dataUrl,
        },
      ],
    });

    return {
      tipoResultado: 'requer_revisao_visual',
      sessao,
      contextoLocal,
    };
  } catch (erro) {
    liberarRecursosPreparacao(contextoLocal);
    throw erro;
  }
}

/**
 * Ponto único de preparação local do arquivo selecionado antes de qualquer chamada externa.
 */
export async function prepararArquivoLocalParaRevisao(
  file,
  {
    finalidade = 'documento',
    maxPaginasVisao = MAX_PAGINAS_VISAO_REVISAO,
    permitirImagens = true,
    extensoesPermitidas = null,
    onProgress,
    dependencias = {},
  } = {},
) {
  if (!file) {
    throw new Error('Nenhum arquivo selecionado.');
  }

  const validacao = validarArquivoBrutoParaPreparacao({
    nome: file.name,
    tipo: file.type,
    tamanhoBytes: file.size,
    permitirImagens,
    extensoesPermitidas,
  });

  if (!validacao.valido) {
    throw new Error(validacao.motivo);
  }

  if (validacao.categoria === 'documento_local') {
    return prepararDocumentoLocal(file, validacao, dependencias);
  }

  if (validacao.categoria === 'pdf') {
    return prepararPDFLocal(file, {
      finalidade,
      maxPaginasVisao,
      onProgress,
      dependencias,
    });
  }

  return prepararImagemLocal(file, validacao, {
    finalidade,
    onProgress,
    dependencias,
  });
}
