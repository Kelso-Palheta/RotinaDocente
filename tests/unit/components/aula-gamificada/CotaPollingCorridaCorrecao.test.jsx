import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSalaGamificada } from '@/components/aula-gamificada/useSalaGamificada';

const visibilidadeOriginal = Object.getOwnPropertyDescriptor(document, 'visibilityState');

function respostaEstadoOk(codigo = 'CORR1', extra = {}) {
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

function respostaCota503(retryAfter = '60', msg = 'O serviço atingiu temporariamente o limite de leituras.') {
  return new Response(
    JSON.stringify({
      error: 'SERVICE_QUOTA_EXCEEDED',
      message: msg,
    }),
    { status: 503, headers: { 'content-type': 'application/json', 'retry-after': retryAfter } },
  );
}

describe('Contenção de cota Lote A Correção P2 — Corrida entre polling em voo e cota posterior', () => {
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

  it('enviarComando com cota enquanto GET está em voo não é apagado por HTTP 200 anterior e restaura somente após nova consulta pós-prazo', async () => {
    const obterToken = vi.fn(async () => 'tok-docente');
    let consultas = 0;
    let concluirGet2;
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith('/comandos')) {
        return respostaCota503('60', 'Limite de leituras temporariamente atingido.');
      }
      consultas += 1;
      if (consultas === 2) {
        return new Promise((resolve) => {
          concluirGet2 = resolve;
        });
      }
      return respostaEstadoOk('CMD1', { revision: consultas });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() =>
      useSalaGamificada({ codigo: 'CMD1', papel: 'docente', obterToken }),
    );
    await act(async () => {});
    expect(consultas).toBe(1);
    expect(result.current.conexao).toBe('conectado');

    // t=5000: GET #2 inicia e permanece pendente
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(consultas).toBe(2);
    expect(concluirGet2).toBeTypeOf('function');

    // enviarComando falha por cota 503/Retry-After 60
    await act(async () => {
      await expect(result.current.enviarComando('revelar')).rejects.toMatchObject({
        status: 503,
        code: 'SERVICE_QUOTA_EXCEEDED',
      });
    });
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.erro).toMatch(/limite|leituras/i);

    // GET #2 antigo termina com HTTP 200 depois do evento de cota
    await act(async () => {
      concluirGet2(respostaEstadoOk('CMD1', { revision: 2 }));
    });
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.erro).toMatch(/limite|leituras/i);

    // Durante todo o cooldown (5s e até 59.999s) não dispara nova consulta nem volta a 5s
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(consultas).toBe(2);
    expect(result.current.conexao).toBe('indisponivel');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(54_999);
    });
    expect(consultas).toBe(2);

    // Exatamente em 60.000ms dispara 1 única nova consulta GET #3 e restaura conectado/erro=null
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(consultas).toBe(3);
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.erro).toBeNull();

    // Retoma polling normal de 5s após consulta pós-prazo válida
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(consultas).toBe(4);
  });

  it('erro HTTP 500 de polling antigo não sobrescreve indisponibilidade/erro de cota posterior nem agenda backoff curto', async () => {
    let consultas = 0;
    let concluirGet2;
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith('/respostas')) {
        return respostaCota503('60', 'Cota excedida ao enviar resposta.');
      }
      consultas += 1;
      if (consultas === 2) {
        return new Promise((resolve) => {
          concluirGet2 = resolve;
        });
      }
      return respostaEstadoOk('ERRP1', { revision: consultas });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'ERRP1', papel: 'aluno' }));
    await act(async () => {});
    expect(consultas).toBe(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(consultas).toBe(2);

    await act(async () => {
      await expect(
        result.current.enviarResposta({ alternativaId: 'B' }, 'req-err-500'),
      ).rejects.toMatchObject({ status: 503, code: 'SERVICE_QUOTA_EXCEEDED' });
    });
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.erro).toMatch(/cota excedida/i);

    // GET #2 antigo falha com HTTP 500 comum depois da cota posterior
    await act(async () => {
      concluirGet2(
        new Response(JSON.stringify({ error: 'INTERNAL', message: 'Erro interno antigo' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      );
    });

    // Não vira 'reconectando', não troca mensagem de cota e não dispara backoff curto de 10s
    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.erro).toMatch(/cota excedida/i);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(consultas).toBe(2);
    expect(result.current.conexao).toBe('indisponivel');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(44_999);
    });
    expect(consultas).toBe(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(consultas).toBe(3);
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.erro).toBeNull();
  });

  it('novo evento de cota estende prazo enquanto requisição antiga está em voo sem duplicar timer antigo', async () => {
    let consultas = 0;
    let concluirGet2;
    let acoesResposta = 0;
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith('/respostas')) {
        acoesResposta += 1;
        return respostaCota503(acoesResposta === 1 ? '60' : '90');
      }
      consultas += 1;
      if (consultas === 2) {
        return new Promise((resolve) => {
          concluirGet2 = resolve;
        });
      }
      return respostaEstadoOk('EXT1', { revision: consultas });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'EXT1', papel: 'aluno' }));
    await act(async () => {});

    // t=5000: GET #2 em voo e 1ª cota (Retry-After: 60 -> prazo t=65000)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(consultas).toBe(2);
    await act(async () => {
      await result.current.enviarResposta({ alternativaId: 'A' }, 'req-ext-1').catch(() => undefined);
    });

    // t=20000: 2ª cota com Retry-After: 90 -> estende prazo até t=110000 (+90s a partir de t=20000)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    await act(async () => {
      await result.current.enviarResposta({ alternativaId: 'A' }, 'req-ext-2').catch(() => undefined);
    });

    // t=25000: GET #2 antigo resolve 200 OK
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
      concluirGet2(respostaEstadoOk('EXT1', { revision: 2 }));
    });
    expect(result.current.conexao).toBe('indisponivel');

    // Passando t=65000 (prazo antigo de 60s), timer anterior foi cancelado: nada dispara
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(consultas).toBe(2);
    expect(result.current.conexao).toBe('indisponivel');

    // Até t=109999 segue aguardando
    await act(async () => {
      await vi.advanceTimersByTimeAsync(39_999);
    });
    expect(consultas).toBe(2);

    // Exatamente em t=110000 (+1ms) faz 1 única tentativa (GET #3) e restaura
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(consultas).toBe(3);
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.erro).toBeNull();
  });

  it('consulta antiga iniciada antes da cota que termina após o prazo expirar não restaura conectado diretamente e agenda consulta válida', async () => {
    let consultas = 0;
    let concluirGet2;
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith('/respostas')) {
        return respostaCota503('60');
      }
      consultas += 1;
      if (consultas === 2) {
        return new Promise((resolve) => {
          concluirGet2 = resolve;
        });
      }
      return respostaEstadoOk('POS1', { revision: consultas });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'POS1', papel: 'aluno' }));
    await act(async () => {});

    // t=5000: GET #2 em voo + falha de cota 60s
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    await act(async () => {
      await result.current.enviarResposta({ alternativaId: 'C' }, 'req-pos-1').catch(() => undefined);
    });

    // Avança 61s (prazo já expirou, mas GET #2 ainda estava em voo bloqueando ciclo paralelo)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61_000);
    });
    expect(consultas).toBe(2);

    // GET #2 obsoleto resolve agora com 200 OK
    await act(async () => {
      concluirGet2(respostaEstadoOk('POS1', { revision: 2 }));
    });
    // Nova consulta válida GET #3 deve ser agendada para restaurar conexão (não aceita versão antiga às cegas)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(consultas).toBe(3);
    expect(result.current.conexao).toBe('conectado');
    expect(result.current.erro).toBeNull();
  });

  it('preserva estado/recibo/visibilidade durante cooldown pós-corrida e reconexão manual imediata em falha comum sem quota', async () => {
    let consultas = 0;
    let concluirGet2;
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith('/entrar')) {
        return respostaEstadoOk('CTR1', {
          revision: 3,
          recibo: { rodadaId: '1', status: 'confirmado', resposta: { alternativaId: 'D' } },
        });
      }
      if (url.endsWith('/respostas')) {
        return respostaCota503('60');
      }
      consultas += 1;
      if (consultas === 1) {
        return new Promise((resolve) => {
          concluirGet2 = resolve;
        });
      }
      return respostaEstadoOk('CTR1', { revision: 4 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useSalaGamificada({ codigo: 'CTR1', papel: 'aluno' }));
    await act(async () => {});
    expect(result.current.estado?.recibo?.status).toBe('confirmado');

    // Corrida: GET em voo + cota + GET antigo 200 OK
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    await act(async () => {
      await result.current.enviarResposta({ alternativaId: 'D' }, 'req-ctr-1').catch(() => undefined);
    });
    await act(async () => {
      concluirGet2(
        respostaEstadoOk('CTR1', {
          revision: 3,
          recibo: { rodadaId: '1', status: 'confirmado', resposta: { alternativaId: 'D' } },
        }),
      );
    });

    expect(result.current.conexao).toBe('indisponivel');
    expect(result.current.estado?.recibo?.status).toBe('confirmado');

    // Alternar hidden -> visible aos 10s não fura nem duplica timer
    act(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    act(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(consultas).toBe(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(49_999);
    });
    expect(consultas).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(consultas).toBe(2);
    expect(result.current.conexao).toBe('conectado');

    cleanup();

    // Controle positivo: erro HTTP 503 comum sem quota conserva reconectar() imediato
    let tentativasComum = 0;
    const fetchComum = vi.fn(async () => {
      tentativasComum += 1;
      if (tentativasComum === 1) {
        return new Response(JSON.stringify({ error: 'TEMP_DOWN', message: 'Indisponível momentaneamente' }), {
          status: 503,
        });
      }
      return respostaEstadoOk('COM1', { revision: 2 });
    });
    vi.stubGlobal('fetch', fetchComum);

    const hookComum = renderHook(() => useSalaGamificada({ codigo: 'COM1', papel: 'docente' }));
    await act(async () => {});
    expect(tentativasComum).toBe(1);
    expect(hookComum.result.current.conexao).toBe('reconectando');

    await act(async () => {
      hookComum.result.current.reconectar();
    });
    expect(tentativasComum).toBe(2);
    expect(hookComum.result.current.conexao).toBe('conectado');
    expect(hookComum.result.current.erro).toBeNull();
  });
});
