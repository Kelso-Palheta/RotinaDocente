import {
  construirPedidoExternoAgentesRevisado,
  criarRascunhoRevisaoAgentes,
  definirConfirmacaoAgentes,
} from '@/dominio/agentes/RevisaoConversaIA';

/**
 * Helper de teste para adicionar declaração canônica de revisão às fixtures HTTP
 * válidas de `/api/agentes`, reutilizando o domínio real sem alterar validações.
 */
export function comRevisaoAgentes(payload = {}) {
  const { agentId = 'ensino-medio', messages = [], ...restante } = payload;
  const rascunho = criarRascunhoRevisaoAgentes({
    agentId,
    historicoBase: messages,
    ehRetry: true,
  });
  const confirmado = definirConfirmacaoAgentes(rascunho, true);
  const pedido = construirPedidoExternoAgentesRevisado(confirmado);
  return {
    ...restante,
    ...pedido,
  };
}
