import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const headersMock = vi.hoisted(() => vi.fn(async () => ({ 'x-user-ai-provider': 'gemini' })));
vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({ obterContaAtualIA: () => 'firebase:destino-ausente' }));
vi.mock('@/utils/aiHeaders', () => ({
  getClientAIHeaders: () => ({}),
  obterHeadersAutenticadosIA: (...args) => headersMock(...args),
}));

import { useAgentChat } from '@/hooks/agentes/useAgentChat';

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it('bloqueia transporte sem destino conhecido na conferência, mesmo com headers posteriores válidos', async () => {
  localStorage.clear();
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'Resposta sintética' } }] }),
  });
  vi.stubGlobal('fetch', fetchMock);
  const { result } = renderHook(() => useAgentChat('ensino-medio'));
  act(() => { result.current.sendMessage('Pergunta sintética'); });
  act(() => { result.current.alternarConfirmacaoRevisao(true); });
  await act(async () => { await result.current.confirmarEnvioRevisado(); });
  expect(fetchMock).not.toHaveBeenCalled();
  expect(localStorage.getItem('agente_history_v2:firebase%3Adestino-ausente:ensino-medio')).toBeNull();
});
