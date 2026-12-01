import React from 'react';
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCronometroServidor, useSalaGamificada } from '@/components/aula-gamificada/useSalaGamificada';
import { SalaAlunoView } from '@/components/aula-gamificada/SalaAlunoView';
import { SalaDocenteView } from '@/components/aula-gamificada/SalaDocenteView';

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: { uid: 'prof-1', email: 'prof@escola.local' }, loading: false }),
}));
vi.mock('@/lib/firebase', () => ({
  auth: { currentUser: { uid: 'prof-1', getIdToken: async () => 'tok-prof' } },
}));

function definirVisibilidade(valor) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => valor,
  });
  document.dispatchEvent(new Event('visibilitychange'));
}

function respostaEstadoOk(codigo = 'SALA1', extra = {}) {
  return {
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => ({
      estado: {
        codigo,
        revision: 1,
        fase: 'espera',
        servidorAgora: Date.now(),
        ...extra,
      },
    }),
  };
}

function respostaCota503(retryAfter = '60') {
  return {
    ok: false,
    status: 503,
    headers: new Headers({
      'content-type': 'application/json',
      'retry-after': retryAfter,
    }),
    json: async () => ({
      error: 'SERVICE_QUOTA_EXCEEDED',
      message: 'O serviço atingiu temporariamente o limite de leituras. Aguarde alguns instantes e tente novamente.',
    }),
  };
}

