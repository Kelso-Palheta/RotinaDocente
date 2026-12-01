// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { useSalaGamificada } from '@/components/aula-gamificada/useSalaGamificada';

describe('P0-D: Contenção de polling e cota no cliente', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('aluno em sala remota (DTO Lote B com modoAplicacao no topo) NÃO faz polling periódico', async () => {
    const fetchMock = vi.fn(async (url) => ({
      ok: true,
      json: async () => ({
        estado: {
          codigo: 'REM001',
          modalidade: 'quiz',
          modoAplicacao: 'remota',
          fase: 'pergunta',
          rodada: 1,
          totalRodadas: 2,
          revision: 1,
        },
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    renderHook(() =>
      useSalaGamificada({ codigo: 'REM001', papel: 'aluno', contextoUid: 'aluno1' }),
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1); // apenas /entrar

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1); // zero polls em sala remota
  });

  it('aluno ao vivo usa polling espaçado (>= 15s) para conter cota do Spark', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        estado: {
          codigo: 'VIV001',
          modalidade: 'quiz',
          modoAplicacao: 'ao_vivo',
          fase: 'pergunta',
          rodada: 1,
          totalRodadas: 2,
          revision: 1,
        },
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    renderHook(() =>
      useSalaGamificada({ codigo: 'VIV001', papel: 'aluno', contextoUid: 'aluno1', intervaloMs: 15_000 }),
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(14_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_500);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
