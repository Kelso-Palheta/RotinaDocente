/**
 * Rota HTTP POST /api/corrigir
 * Contrato estrito ativo (IA-03 B3.3a): exige `revisaoConteudo` válida (`exigirRevisaoConteudo: true`)
 * antes de chamar `generateCorrection`. Fotos/manuscritos passam pela interface via fluxo em etapas
 * (preparação local → revisão visual B2.2 → POST /api/extrair → revisão textual B2.1 → POST /api/corrigir);
 * envio direto de `imageBase64` no POST público retorna 409 `DIRECT_IMAGE_REQUIRES_B2_2` sem bypass.
 */
import { criarHandlerCorrigir } from '@/infraestrutura/ai/handlersGeracaoRevisadaIA';

export const maxDuration = 60;

export const POST = criarHandlerCorrigir({ exigirRevisaoConteudo: true });
