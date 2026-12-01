/**
 * Aplicação — IA-03 B3.2b: Orquestração 100% local de leitura de notas do simulado
 * Camada: src/aplicacao/diario/
 *
 * Responsabilidades:
 *  - Validar bimestre e todos os arquivos antes de processar
 *  - Ler XLSX/XLS/CSV com leitor bruto próprio (sem interpretar alunos/colunas automaticamente)
 *  - Reutilizar leitor local B3.2a (PDF.js página a página + Tesseract OCR impresso local)
 *  - Conferir validade contínua (AbortSignal e validarContinuacao) antes/após awaits sem depender de rerender
 *  - Consolidar todos os arquivos em estado de revisão docente explícita (confirmado=false), sem lote parcial
 */

import {
  criarEstadoRevisaoSimulado,
  gerarAssinaturaArquivos,
  validarArquivoImportacaoSimulado,
  validarLoteArquivosImportacaoSimulado,
} from '@/dominio/diario/importacaoSimuladoLocal';
import {
  extrairTextoImagemLocalOCR,
  extrairTextoPdfPorPaginaLocal,
} from '@/infraestrutura/documentos/leitorDocumentoLocalOCR';
import { lerPlanilhaSimuladoLocal } from '@/infraestrutura/documentos/leitorPlanilhaSimuladoLocal';

function ehAbortada(signal, validarContinuacao) {
  return (
    Boolean(signal?.aborted) ||
    (typeof validarContinuacao === 'function' && validarContinuacao() !== true)
  );
}

/**
 * Executa a leitura 100% local de todos os arquivos selecionados e monta o rascunho de revisão.
 * Nunca aplica notas, nunca faz fallback externo e nunca retorna lote parcial em falha.
 */
export async function lerArquivosSimuladoLocalmente(
  arquivos,
  {
    turma,
    bimestre,
    origem = {},
    signal,
    validarContinuacao,
    onProgress,
    lerPlanilha = lerPlanilhaSimuladoLocal,
    lerPdf = extrairTextoPdfPorPaginaLocal,
    lerImagemOCR = extrairTextoImagemLocalOCR,
  } = {},
) {
  const validacaoLote = validarLoteArquivosImportacaoSimulado(arquivos, bimestre);
  if (!validacaoLote.valido) {
    throw new Error(validacaoLote.motivo);
  }

  if (ehAbortada(signal, validarContinuacao)) {
    return { abortado: true, revisao: null };
  }

  const descritores = [];
  const totalArquivos = arquivos.length;

  for (let i = 0; i < totalArquivos; i += 1) {
    if (ehAbortada(signal, validarContinuacao)) {
      return { abortado: true, revisao: null };
    }

    const arquivo = arquivos[i];
    const info = validarArquivoImportacaoSimulado({
      nome: arquivo?.name,
      tipo: arquivo?.type,
      tamanhoBytes: arquivo?.size ?? 0,
    });

    if (!info.valido) {
      throw new Error(info.motivo);
    }

    onProgress?.({
      etapa: 'arquivo',
      arquivoAtual: i + 1,
      totalArquivos,
    });

    if (info.categoria === 'planilha') {
      const leitura = await lerPlanilha(arquivo, { signal, validarContinuacao });
      if (leitura?.abortado || ehAbortada(signal, validarContinuacao)) {
        return { abortado: true, revisao: null };
      }
      descritores.push({
        id: `arq_${i + 1}`,
        nomeArquivo: leitura?.nomeArquivo || arquivo?.name || `planilha_${i + 1}`,
        fonte: leitura?.fonte || info.extensao || 'xlsx',
        delimitador: leitura?.delimitador || null,
        textoBruto: leitura?.textoBruto || null,
        abas: leitura?.abas || [],
      });
      continue;
    }

    if (info.categoria === 'pdf') {
      const leituraPdf = await lerPdf(arquivo, {
        signal,
        validarContinuacao,
        onProgress,
      });
      if (leituraPdf?.abortado || ehAbortada(signal, validarContinuacao)) {
        return { abortado: true, revisao: null };
      }
      if (!String(leituraPdf?.texto || '').trim()) {
        throw new Error(
          'Nenhum texto legível foi encontrado em um dos PDFs. Use planilha XLSX/CSV ou informe manualmente.',
        );
      }
      descritores.push({
        id: `arq_${i + 1}`,
        nomeArquivo: arquivo?.name || `documento_${i + 1}.pdf`,
        fonte:
          Number(leituraPdf?.paginasOCR || 0) > 0
            ? 'pdf_ocr_local'
            : 'pdf_digital_local',
        textoOriginal: leituraPdf?.texto || '',
        paginas: leituraPdf?.paginas || [],
      });
      continue;
    }

    const leituraImg = await lerImagemOCR(arquivo, {
      signal,
      validarContinuacao,
      onProgress,
    });
    if (leituraImg?.abortado || ehAbortada(signal, validarContinuacao)) {
      return { abortado: true, revisao: null };
    }
    if (!String(leituraImg?.texto || '').trim()) {
      throw new Error(
        'Nenhum texto legível foi encontrado na imagem. Para listas manuscritas ou com pouca nitidez, use planilha XLSX/CSV ou informe manualmente.',
      );
    }
    descritores.push({
      id: `arq_${i + 1}`,
      nomeArquivo: arquivo?.name || `imagem_${i + 1}`,
      fonte: 'imagem_ocr_local',
      textoOriginal: leituraImg?.texto || '',
      paginas:
        leituraImg?.paginas ||
        [{ numero: 1, modo: 'ocr_local', texto: leituraImg?.texto || '' }],
    });
  }

  if (ehAbortada(signal, validarContinuacao)) {
    return { abortado: true, revisao: null };
  }

  const revisao = criarEstadoRevisaoSimulado({
    origem: {
      ...origem,
      turmaId: origem?.turmaId ?? turma?.id ?? '',
      bimestre: String(origem?.bimestre ?? bimestre ?? ''),
      assinaturaArquivos:
        origem?.assinaturaArquivos ?? gerarAssinaturaArquivos(arquivos),
    },
    arquivos: descritores,
    turma,
    bimestre,
  });

  return { abortado: false, revisao };
}
