import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';

const dados = {
  aplicacao: { id: 'ap-ux', titulo: 'Formulário UX', estadoEfetivo: 'aberta' },
  contagens: { totalHistorico: 32, ativos: 32, recebidos: 1, pendentes: 31, indisponiveis: 0 },
  destinatarios: Array.from({ length: 32 }, (_, i) => ({ destId: `d-${i}`, alunoNome: `Aluno ${i}`, enviado: i === 0, elegivelAtual: true })),
  versao: { titulo: 'Versão publicada', secoes: [{ id: 's', titulo: 'Reflexão', perguntas: [{ id: 'p', enunciado: 'Sua reflexão', tipo: 'texto_longo' }] }] },
};
const headers = async () => ({ Authorization: 'Bearer teste' });
const montar = () => render(<AcompanhamentoAplicacao aplicacaoId="ap-ux" obterHeaders={headers} />);
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('abre resposta após 32 alunos e move foco e rolagem ao detalhe', async () => {
  const scroll = vi.fn();
  // jsdom não implementa rolagem; o efeito é verificado pela chamada e pelo foco real.
  const anterior = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = scroll;
  try {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async url => Response.json(String(url).includes('/respostas?')
      ? { respostas: [{ alunoNome: 'Aluno 0', respostas: { p: 'Contribuí com a equipe.' } }] } : dados));
    montar();
    fireEvent.click(await screen.findByRole('button', { name: 'Ver resposta' }));
    const detalhe = await screen.findByRole('region', { name: 'Resposta de Aluno 0' });
    await waitFor(() => expect(document.activeElement).toBe(detalhe));
    expect(scroll).toHaveBeenCalled();
    expect(screen.getByDisplayValue('Contribuí com a equipe.')).toBeDisabled();
  } finally { Element.prototype.scrollIntoView = anterior; }
});

it('informa carregamento da resposta e bloqueia novo clique', async () => {
  let concluir;
  vi.spyOn(globalThis, 'fetch').mockImplementation(url => String(url).includes('/respostas?')
    ? new Promise(resolve => { concluir = resolve; }) : Promise.resolve(Response.json(dados)));
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Ver resposta' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Carregando resposta');
  expect(screen.getByRole('button', { name: 'Ver resposta' })).toBeDisabled();
  await act(async () => concluir(Response.json({ respostas: [] })));
});

it('confirma atualização sem novos envios e informa falha na próxima tentativa', async () => {
  const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(dados));
  montar();
  const atualizar = await screen.findByRole('button', { name: 'Atualizar lista' });
  fireEvent.click(atualizar);
  expect(await screen.findByRole('status')).toHaveTextContent('Lista atualizada');
  f.mockRejectedValueOnce(new Error('Falha de rede'));
  fireEvent.click(atualizar);
  expect(await screen.findByRole('alert')).toHaveTextContent('Falha de rede');
  expect(screen.queryByText('Lista atualizada.')).not.toBeInTheDocument();
});

it('retorno vazio exibe erro explícito', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async url => Response.json(String(url).includes('/respostas?') ? { respostas: [] } : dados));
  montar();
  fireEvent.click(await screen.findByRole('button', { name: 'Ver resposta' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Resposta não encontrada');
});
