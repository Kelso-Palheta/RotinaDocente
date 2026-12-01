import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSalaGamificada } from '@/components/aula-gamificada/useSalaGamificada';

const visibilidadeOriginal = Object.getOwnPropertyDescriptor(document, 'visibilityState');

function respostaEstadoOk(codigo = 'REC1', extra = {}) {
  return new Response(
    JSON.stringify({
      estado: {
        codigo,
        revision: 1,
        fase: 'pergunta',
        rodada: 1,
        servidorAgora: Date.now(),
        ...extra,
      },
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

function respostaCota503(retryAfter = '60') {
  return new Response(
    JSON.stringify({
      error: 'SERVICE_QUOTA_EXCEEDED',
      message: 'O serviço atingiu temporariamente o limite de leituras.',
    }),
    { status: 503, headers: { 'content-type': 'application/json', 'retry-after': retryAfter } },
  );
}

describe('Contenção de cota Lote A Correção P2 — reconexão manual e Retry-After', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    if (visibilidadeOriginal) Object.defineProperty(document, 'visibilityState', visibilidadeOriginal);
    else delete document.visibilityState;
  });

  it('múltiplos cliques com resposta rápida não furam nem estendem o prazo e disparam uma única tentativa na expiração', async () => {
    let tentativa = 0;
    const fetchMock = vi.fn(async () => {
      tentativa += 1;
      if (tentativa === 1) return respostaCota503('60');
      return respostaEstadoOk('REC1', { revision: tentativa });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'REC1', papel: 'docente' }));
    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.erro).toMatch(/limite|leituras/i);

    // Cliques em t=0s, t=15s, t=40s, t=59.5s não disparam fetch, mantêm erro/indisponível e não estendem os 60s originais
    await act(async () => { result.current.reconectar(); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.erro).toMatch(/limite|leituras/i);

    await act(async () => { await vi.advanceTimersByTimeAsync(15_000); });
    await act(async () => { result.current.reconectar(); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.conexao).toBe('indisponivel');

    await act(async () => { await vi.advanceTimersByTimeAsync(25_000); });
    await act(async () => { result.current.reconectar(); });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(19_500); });
    await act(async () => { result.current.reconectar(); });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Faltam 500ms para o deadline original (não foi estendido): em 499ms segue 1; em +1ms dispara exatamente 1 tentativa (2)
    await act(async () => { await vi.advanceTimersByTimeAsync(499); });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.erro).toBeNull();
  });

  it('cota recebida em enviarResposta ou enviarComando também bloqueia reconectar() até expirar Retry-After', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith('/entrar')) {
        return respostaEstadoOk('REC2', {
          recibo: { rodadaId: '1', status: 'rascunho_local' },
        });
      }
      if (url.endsWith('/respostas') || url.endsWith('/comandos')) {
        return respostaCota503('60');
      }
      return respostaEstadoOk('REC2', { revision: 2 });
    });
    vi.stubGlobal('fetch', fetchMock);

    // Caso enviarResposta
    const { result } = renderHook(() => useSalaGamificada({ codigo: 'REC2', papel: 'aluno' }));
    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await expect(
        result.current.enviarResposta({ alternativaId: 'A' }, 'req-acao-1'),
      ).rejects.toMatchObject({ status: 503, code: 'SERVICE_QUOTA_EXCEEDED' });
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.conexao).toBe('indisponivel');

    // Reconectar imediatamente e após 30s não dispara nova consulta; preserva recibo anterior
    await act(async () => { result.current.reconectar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    await act(async () => { result.current.reconectar(); });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.estado?.recibo?.status).toBe('rascunho_local');

    // Ao completar os 60s originais executa 1 única tentativa e reconecta
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.current.conexao).toBe('conectado');

    cleanup();
    fetchMock.mockClear();

    // Caso enviarComando
    const obterToken = vi.fn(async () => 'tok');
    const docente = renderHook(() =>
      useSalaGamificada({ codigo: 'REC2', papel: 'docente', obterToken }),
    );
    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await expect(docente.result.current.enviarComando('revelar')).rejects.toMatchObject({
        status: 503,
        code: 'SERVICE_QUOTA_EXCEEDED',
      });
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(docente.result.current.conexao).toBe('indisponivel');

    await act(async () => { docente.result.current.reconectar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(59_999); });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(docente.result.current.conexao).toBe('conectado');
  });

  it('preserva reconexão manual imediata em erro comum sem cooldown de cota', async () => {
    let tentativa = 0;
    const fetchMock = vi.fn(async () => {
      tentativa += 1;
      if (tentativa === 1) {
        return new Response(JSON.stringify({ error: 'TEMP_DOWN', message: 'Falha momentânea.' }), {
          status: 503,
        });
      }
      return respostaEstadoOk('ERR1', { revision: 2 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'ERR1', papel: 'docente' }));
    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.conexao).toBe('reconectando');

    // Erro comum não aplica cooldown de cota: reconectar() dispara imediatamente
    await act(async () => { result.current.reconectar(); });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.erro).toBeNull();
  });
});
