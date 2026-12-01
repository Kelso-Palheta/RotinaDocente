import {autenticarAulaGamificada} from '@/infraestrutura/aula-gamificada/acessoServidor';
import {criarHandlerAssistencia} from '@/infraestrutura/assistencia-ia/http';
import {GeminiAssistenciaGateway} from '@/infraestrutura/assistencia-ia/GeminiAssistenciaGateway';
import {AssistenciaPlanoService} from '@/aplicacao/assistencia-ia/AssistenciaPlanoService';
export const runtime='nodejs';
// Gate contratual explícito: não habilitar por query/body/env; requer decisão e revisão de código.
export const POST=criarHandlerAssistencia({autenticar:autenticarAulaGamificada,service:new AssistenciaPlanoService({ia:new GeminiAssistenciaGateway()}),habilitado:false});
