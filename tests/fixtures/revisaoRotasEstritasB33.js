import {
  calcularImpressaoDigitalSnapshot,
  montarSnapshotCanonicoRedacao,
  VERSAO_CONTRATO_REVISAO_IA,
} from '@/dominio/ai/revisaoConteudoIA';
import { construirPedidoOCRRevisado } from '@/dominio/ai/revisaoArquivoIA';

/** Acrescenta declaração real de revisão textual sem apagar sentinelas/metadados da fixture. */
export function comRevisaoRedacao(body = {}) {
  const snapshot = montarSnapshotCanonicoRedacao(body);
  return {
    ...body,
    revisaoConteudo: {
      versao: VERSAO_CONTRATO_REVISAO_IA,
      escopo: 'redacao',
      confirmado: true,
      impressaoDigital: calcularImpressaoDigitalSnapshot(snapshot),
    },
  };
}

/** Acrescenta declaração real de revisão visual B2.2 para fixtures HTTP de /api/extrair. */
export function comRevisaoArquivoOCR(body = {}, { finalidade = 'redacao' } = {}) {
  const pedido = construirPedidoOCRRevisado({
    imageBase64: body.imageBase64,
    mediaType: body.mediaType || 'image/jpeg',
    finalidade: body.finalidade || finalidade,
    numeroPagina: 1,
    totalPaginasVisao: 1,
    quantidadeCoberturas: 0,
    confirmadoPeloDocente: true,
  });
  return {
    ...body,
    ...pedido,
  };
}
