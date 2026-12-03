// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';
import { CentralAvaliacoes } from '@/components/formularios/CentralAvaliacoes';

vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Central de Avaliações R2 UI — Rede lenta, respostas tardias e troca de conta', () => {
  it('descarta resposta tardia no AcompanhamentoAplicacao quando aplicacaoId muda', async () => {
    let resolverAntigo;
    const fetchMock = vi.fn((url) => {
      if (String(url).includes('/ap-antiga')) {
        return new Promise((resolve) => {
          resolverAntigo = resolve;
        });
      }
      return Promise.resolve(
        Response.json({
          aplicacao: {
            id: 'ap-nova',
            titulo: 'Aplicação Nova',
            turmaNome: '1º A',
            estadoEfetivo: 'aberta',
            revisao: 1,
          },
          contagens: { totalHistorico: 1, ativos: 1, recebidos: 0, pendentes: 1, revogados: 0 },
          destinatarios: [],
        })
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const obterToken = async () => 'tok';
    const view = render(<AcompanhamentoAplicacao aplicacaoId="ap-antiga" obterToken={obterToken} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    view.rerender(<AcompanhamentoAplicacao aplicacaoId="ap-nova" obterToken={obterToken} />);

    await waitFor(() => expect(screen.getByText(/Aplicação Nova/i)).toBeTruthy());

    await act(async () => {
      resolverAntigo(
        Response.json({
          aplicacao: {
            id: 'ap-antiga',
            titulo: 'Aplicação Antiga Vazada',
            turmaNome: '1º A',
            estadoEfetivo: 'aberta',
            revisao: 1,
          },
          contagens: { totalHistorico: 1, ativos: 1, recebidos: 0, pendentes: 1, revogados: 0 },
          destinatarios: [],
        })
      );
    });

    expect(screen.queryByText(/Aplicação Antiga Vazada/i)).toBeNull();
    expect(screen.getByText(/Aplicação Nova/i)).toBeTruthy();
  });

  it('limpa dados privados da CentralAvaliacoes ao trocar obterHeaders e receber 403', async () => {
    const headersA = async () => ({ Authorization: 'Bearer A', 'x-user-ai-auth-provider': 'django' });
    const headersB = async () => ({ Authorization: 'Bearer B', 'x-user-ai-auth-provider': 'django' });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      const auth = new Headers(opts.headers).get('Authorization');
      if (auth === 'Bearer A') {
        if (String(url).includes('/aplicacoes')) return Response.json({ aplicacoes: [] });
        return Response.json({
          formularios: [{ id: 'f1', titulo: 'Formulário Privado A', revisao: 1, disciplina: 'Mat', anoEscolar: '1º EM' }],
        });
      }
      return Response.json({ message: 'Negado' }, { status: 403 });
    });

    const view = render(<CentralAvaliacoes obterToken={async () => 'A'} obterHeaders={headersA} />);
    await waitFor(() => expect(screen.getByText('Formulário Privado A')).toBeTruthy());

    view.rerender(<CentralAvaliacoes obterToken={async () => 'B'} obterHeaders={headersB} />);
    await waitFor(() => expect(screen.queryByText('Formulário Privado A')).toBeNull());
  });
});
