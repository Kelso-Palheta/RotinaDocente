import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { EstudioApresentacoesConteudo } from '@/components/apresentacoes/EstudioApresentacoesConteudo';
import { criarApresentacao } from '@/dominio/apresentacoes/modelo';

vi.mock('@/hooks/useAIConfig', () => ({ useAIConfig: () => ({ provider: 'gemini', temChave: true, getAIHeaders: () => ({ 'x-user-ai-provider': 'gemini', 'x-user-ai-key': 'fixture_sem_rede' }) }) }));
vi.mock('@/components/ai/ModalConectarIA', () => ({ ModalConectarIA: () => null }));
vi.mock('@/components/aula-gamificada/api', () => ({ listarPlanos: async () => ({ planos: [] }), obterPlano: vi.fn() }));
vi.mock('@/components/apresentacoes/SlideVisual', () => ({ default: ({ slide }) => <div>{slide.titulo}</div> }));

const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const preencher = () => {
  fireEvent.change(screen.getByLabelText('Tema da apresentação'), { target: { value: 'Sistema Solar' } });
  fireEvent.click(screen.getByLabelText('Minha chave pertence a projeto Free do Gemini, sem faturamento habilitado.'));
};
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('S1: cancelar enquanto autenticação está pendente impede envio HTTP posterior', async () => {
  const token = deferred();
  const transport = vi.fn(async () => Response.json({ apresentacao: criarApresentacao() }));
  vi.stubGlobal('fetch', transport);
  const obterToken = vi.fn(() => token.promise);
  render(<EstudioApresentacoesConteudo uid="prof" obterToken={obterToken} repositorio={{ listar: async () => [] }} />);
  preencher();
  fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));
  expect(obterToken).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar geração' }));
  await act(async () => { token.resolve('TOKEN_FIXTURE'); });
  console.info('S1_TOKEN_CANCELADO=' + JSON.stringify({ chamadasHTTP: transport.mock.calls.length, signalAbortado: transport.mock.calls[0]?.[1]?.signal?.aborted }));
  expect(transport).not.toHaveBeenCalled();
});

it('S1: finally de geração cancelada não desbloqueia geração seguinte ainda em andamento', async () => {
  const antiga = deferred();
  const nova = deferred();
  const transport = vi.fn().mockImplementationOnce(() => antiga.promise).mockImplementation(() => nova.promise);
  vi.stubGlobal('fetch', transport);
  render(<EstudioApresentacoesConteudo uid="prof" obterToken={async () => 'TOKEN_FIXTURE'} repositorio={{ listar: async () => [] }} />);
  preencher();
  fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));
  await waitFor(() => expect(transport).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar geração' }));
  fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));
  await waitFor(() => expect(transport).toHaveBeenCalledTimes(2));
  await act(async () => { antiga.resolve(Response.json({ apresentacao: criarApresentacao() })); });
  const botao = screen.getByRole('button', { name: /Gerar rascunho com Gemini|Preparando/ });
  const desbloqueado = !botao.disabled;
  fireEvent.click(botao);
  await act(async () => {});
  console.info('S1_FINALLY_ANTIGO=' + JSON.stringify({ botaoDesbloqueado: desbloqueado, chamadasHTTP: transport.mock.calls.length }));
  expect(transport).toHaveBeenCalledTimes(2);
});

it('S1: botão cancelar geração durante salvar não permite edição nova ser substituída pelo salvamento pendente', async () => {
  const salvo = deferred();
  let projetoSalvo;
  const repo = { listar: async () => [], salvar: vi.fn(async (_uid, p) => { projetoSalvo = p; return salvo.promise; }) };
  render(<EstudioApresentacoesConteudo uid="prof" obterToken={async () => 'TOKEN_FIXTURE'} repositorio={repo} />);
  fireEvent.click(screen.getByRole('button', { name: 'Criar em branco' }));
  fireEvent.change(screen.getByLabelText('Título da apresentação'), { target: { value: 'Título anterior' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar neste navegador' }));
  expect(repo.salvar).toHaveBeenCalledTimes(1);
  const cancelar = screen.queryByRole('button', { name: 'Cancelar geração' });
  if (cancelar) {
    fireEvent.click(cancelar);
    fireEvent.change(screen.getByLabelText('Título da apresentação'), { target: { value: 'RASCUNHO NOVO IMPORTANTE' } });
  }
  await act(async () => { salvo.resolve({ projeto: projetoSalvo, revision: 1 }); });
  console.info('S1_CANCELAR_SALVAMENTO=' + JSON.stringify({ ofereceuCancelarGeracao: Boolean(cancelar), tituloFinal: screen.getByLabelText('Título da apresentação').value }));
  expect(cancelar).toBeNull();
});
