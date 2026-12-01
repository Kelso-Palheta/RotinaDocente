import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cfg = vi.hoisted(() => ({
  localHeaders: {},
  authHeaders: vi.fn(),
}));

vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => 'firebase:prof-destino-ausente',
}));
vi.mock('@/utils/aiHeaders', () => ({
  getClientAIHeaders: () => cfg.localHeaders,
  obterHeadersAutenticadosIA: (...args) => cfg.authHeaders(...args),
}));

import { useAgentChat } from '@/hooks/agentes/useAgentChat';

const CHAVE_HIST = 'agente_history_v2:firebase%3Aprof-destino-ausente:ensino-medio';

function respostaOk(content = 'Resposta sintética') {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
  });
}

describe('IA-03 B3.3b3b Correção — Bloqueio de destino ausente sem quebrar sessão', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    cfg.localHeaders = {};
    cfg.authHeaders.mockReset();
    cfg.authHeaders.mockImplementation(async () => ({
      authorization: 'Bearer tok-sintetico',
      'x-user-ai-provider': 'gemini',
      'x-user-ai-key': 'sk-secreta-sintetica',
    }));
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('bloqueia preparação e confirmação quando destino local está ausente ou inválido, preservando histórico e login', async () => {
    localStorage.setItem(CHAVE_HIST, JSON.stringify([{ role: 'user', content: 'Histórico prévio' }]));
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');

    const { result } = renderHook(() => useAgentChat('ensino-medio'));

    let retorno;
    act(() => {
      retorno = result.current.sendMessage('Pergunta sem provedor local');
    });

    expect(retorno).toEqual({ preparado: false });
    expect(result.current.pendingReview).toBeNull();
    expect(result.current.error).toMatch(/provedor|revis[aã]o/i);
    expect(result.current.hasValidSession).toBe(true);

    act(() => {
      result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });

    cfg.localHeaders = { 'x-user-ai-provider': 'gemini invalido' };
    act(() => {
      retorno = result.current.sendMessage('Pergunta com provedor inválido');
    });

    expect(retorno).toEqual({ preparado: false });
    expect(result.current.pendingReview).toBeNull();
    expect(cfg.authHeaders).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(result.current.hasValidSession).toBe(true);
    expect(JSON.parse(localStorage.getItem(CHAVE_HIST))).toEqual([
      { role: 'user', content: 'Histórico prévio' },
    ]);
  });

  it('bloqueia confirmação se o destino local desaparecer entre a preparação e o envio, sem obter headers ou persistir', async () => {
    localStorage.setItem(CHAVE_HIST, JSON.stringify([{ role: 'user', content: 'Histórico antigo' }]));
    cfg.localHeaders = { 'x-user-ai-provider': 'gemini' };
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');

    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      result.current.sendMessage('Pergunta antes de remover provedor');
    });
    expect(result.current.pendingReview?.nomeProvedor).toBe('gemini');
    act(() => {
      result.current.alternarConfirmacaoRevisao(true);
    });

    cfg.localHeaders = {};
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });

    expect(cfg.authHeaders).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(result.current.pendingReview).toBeNull();
    expect(result.current.hasValidSession).toBe(true);
    expect(result.current.error).toMatch(/provedor|revis[aã]o/i);
    expect(JSON.parse(localStorage.getItem(CHAVE_HIST))).toEqual([
      { role: 'user', content: 'Histórico antigo' },
    ]);
  });

  it('bloqueia antes de persistir ou chamar fetch se o destino local ficar ausente durante a obtenção assíncrona dos headers', async () => {
    localStorage.setItem(CHAVE_HIST, JSON.stringify([{ role: 'user', content: 'Base prévia' }]));
    cfg.localHeaders = { 'x-user-ai-provider': 'gemini' };
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');

    let resolverHeaders;
    cfg.authHeaders.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolverHeaders = resolve;
        }),
    );

    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      result.current.sendMessage('Pergunta em andamento');
      result.current.alternarConfirmacaoRevisao(true);
    });

    let envio;
    act(() => {
      envio = result.current.confirmarEnvioRevisado();
    });
    await waitFor(() => expect(resolverHeaders).toBeTypeOf('function'));

    cfg.localHeaders = {};
    await act(async () => {
      resolverHeaders({
        authorization: 'Bearer tok-sintetico',
        'x-user-ai-provider': 'gemini',
        'x-user-ai-key': 'sk-secreta-sintetica',
      });
      await envio;
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(result.current.hasValidSession).toBe(true);
    expect(result.current.error).toMatch(/provedor|revis[aã]o/i);
    expect(JSON.parse(localStorage.getItem(CHAVE_HIST))).toEqual([
      { role: 'user', content: 'Base prévia' },
    ]);
  });

  it('permite recuperar na mesma sessão ao configurar um provedor válido depois do bloqueio por destino ausente', async () => {
    localStorage.setItem(CHAVE_HIST, JSON.stringify([{ role: 'user', content: 'Histórico preservado' }]));
    const fetchMock = vi.fn().mockResolvedValue(respostaOk('Resposta após configurar provedor'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      result.current.sendMessage('Tentativa sem provedor');
    });
    expect(result.current.pendingReview).toBeNull();
    expect(result.current.error).toMatch(/provedor|revis[aã]o/i);
    expect(result.current.hasValidSession).toBe(true);

    cfg.localHeaders = { 'x-user-ai-provider': 'gemini' };
    act(() => {
      result.current.sendMessage('Nova pergunta com provedor configurado');
    });
    expect(result.current.pendingReview?.nomeProvedor).toBe('gemini');
    expect(result.current.error).toBeNull();

    act(() => {
      result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['x-user-ai-provider']).toBe('gemini');
    const body = JSON.parse(init.body);
    expect(body.revisaoConteudo.confirmado).toBe(true);
    expect(JSON.parse(localStorage.getItem(CHAVE_HIST))).toEqual([
      { role: 'user', content: 'Histórico preservado' },
      { role: 'user', content: 'Nova pergunta com provedor configurado' },
      { role: 'assistant', content: 'Resposta após configurar provedor' },
    ]);
  });
});
