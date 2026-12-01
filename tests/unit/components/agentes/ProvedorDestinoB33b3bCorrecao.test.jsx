import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cfg = vi.hoisted(() => ({
  provider: 'gemini',
  headers: vi.fn(),
}));

vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => 'firebase:prof-destino-1',
}));
vi.mock('@/utils/aiHeaders', () => ({
  getClientAIHeaders: () =>
    cfg.provider
      ? {
          'x-user-ai-provider': cfg.provider,
          'x-user-ai-key': 'sk-secreta-sintetica',
          'x-user-ai-model': 'modelo-sintetico',
        }
      : {},
  obterHeadersAutenticadosIA: (...args) => cfg.headers(...args),
}));

import { useAgentChat } from '@/hooks/agentes/useAgentChat';

const CHAVE_HIST = 'agente_history_v2:firebase%3Aprof-destino-1:ensino-medio';

function respostaOk(content = 'Resposta sintética') {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
  });
}

describe('IA-03 B3.3b3b Correção P2 — Vínculo do provedor exibido no useAgentChat', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    cfg.provider = 'gemini';
    cfg.headers.mockReset();
    cfg.headers.mockImplementation(async () =>
      cfg.provider
        ? {
            authorization: 'Bearer tok-sintetico',
            'x-user-ai-provider': cfg.provider,
            'x-user-ai-key': 'sk-secreta-sintetica',
            'x-user-ai-model': 'modelo-sintetico',
          }
        : { authorization: 'Bearer tok-sintetico' },
    );
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('troca antes da confirmação bloqueia sem persistir pergunta, sem chamar headers/fetch e sem encerrar sessão', async () => {
    localStorage.setItem(CHAVE_HIST, JSON.stringify([{ role: 'user', content: 'Histórico antigo' }]));
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');

    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      result.current.sendMessage('Nova pergunta sem destino trocado');
    });
    expect(result.current.pendingReview?.nomeProvedor).toBe('gemini');
    expect(JSON.stringify(result.current.pendingReview)).not.toContain('sk-secreta-sintetica');
    act(() => {
      result.current.alternarConfirmacaoRevisao(true);
    });

    // Outra aba altera provedor para openai antes de confirmar
    cfg.provider = 'openai';

    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });

    expect(cfg.headers).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(result.current.pendingReview).toBeNull();
    expect(result.current.hasValidSession).toBe(true);
    expect(result.current.error).toMatch(/provedor|nova revisão/i);
    expect(JSON.parse(localStorage.getItem(CHAVE_HIST))).toEqual([
      { role: 'user', content: 'Histórico antigo' },
    ]);
  });

  it('troca durante espera de headers bloqueia antes do fetch, sem persistir pergunta nem derrubar login', async () => {
    localStorage.setItem(CHAVE_HIST, JSON.stringify([{ role: 'user', content: 'Histórico base' }]));
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    let resolverHeaders;
    cfg.headers.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolverHeaders = resolve;
        }),
    );

    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      result.current.sendMessage('Pergunta durante headers');
      result.current.alternarConfirmacaoRevisao(true);
    });

    let envio;
    act(() => {
      envio = result.current.confirmarEnvioRevisado();
    });
    await waitFor(() => expect(resolverHeaders).toBeTypeOf('function'));

    // Troca para OpenAI durante obtenção assíncrona dos headers
    cfg.provider = 'openai';
    await act(async () => {
      resolverHeaders({
        authorization: 'Bearer tok-sintetico',
        'x-user-ai-provider': 'openai',
        'x-user-ai-key': 'sk-nova-openai',
      });
      await envio;
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.pendingReview).toBeNull();
    expect(result.current.hasValidSession).toBe(true);
    expect(result.current.error).toMatch(/provedor|nova revisão/i);
    expect(JSON.parse(localStorage.getItem(CHAVE_HIST))).toEqual([
      { role: 'user', content: 'Histórico base' },
    ]);
  });

  it('bloqueia configuração removida antes de confirmar e provedor ausente nos headers resolvidos', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');

    // 1) Provedor removido antes de alternar confirmação
    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      result.current.sendMessage('Pergunta 1');
    });
    cfg.provider = '';
    act(() => {
      result.current.alternarConfirmacaoRevisao(true);
    });
    expect(result.current.pendingReview).toBeNull();
    expect(result.current.hasValidSession).toBe(true);
    expect(result.current.error).toMatch(/provedor|nova revisão/i);
    expect(cfg.headers).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    cleanup();

    // 2) Provedor ausente no retorno dos headers
    cfg.provider = 'gemini';
    cfg.headers.mockResolvedValueOnce({ authorization: 'Bearer tok-sintetico' });
    const inst2 = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      inst2.result.current.sendMessage('Pergunta 2');
      inst2.result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      await inst2.result.current.confirmarEnvioRevisado();
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(inst2.result.current.hasValidSession).toBe(true);
    expect(inst2.result.current.error).toMatch(/provedor|nova revisão/i);
  });

  it('permite nova revisão bem-sucedida após troca legítima e envio normal com destino inalterado', async () => {
    const fetchMock = vi.fn(async () => respostaOk('Resposta do novo provedor'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAgentChat('ensino-medio'));

    // Troca bloqueia envio anterior
    act(() => {
      result.current.sendMessage('Pergunta A');
      result.current.alternarConfirmacaoRevisao(true);
    });
    cfg.provider = 'openai';
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Nova revisão já sob openai conclui envio normalmente
    act(() => {
      result.current.sendMessage('Pergunta sob OpenAI');
    });
    expect(result.current.pendingReview?.nomeProvedor).toBe('openai');
    act(() => {
      result.current.atualizarMensagemRevisao(0, 'Pergunta sob OpenAI desidentificada');
      result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['x-user-ai-provider']).toBe('openai');
    expect(JSON.parse(init.body).messages).toEqual([
      { role: 'user', content: 'Pergunta sob OpenAI desidentificada' },
    ]);
    expect(init.body).not.toContain('sk-secreta-sintetica');
    expect(result.current.error).toBeNull();
    expect(JSON.parse(localStorage.getItem(CHAVE_HIST))).toEqual([
      { role: 'user', content: 'Pergunta sob OpenAI' },
      { role: 'assistant', content: 'Resposta do novo provedor' },
    ]);
  });
});
