import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const config = vi.hoisted(() => ({ provider: 'gemini', headers: vi.fn() }));
vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({ obterContaAtualIA: () => 'firebase:revisao-provedor' }));
vi.mock('@/utils/aiHeaders', () => ({
  getClientAIHeaders: () => ({ 'x-user-ai-provider': config.provider }),
  obterHeadersAutenticadosIA: (...args) => config.headers(...args),
}));

import { useAgentChat } from '@/hooks/agentes/useAgentChat';

beforeEach(() => {
  localStorage.clear();
  config.provider = 'gemini';
  config.headers.mockReset();
});
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

it.each([
  ['provedor preservado', 'nenhuma', true],
  ['troca antes da confirmação', 'antes', false],
  ['troca durante obtenção de headers', 'headers', false],
])('envio respeita destino exibido: %s', async (_, momentoTroca, permitido) => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'Resposta sintética' } }] }),
  });
  vi.stubGlobal('fetch', fetchMock);
  config.headers.mockImplementation(async () => {
    if (momentoTroca === 'headers') config.provider = 'openai';
    return { 'x-user-ai-provider': config.provider };
  });
  const { result } = renderHook(() => useAgentChat('ensino-medio'));
  act(() => { result.current.sendMessage('Pergunta sintética'); });
  expect(result.current.pendingReview.nomeProvedor).toBe('gemini');
  act(() => { result.current.alternarConfirmacaoRevisao(true); });

  // Outra aba/configuração altera o destino depois da conferência, sem mudar conta.
  if (momentoTroca === 'antes') config.provider = 'openai';
  await act(async () => { await result.current.confirmarEnvioRevisado(); });
  if (permitido) expect(fetchMock).toHaveBeenCalledTimes(1);
  else expect(fetchMock).not.toHaveBeenCalled();
});
