// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PaginaAcompanhamento from '@/app/avaliacoes/aplicacoes/[id]/page';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';

const ctx = vi.hoisted(() => ({ user: { uid: 'prof-A' }, loading: false }));
vi.mock('@/lib/auth-context', () => ({ useAuth: () => ctx }));
vi.mock('@/components/formularios/authDocenteCliente', () => ({
  obterHeadersDocente: async (u) => ({
    Authorization: `Bearer ${u.uid}`,
    'x-user-ai-auth-provider': 'django',
  }),
}));
vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useParams: () => ({ id: 'ap-1' }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  ctx.user = { uid: 'prof-A' };
});

describe('Central de Avaliações R3 — Fluxo página real, encerrar→ler resposta e respostas tardias', () => {
  it('página real /avaliacoes/aplicacoes/[id] preserva Django em encerrar e libera abrirResposta em seguida', async () => {
    let estadoEfetivo = 'aberta';
    const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
      expect(new Headers(opts.headers).get('x-user-ai-auth-provider')).toBe('django');
      if (String(url).endsWith('/encerrar')) {
        estadoEfetivo = 'encerrada';
        return Response.json({ aplicacao: { id: 'ap-1', estadoEfetivo: 'encerrada', revisao: 2 } });
      }
      if (String(url).includes('/respostas?destId=d1')) {
        return Response.json({ respostas: [{ id: 'd1', alunoNome: 'Ana', respostas: {} }] });
      }
      return Response.json({
        aplicacao: {
          id: 'ap-1',
          titulo: 'Avaliação Real',
          turmaNome: '1º A',
          estadoEfetivo,
          revisao: estadoEfetivo === 'aberta' ? 1 : 2,
        },
        contagens: { totalHistorico: 1, ativos: 1, recebidos: 1, pendentes: 0, revogados: 0 },
        destinatarios: [{ destId: 'd1', alunoNome: 'Ana', enviado: true, revogado: false }],
        formulario: { secoes: [] },
      });
    });

    render(<PaginaAcompanhamento />);
    await screen.findByText('Avaliação Real');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Encerrar aplicação' }));
    });
    await waitFor(() => expect(screen.getByText(/Estado: encerrada/i)).toBeTruthy());

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ver resposta' }));
    });
    expect(f.mock.calls.some(([url]) => String(url).includes('/respostas?destId=d1'))).toBe(true);
  });

  it('descarta resposta quando obterHeaders demora e a conta muda antes da rede', async () => {
    let resolverHeadersA;
    const headersA = () =>
      new Promise((resolve) => {
        resolverHeadersA = resolve;
      });
    const headersB = async () => ({ Authorization: 'Bearer B', 'x-user-ai-auth-provider': 'django' });

    const fetchMock = vi.fn(async () =>
      Response.json({
        aplicacao: { id: 'ap-1', titulo: 'Aplicação B', turmaNome: '1º B', estadoEfetivo: 'aberta', revisao: 1 },
        contagens: { totalHistorico: 0, ativos: 0, recebidos: 0, pendentes: 0, revogados: 0 },
        destinatarios: [],
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const view = render(<AcompanhamentoAplicacao aplicacaoId="ap-1" contaUid="prof-A" obterHeaders={headersA} />);
    view.rerender(<AcompanhamentoAplicacao aplicacaoId="ap-1" contaUid="prof-B" obterHeaders={headersB} />);

    await screen.findByText('Aplicação B');

    await act(async () => {
      resolverHeadersA({ Authorization: 'Bearer A', 'x-user-ai-auth-provider': 'django' });
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Authorization')).toBe('Bearer B');
  });
});
