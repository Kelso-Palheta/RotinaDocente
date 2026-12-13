import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ReabrirFormularioPendentes } from '@/components/formularios/ReabrirFormularioPendentes';
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const dados = {
  aplicacao: {
    id: 'ap',
    estadoEfetivo: 'encerrada',
    revisao: 3,
    turmaNome: '101'
  },
  destinatarios: [{
    destId: 'a',
    alunoNome: 'Ana',
    enviado: false,
    elegivelAtual: true
  }, {
    destId: 'b',
    alunoNome: 'Bia',
    enviado: false,
    elegivelAtual: true
  }, {
    destId: 'c',
    alunoNome: 'Caio',
    enviado: true,
    elegivelAtual: true
  }, {
    destId: 'd',
    alunoNome: 'Davi',
    enviado: false,
    elegivelAtual: false
  }]
};
it('seleciona só pendentes, exige prévia e confirmação, preserva corpo/id no retry', async () => {
  const fetcher = vi.fn().mockRejectedValueOnce(Error('Rede')).mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      replay: true
    })
  });
  vi.stubGlobal('fetch', fetcher);
  const onReabrir = vi.fn();
  render(<ReabrirFormularioPendentes dados={dados} obterHeaders={async () => ({
    Authorization: 'Bearer t'
  })} onReabrir={onReabrir} />);
  fireEvent.click(screen.getByRole('button', {
    name: 'Reabrir para pendentes'
  }));
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  expect(screen.queryByLabelText('Caio')).toBeNull();
  fireEvent.click(screen.getByLabelText('Bia'));
  fireEvent.change(screen.getByLabelText('Novo prazo'), {
    target: {
      value: '2099-12-31T23:59'
    }
  });
  expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', {
    name: 'Conferir reabertura'
  }));
  expect(screen.getByRole('heading', {
    name: 'Confirmar reabertura'
  })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {
    name: 'Confirmar reabertura'
  }));
  await screen.findByRole('alert');
  expect(onReabrir).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', {
    name: 'Confirmar reabertura'
  }));
  await waitFor(() => expect(onReabrir).toHaveBeenCalledTimes(1));
  const bodies = fetcher.mock.calls.map(c => JSON.parse(c[1].body));
  expect(bodies[0]).toEqual(bodies[1]);
  expect(bodies[0]).toMatchObject({
    destIds: ['a'],
    expectedRevision: 3
  });
});
it('não oferece reabertura a arquivada ou sem pendentes elegíveis', () => {
  const {
    rerender
  } = render(<ReabrirFormularioPendentes dados={{
    ...dados,
    aplicacao: {
      ...dados.aplicacao,
      estado: 'arquivada'
    }
  }} />);
  expect(screen.queryByRole('button', {
    name: 'Reabrir para pendentes'
  })).toBeNull();
  rerender(<ReabrirFormularioPendentes dados={{
    ...dados,
    destinatarios: []
  }} />);
  expect(screen.queryByRole('button', {
    name: 'Reabrir para pendentes'
  })).toBeNull();
});
