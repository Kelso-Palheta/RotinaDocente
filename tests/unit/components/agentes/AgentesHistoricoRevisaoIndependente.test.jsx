import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({ obterContaAtualIA: () => 'firebase:prof-teste' }));
vi.mock('@/utils/aiHeaders', () => ({ getClientAIHeaders: () => ({ 'x-user-ai-provider': 'gemini' }), obterHeadersAutenticadosIA: async () => ({ 'x-user-ai-provider': 'gemini', 'x-user-ai-key': 'chave-sintetica', authorization: 'Bearer token-docente-teste', 'x-user-ai-auth-provider': 'firebase' }) }));

import { useAgentChat } from '@/hooks/agentes/useAgentChat';

const CHAVE_EM = 'agente_history_v2:firebase%3Aprof-teste:ensino-medio';

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

it('REV-AG-01: resposta pendente após desmontagem não recria histórico apagado', async () => {
  let responder;
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise((resolve) => { responder = resolve; }))
  );

  const { result, unmount } = renderHook(() => useAgentChat('ensino-medio'));

  let envio;
  act(() => {
    result.current.sendMessage('Pergunta antiga');
    result.current.alternarConfirmacaoRevisao(true);
  });
  await act(async () => {
    envio = result.current.confirmarEnvioRevisado();
  });

  unmount();
  localStorage.removeItem(CHAVE_EM);

  await act(async () => {
    responder(
      new Response(
        JSON.stringify({ choices: [{ message: { content: 'Resposta antiga' } }] })
      )
    );
    await envio;
  });

  expect(localStorage.getItem(CHAVE_EM)).toBeNull();
});
