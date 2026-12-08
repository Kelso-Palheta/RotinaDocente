import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import RelatorioAvaliacao from '@/components/aula-gamificada/RelatorioAvaliacao';
import { sincronizarAvaliacaoDiario } from '@/components/aula-gamificada/api';

const relatorio = { revision: 1, sala: { codigo: 'PAR123', modoAplicacao: 'remota', finalidade: 'avaliativa', fase: 'pergunta' },
  configuracaoCongelada: { bimestre: 2, valorMaximo: 10 }, resumoTurma: { concluidos: 1, pendentes: 2 },
  alunos: [{ participanteId: 'p1', nome: 'Ana', concluida: true, notaFinal: 10 }, { participanteId: 'p2', nome: 'Bruno', concluida: false, notaFinal: null }] };

describe('UI notas parciais de jogo remoto', () => {
  it('oferece revisão só do concluído e prévia explícita antes de confirmar mantendo aplicação aberta', async () => {
    const fetchMock = vi.fn(async (url, options = {}) => {
      if (options.method === 'POST') {
        const b = JSON.parse(options.body);
        return { ok: true, json: async () => b.dryRun ? { previa: { parcial: true, previaId: 'prev_servidor', participanteIds: ['p1'], salaRevision: 1, diarioRevision: 3, bimestre: 2,
          alteracoes: [{}], linhasDetalhadas: [{ alunoId: 'a1', alunoNome: 'Ana', turmaId: 't1', turmaNome: 'Turma', colunaNome: 'Jogo', valorMaximoColuna: 10, notaAtual: null, notaNova: 10 }] } } : { sincronizadas: 1 } };
      }
      return { ok: true, json: async () => relatorio };
    });
    vi.stubGlobal('fetch', fetchMock);
    try {
      render(<RelatorioAvaliacao codigo="PAR123" relatorioInicial={relatorio} obterToken={async () => 'sintetico'} />);
      expect(within(screen.getByText('Bruno').closest('tr')).queryByRole('button', { name: 'Revisar nota' })).toBeNull();
      expect(within(screen.getByText('Ana').closest('tr')).getByRole('button', { name: 'Revisar nota' })).toBeEnabled();
      expect(screen.queryByRole('button', { name: 'Confirmar finalização' })).toBeNull();
      expect(screen.queryByText(/Atribuir 0/)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Publicar no Portal do Aluno' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: /Prévia.*concluídos/i }));
      await screen.findByText('Jogo (10)');
      expect(fetchMock.mock.calls.filter(([, o]) => o?.method === 'POST')).toHaveLength(1);
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar sincronização no Diário' }));
      await waitFor(() => expect(fetchMock.mock.calls.filter(([, o]) => o?.method === 'POST')).toHaveLength(2));
      const bodies = fetchMock.mock.calls.filter(([, o]) => o?.method === 'POST').map(([, o]) => JSON.parse(o.body));
      expect(bodies[0]).toMatchObject({ parcial: true, dryRun: true });
      expect(bodies[1]).toMatchObject({ parcial: true, previaId: 'prev_servidor', participanteIds: ['p1'], diarioRevisionEsperada: 3, dryRun: false });
    } finally { vi.unstubAllGlobals(); }
  });

  it('cliente transporta snapshot e seleção estritos para endpoint existente', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({ sincronizadas: 1 }) }));
    await sincronizarAvaliacaoDiario({ codigo: 'PAR123', parcial: true, previaId: 'prev_servidor', participanteIds: ['p1'], fetcher });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ parcial: true, previaId: 'prev_servidor', participanteIds: ['p1'] });
  });

  it('mostra recibo parcial no relatório aberto sem sugerir finalização', () => {
    render(<RelatorioAvaliacao codigo="PAR123" relatorioInicial={{ ...relatorio, sincronizacaoParcial: { sincronizadas: 1, sincronizadaEmMs: 10_000 } }} />);
    expect(screen.getByText(/Envio parcial \(1 lançamentos\)/)).toBeInTheDocument();
    expect(screen.queryByText(/Não sincronizado/)).toBeNull();
    expect(screen.getByText(/Envio parcial preserva a aplicação e o prazo original/)).toBeInTheDocument();
  });
});
