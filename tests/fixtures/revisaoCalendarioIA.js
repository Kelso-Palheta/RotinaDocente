import {
  VERSAO_REVISAO_CALENDARIO,
  ESCOPO_REVISAO_CALENDARIO,
  montarSnapshotCanonicoCalendario,
} from '@/dominio/calendario/revisaoImportacaoIA';
import { calcularImpressaoDigitalSnapshot } from '@/dominio/ai/revisaoConteudoIA';

/** Declara revisão da cópia textual real do Calendário sem contornar validação HTTP. */
export function comRevisaoCalendario(body) {
  return {
    ...body,
    revisaoConteudo: {
      versao: VERSAO_REVISAO_CALENDARIO,
      escopo: ESCOPO_REVISAO_CALENDARIO,
      confirmado: true,
      impressaoDigital: calcularImpressaoDigitalSnapshot(montarSnapshotCanonicoCalendario(body)),
    },
  };
}
