import {
  montarSnapshotCanonicoAdaptacoes,
  calcularImpressaoDigitalSnapshot,
  VERSAO_CONTRATO_REVISAO_IA,
} from '@/dominio/ai/revisaoConteudoIA';

/** Declara a revisão do payload real, sem substituir a validação HTTP. */
export function comRevisaoAdaptacoes(body) {
  return {
    ...body,
    revisaoConteudo: {
      versao: VERSAO_CONTRATO_REVISAO_IA,
      escopo: 'adaptacoes',
      confirmado: true,
      impressaoDigital: calcularImpressaoDigitalSnapshot(montarSnapshotCanonicoAdaptacoes(body)),
    },
  };
}
