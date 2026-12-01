import { criarSessaoRevisaoArquivo, registrarResultadoOCRPagina } from '@/dominio/ai/revisaoArquivoIA';

/** Arquivos sintéticos para testar somente os passos de upload da interface. */
export function prepararUploadSintetico(file, { finalidade = 'documento' } = {}) {
  if (file.name.endsWith('.pdf')) {
    return { tipoResultado: 'texto_local', textoLocal: 'Texto digital de PDF fictício.', fonte: { nome: file.name, tipo: file.type } };
  }
  const bitmap = 'QklUTUFQX1NJTlRFVElDTw==';
  return {
    tipoResultado: 'requer_revisao_visual',
    sessao: criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: file.name,
      finalidade,
      paginas: [{ id: 'pag-1', numeroPagina: 1, tipo: 'visual', larguraNatural: 100, alturaNatural: 80,
        bitmapAchatadoBase64: bitmap, mediaTypeSaida: 'image/jpeg',
        bitmapAchatadoPreviewUrl: `data:image/jpeg;base64,${bitmap}` }],
    }),
    contextoLocal: { fontesPorPaginaId: new Map(), revogadores: new Set(), urlsObjeto: new Set() },
  };
}

export function concluirOCRSintetico(sessao, texto) {
  return { concluido: true, abortado: false, textoFinal: texto,
    sessaoAtualizada: registrarResultadoOCRPagina(sessao, 'pag-1', { sucesso: true, textoExtraido: texto }) };
}
