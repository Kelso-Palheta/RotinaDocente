import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('exibe Excluir aplicação apenas quando recebidos === 0 e chama DELETE confirmando exclusão', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, opts = {}) => {
    if (opts.method === 'DELETE') {
      return Response.json({ excluida: true, aplicacaoId: 'ap-1' });
    }
    return Response.json({
      aplicacao: {
        id: 'ap-1',
        titulo: 'Jogos 101',
        turmaNome: '101',
        estadoEfetivo: 'aberta',
        revisao: 2,
      },
      contagens: { totalHistorico: 2, ativos: 2, recebidos: 0, pendentes: 2, indisponiveis: 0 },
      destinatarios: [{ destId: 'd1', alunoNome: 'Ana', enviado: false, elegivelAtual: true, revogado: false }],
    });
  });

  render(<AcompanhamentoAplicacao aplicacaoId="ap-1" obterToken={async () => 'tk'} />);
  const btnExcluir = await screen.findByRole('button', { name: 'Excluir aplicação' });

  await act(async () => {
    fireEvent.click(btnExcluir);
  });

  await waitFor(() => {
    expect(screen.getByText(/Aplicação excluída e removida do Portal do Aluno/i)).toBeInTheDocument();
  });

  const chamadaDel = f.mock.calls.find(([, o]) => o?.method === 'DELETE');
  expect(chamadaDel).toBeTruthy();
  expect(JSON.parse(chamadaDel[1].body)).toEqual({ expectedRevision: 2 });
});

it('oculta Excluir aplicação quando já existem respostas recebidas', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({
      aplicacao: {
        id: 'ap-2',
        titulo: 'Jogos 203',
        turmaNome: '203',
        estadoEfetivo: 'aberta',
        revisao: 1,
      },
      contagens: { totalHistorico: 2, ativos: 2, recebidos: 1, pendentes: 1, indisponiveis: 0 },
      destinatarios: [{ destId: 'd1', alunoNome: 'Ana', enviado: true, elegivelAtual: true, revogado: false }],
    })
  );

  render(<AcompanhamentoAplicacao aplicacaoId="ap-2" obterToken={async () => 'tk'} />);
  await screen.findByText('Jogos 203');
  expect(screen.queryByRole('button', { name: 'Excluir aplicação' })).not.toBeInTheDocument();
});
