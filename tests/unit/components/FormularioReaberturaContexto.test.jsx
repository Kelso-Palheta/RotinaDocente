import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/components/formularios/ReabrirFormularioPendentes', () => ({
  ReabrirFormularioPendentes: ({
    onReabrir
  }) => <button onClick={() => onReabrir({})}>Teste reabertura</button>
}));
vi.mock('@/components/formularios/TabelaNotas', () => ({
  TabelaNotas: () => null
}));
vi.mock('@/components/formularios/CalculoNota', () => ({
  ConfiguracaoNota: () => null,
  ResultadoNota: () => null
}));
vi.mock('@/components/formularios/EnvioNotasDiario', () => ({
  EnvioNotasDiario: () => null
}));
vi.mock('@/components/envios/IndicadorEnvios', () => ({
  ConsultaEnviosConcluida: () => null
}));
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const dados = titulo => ({
  aplicacao: {
    id: titulo,
    titulo,
    estadoEfetivo: 'encerrada',
    revisao: 1
  },
  contagens: {
    recebidos: 0,
    pendentes: 1,
    ativos: 1,
    totalHistorico: 1
  },
  destinatarios: []
});
it('refresh tardio da reabertura não anuncia sucesso na outra conta', async () => {
  let soltar,
    leiturasA = 0;
  const pendente = new Promise(r => {
    soltar = r;
  });
  vi.stubGlobal('fetch', vi.fn(async url => {
    if (url.includes('/A')) {
      leiturasA++;
      return leiturasA === 1 ? Response.json(dados('A')) : pendente;
    }
    return Response.json(dados('B'));
  }));
  const obterHeaders = async () => ({
    Authorization: 'Bearer token'
  });
  const {
    rerender
  } = render(<AcompanhamentoAplicacao aplicacaoId="A" contaUid="a" obterHeaders={obterHeaders} />);
  await screen.findByRole('heading', {
    name: 'A',
    exact: true
  });
  fireEvent.click(screen.getByRole('button', {
    name: 'Teste reabertura'
  }));
  await act(async () => {});
  rerender(<AcompanhamentoAplicacao aplicacaoId="B" contaUid="b" obterHeaders={obterHeaders} />);
  await screen.findByRole('heading', {
    name: 'B',
    exact: true
  });
  await act(async () => {
    soltar(Response.json(dados('A')));
    await pendente;
  });
  expect(screen.queryByText(/Reabertura registrada para os pendentes/)).toBeNull();
  expect(screen.getByRole('heading', {
    name: 'B',
    exact: true
  })).toBeInTheDocument();
});