describe('Aula Gamificada — contenção de polling, cooldown 60s e aba oculta (Lote A)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    definirVisibilidade('visible');
  });

  afterEach(() => {
    cleanup();
    definirVisibilidade('visible');
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('usa intervalo padrão de 5000 ms, preserva intervalo explícito e mantém cronômetro local sem consultar servidor', async () => {
    const fetcher = vi.fn(async () =>
      respostaEstadoOk('PAD1', {
        fase: 'pergunta',
        rodada: 1,
        servidorAgora: 10_000,
        prazo: 40_000,
      }),
    );
    vi.stubGlobal('fetch', fetcher);

    const { result } = renderHook(() => {
      const sala = useSalaGamificada({ codigo: 'PAD1', papel: 'aluno' });
      const segundos = useCronometroServidor(sala.estado);
      return { ...sala, segundos };
    });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current.segundos).toBe(30);

    // Cronômetro local avança e atualiza a cada 250ms/1s sem disparar rede aos 2500ms ou 4900ms
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4900);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current.segundos).toBeLessThan(30);

    // Somente ao completar 5000ms dispara a próxima leitura periódica
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('diferencia 503 SERVICE_QUOTA_EXCEEDED, respeita cooldown de 60s, preserva estado/recibo e evita loop em reconectar()', async () => {
    let chamada = 0;
    let resolverManual = null;
    const fetcher = vi.fn((url) => {
      chamada += 1;
      if (chamada === 1 && url.endsWith('/entrar')) {
        return Promise.resolve(
          respostaEstadoOk('QUO1', {
            fase: 'pergunta',
            rodada: 2,
            revision: 3,
            recibo: { rodadaId: '2', status: 'confirmado', resposta: { alternativaId: 'A' } },
          }),
        );
      }
      if (chamada === 2) {
        return Promise.resolve(respostaCota503('60'));
      }
      if (chamada === 3) {
        return new Promise((resolve) => {
          resolverManual = () => resolve(respostaEstadoOk('QUO1', { fase: 'pergunta', rodada: 2, revision: 4 }));
        });
      }
      return Promise.resolve(respostaEstadoOk('QUO1', { fase: 'pergunta', rodada: 2, revision: 5 }));
    });
    vi.stubGlobal('fetch', fetcher);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'QUO1', papel: 'aluno' }));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.estado?.recibo?.status).toBe('confirmado');

    // Aos 5000ms recebe 503 SERVICE_QUOTA_EXCEEDED + Retry-After: 60
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.erro).toMatch(/limite|aguarde|indispon/i);
    // Estado, fase e recibo anteriores permanecem preservados
    expect(result.current.estado?.fase).toBe('pergunta');
    expect(result.current.estado?.recibo?.status).toBe('confirmado');

    // Antes de 60s não faz polling automático
    await act(async () => {
      await vi.advanceTimersByTimeAsync(59_000);
    });
    expect(fetcher).toHaveBeenCalledTimes(2);

    // Ao completar 60s tenta novamente automaticamente
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    expect(fetcher).toHaveBeenCalledTimes(3);

    // Cliques repetidos de reconectar() enquanto chamada 3 está em voo não criam chamadas simultâneas nem resetam estado
    act(() => {
      result.current.reconectar();
      result.current.reconectar();
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(result.current.estado?.recibo?.status).toBe('confirmado');

    await act(async () => {
      resolverManual?.();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.estado?.revision).toBe(4);
  });

  it('suspende polling com aba oculta, retoma com 1 consulta ao ficar visível e respeita cooldown/voo ativo', async () => {
    const fetcher = vi.fn(async () => respostaEstadoOk('VIS1'));
    vi.stubGlobal('fetch', fetcher);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'VIS1', papel: 'aluno' }));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Oculta aba: nenhuma consulta periódica durante 25s
    act(() => {
      definirVisibilidade('hidden');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(25_000);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Volta visível: busca exatamente 1 vez e retoma intervalo de 5000ms
    await act(async () => {
      definirVisibilidade('visible');
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetcher).toHaveBeenCalledTimes(3);

    // Se próxima resposta der quota 60s e aba alternar hidden -> visible aos 10s, NÃO fura o cooldown
    fetcher.mockResolvedValueOnce(respostaCota503('60'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(result.current.conexao).toBe('indisponivel');

    act(() => {
      definirVisibilidade('hidden');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
      definirVisibilidade('visible');
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(4);

    // Somente após os 50s restantes do cooldown faz a retomada
    fetcher.mockResolvedValue(respostaEstadoOk('VIS1', { revision: 2 }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(49_500);
    });
    expect(fetcher).toHaveBeenCalledTimes(4);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(fetcher).toHaveBeenCalledTimes(5);
    expect(result.current.conexao).toBe('conectado');
  });

  it('StrictMode não duplica polling e desmontagem/troca de sala cancelam timers, listeners e sinal', async () => {
    let sinalCapturado = null;
    let resolverPendente = null;
    const fetcher = vi.fn((_url, init) => {
      sinalCapturado = init.signal;
      if (fetcher.mock.calls.length === 3) {
        return new Promise((resolve) => {
          resolverPendente = () => resolve(respostaEstadoOk('SALAA', { revision: 99 }));
        });
      }
      return Promise.resolve(respostaEstadoOk('SALAA'));
    });
    vi.stubGlobal('fetch', fetcher);

    const { rerender, unmount } = renderHook(
      ({ codigo }) => useSalaGamificada({ codigo, papel: 'aluno' }),
      {
        initialProps: { codigo: 'SALAA' },
        wrapper: ({ children }) => <React.StrictMode>{children}</React.StrictMode>,
      },
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    const chamadasPosStrict = fetcher.mock.calls.length;

    // Avança um único intervalo de 5000ms: deve incrementar apenas 1 ciclo (sem assinaturas duplicadas)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetcher).toHaveBeenCalledTimes(chamadasPosStrict + 1);

    // Troca de sala aborta o fetch em voo da sala anterior
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    const sinalSalaA = sinalCapturado;
    rerender({ codigo: 'SALAB' });
    expect(sinalSalaA?.aborted).toBe(true);
    resolverPendente?.();

    const totalAntesUnmount = fetcher.mock.calls.length;
    unmount();
    await act(async () => {
      definirVisibilidade('hidden');
      definirVisibilidade('visible');
      await vi.advanceTimersByTimeAsync(20_000);
    });
    expect(fetcher).toHaveBeenCalledTimes(totalAntesUnmount);
  });

  it('não atrasa envio explícito com aba visível, preserva idempotência e não simula aceite quando cota falha', async () => {
    const fetcher = vi.fn(async (url, init) => {
      if (url.endsWith('/entrar')) {
        return respostaEstadoOk('ENV1', {
          fase: 'pergunta',
          rodada: 1,
          recibo: { rodadaId: '1', status: 'rascunho_previo' },
        });
      }
      if (url.endsWith('/respostas')) {
        expect(JSON.parse(init.body).requestId).toBe('req-fixo-123');
        return respostaCota503('60');
      }
      return respostaEstadoOk('ENV1');
    });
    vi.stubGlobal('fetch', fetcher);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'ENV1', papel: 'aluno' }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Mesmo antes dos 5000ms do polling, enviarResposta dispara imediatamente
    await act(async () => {
      await expect(
        result.current.enviarResposta({ alternativaId: 'B' }, 'req-fixo-123'),
      ).rejects.toMatchObject({ status: 503, code: 'SERVICE_QUOTA_EXCEEDED' });
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.estado?.recibo?.status).toBe('rascunho_previo');
  });

  it('UI diferencia conexão indisponível por cota de desconexão e reconectando no aluno e docente', async () => {
    render(
      <SalaAlunoView
        estado={{ codigo: 'UI1', modalidade: 'quiz', fase: 'espera' }}
        conexao="indisponivel"
        erro="O serviço atingiu temporariamente o limite de leituras."
        onReconectar={vi.fn()}
      />,
    );
    expect(screen.getByText(/Serviço indisponível/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Desconectado$/i)).not.toBeInTheDocument();

    cleanup();

    vi.stubGlobal('fetch', vi.fn(async () => respostaCota503('60')));
    render(<SalaDocenteView codigo="UI1" />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText(/Serviço indisponível/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Conectando\.\.\.$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Reconectando\.\.\.$/i)).not.toBeInTheDocument();
  });
});
