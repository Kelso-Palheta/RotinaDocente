/**
 * Aplicação — IA-03 B3.2a: Orquestração 100% local de importação de alunos para o Diário
 * Camada: src/aplicacao/diario/
 *
 * Responsabilidades:
 *  - Validar formato e limites antes de ler o arquivo
 *  - Preservar XLSX/XLS/CSV via importarXlsxOuCsv
 *  - Ler PDF digital/misto por página e imagem via OCR impresso local (zero IA externa)
 *  - Conferir validade contínua da operação antes/após awaits sem depender de rerender
 *  - Produzir estado de revisão docente explícita (confirmado=false)
 */

import { importarXlsxOuCsv } from '@/utils/diario/importXlsx';
import {
  criarEstadoRevisaoImportacao,
  validarArquivoImportacaoAlunos,
} from '@/dominio/diario/importacaoAlunosLocal';
import {
  extrairTextoImagemLocalOCR,
  extrairTextoPdfPorPaginaLocal,
} from '@/infraestrutura/documentos/leitorDocumentoLocalOCR';

function ehAbortada(signal, validarContinuacao) {
  return (
    Boolean(signal?.aborted) ||
    (typeof validarContinuacao === 'function' && validarContinuacao() !== true)
  );
}

/**
 * Executa a leitura 100% local do arquivo selecionado e monta o estado inicial de revisão.
 */
export async function importarAlunosLocalmente(
  arquivo,
  {
    origem,
    nomesExistentes = [],
    signal,
    validarContinuacao,
    onProgress,
    importarPlanilha = importarXlsxOuCsv,
    lerPdf = extrairTextoPdfPorPaginaLocal,
    lerImagemOCR = extrairTextoImagemLocalOCR,
  } = {},
) {
  const validacao = validarArquivoImportacaoAlunos({
    nome: arquivo?.name,
    tipo: arquivo?.type,
    tamanhoBytes: arquivo?.size ?? 0,
  });

  if (!validacao.valido) {
    throw new Error(validacao.motivo);
  }

  if (ehAbortada(signal, validarContinuacao)) {
    return { abortado: true, revisao: null };
  }

  if (validacao.categoria === 'planilha') {
    const itensPlanilha = await importarPlanilha(arquivo);
    if (ehAbortada(signal, validarContinuacao)) {
      return { abortado: true, revisao: null };
    }

    const revisao = criarEstadoRevisaoImportacao({
      origem,
      itensPlanilha,
      fonte: 'planilha',
      nomeArquivo: arquivo?.name || 'planilha',
      nomesExistentes,
    });

    return { abortado: false, revisao };
  }

  if (validacao.categoria === 'pdf') {
    const leituraPdf = await lerPdf(arquivo, {
      signal,
      validarContinuacao,
      onProgress,
    });

    if (leituraPdf?.abortado || ehAbortada(signal, validarContinuacao)) {
      return { abortado: true, revisao: null };
    }

    const revisao = criarEstadoRevisaoImportacao({
      origem,
      textoOriginal: leituraPdf?.texto || '',
      fonte:
        Number(leituraPdf?.paginasOCR || 0) > 0
          ? 'pdf_ocr_local'
          : 'pdf_digital_local',
      nomeArquivo: arquivo?.name || 'lista.pdf',
      paginasProcessadas: Number(leituraPdf?.paginasProcessadas || 0),
      paginasOCR: Number(leituraPdf?.paginasOCR || 0),
      nomesExistentes,
    });

    return { abortado: false, revisao };
  }

  const leituraImg = await lerImagemOCR(arquivo, {
    signal,
    validarContinuacao,
    onProgress,
  });

  if (leituraImg?.abortado || ehAbortada(signal, validarContinuacao)) {
    return { abortado: true, revisao: null };
  }

  const revisao = criarEstadoRevisaoImportacao({
    origem,
    textoOriginal: leituraImg?.texto || '',
    fonte: 'imagem_ocr_local',
    nomeArquivo: arquivo?.name || 'imagem',
    paginasProcessadas: 1,
    paginasOCR: 1,
    nomesExistentes,
  });

  return { abortado: false, revisao };
}
