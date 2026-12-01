// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { SalaAlunoView } from '@/components/aula-gamificada/SalaAlunoView';
import { useSalaGamificada } from '@/components/aula-gamificada/useSalaGamificada';

const questaoHerois = {
  id: 'q1',
  enunciado: 'Qual órgão bombeia o sangue?',
  tipo: 'multipla_escolha',
  alternativas: [
    { id: 'A', texto: 'Coração' },
    { id: 'B', texto: 'Pulmão' },
  ],
};

function estadoHeroisBase(extras = {}) {
  return {
    codigo: 'HER001',
    titulo: 'Missão Heróis',
    modalidade: 'herois',
    finalidade: 'avaliativa',
    modoAplicacao: 'ao_vivo',
    fase: 'pergunta',
    rodada: 1,
    totalRodadas: 2,
    revision: 1,
    questao: questaoHerois,
    recibo: null,
    ...extras,
  };
}

describe('P0-B: Heróis — seleção, confirmação única, recibo imediato e avanço', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('distingue seleção de confirmação, trava duplo toque e reutiliza requestId em retry', async () => {
    let resolverEnvio;
    const onResponder = vi.fn(
      () =>
        new Promise((resolve, reject) => {
          resolverEnvio = { resolve, reject };
        }),
    );

    render(<SalaAlunoView estado={estadoHeroisBase()} onResponder={onResponder} />);

    // 1. Selecionar alternativa NÃO envia imediatamente
    fireEvent.click(screen.getByRole('button', { name: /A.*Coração/i }));
    expect(onResponder).not.toHaveBeenCalled();

    // 2. Clicar em Confirmar resposta envia UMA única operação, com ocupado imediato e trava duplo toque
    const btnConfirmar = screen.getByRole('button', { name: /Confirmar resposta/i });
    fireEvent.click(btnConfirmar);
    fireEvent.click(btnConfirmar);
    expect(onResponder).toHaveBeenCalledTimes(1);
    const req1 = onResponder.mock.calls[0][1];
    expect(req1).toEqual(expect.any(String));
    expect(screen.getByText(/Enviando resposta/i)).toBeInTheDocument();

    // 3. Falha de rede preserva seleção e retry usa o mesmo requestId
    await act(async () => {
      resolverEnvio.reject(new Error('Rede lenta'));
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Rede lenta');

    const btnRetry = screen.getByRole('button', { name: /Confirmar resposta|Tentar enviar novamente/i });
    fireEvent.click(btnRetry);
    expect(onResponder).toHaveBeenCalledTimes(2);
    expect(onResponder.mock.calls[1][1]).toBe(req1);

    await act(async () => {
      resolverEnvio.resolve({ status: 'confirmado', estadoHeroi: 'vitoria_fase', podeTentarNovamente: false });
    });
  });

  it('aplica recibo retornado sem depender de polling e não perde recibo para poll atrasado', async () => {
    let resolverPollAtrasado;
    const fetchMock = vi.fn((url) => {
      if (url.endsWith('/entrar')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            estado: estadoHeroisBase({
              servidorAgora: 1000,
              modoAplicacao: 'remota',
            }),
          }),
        });
      }
      if (url.endsWith('/estado')) {
        return new Promise((resolve) => {
          resolverPollAtrasado = () =>
            resolve({
              ok: true,
              json: async () => ({
                estado: estadoHeroisBase({
                  servidorAgora: 2000,
                  modoAplicacao: 'remota',
                  recibo: null,
                }),
              }),
            });
        });
      }
      if (url.endsWith('/respostas')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            recibo: {
              status: 'confirmado',
              rodadaId: '1',
              reciboId: 'rcp_1',
              recebidoEmMs: 1500,
              resposta: { alternativaId: 'A' },
              tentativas: 1,
              maxTentativas: 2,
              podeTentarNovamente: false,
              estadoHeroi: 'vitoria_fase',
            },
          }),
        });
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() =>
      useSalaGamificada({ codigo: 'HER001', papel: 'aluno', contextoUid: 'aluno1', intervaloMs: 5000 }),
    );

    await vi.waitFor(() => expect(result.current.estado?.codigo).toBe('HER001'));

    // Dispara poll em voo (sem recibo ainda) e em seguida envia resposta que confirma recibo
    act(() => {
      result.current.reconectar();
    });
    await act(async () => {
      await result.current.enviarResposta({ alternativaId: 'A' }, 'req_h_1');
    });
    expect(result.current.estado.recibo?.estadoHeroi).toBe('vitoria_fase');

    // Poll atrasado resolve com recibo: null -> NÃO pode apagar o recibo já confirmado
    await act(async () => {
      resolverPollAtrasado?.();
    });
    expect(result.current.estado.recibo?.estadoHeroi).toBe('vitoria_fase');
  });
});
