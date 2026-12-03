import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';
import PaginaAcompanhamento from '@/app/avaliacoes/aplicacoes/[id]/page';
vi.mock('@/lib/auth-context', () => ({ useAuth: () => ({ user: { uid: 'django-1', isDjango: true }, loading: false }) }));
vi.mock('@/components/formularios/authDocenteCliente', () => ({ obterHeadersDocente: async () => ({ Authorization: 'Bearer django-token', 'x-user-ai-auth-provider': 'django' }) }));
vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({ useParams: () => ({ id: 'ap-1' }), useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const dados = (titulo = 'Aplicação privada A', revogado = false) => ({ aplicacao: { id: 'ap-1', titulo, estadoEfetivo: 'aberta', revisao: 1 }, contagens: { totalHistorico: 2, ativos: 2, recebidos: 1, pendentes: 1, indisponiveis: 0 }, destinatarios: [{ destId: 'pendente', alunoNome: 'Pendente', enviado: false, elegivelAtual: true, revogado }, { destId: 'recebido', alunoNome: 'Recebido', enviado: true, elegivelAtual: true, revogado: false }] });
it('página real de acompanhamento transmite provider Django ao componente e API', async () => {
  const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(dados()));
  render(<PaginaAcompanhamento />);
  await screen.findByText('Aplicação privada A');
  expect(new Headers(f.mock.calls[0][1].headers).get('x-user-ai-auth-provider')).toBe('django');
});
it('revogar e atualizar lista libera operações seguintes de leitura de resposta', async () => {
  let revogado = false;
  const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
    if (opts.method === 'POST') { revogado = true; return Response.json({ ok: true }); }
    if (String(url).includes('/respostas?')) return Response.json({ respostas: [] });
    return Response.json(dados('Aplicação', revogado));
  });
  render(<AcompanhamentoAplicacao aplicacaoId="ap-1" obterToken={async () => 'token'} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Revogar' }));
  await screen.findByText('Revogado');
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Ver resposta' })));
  expect(f.mock.calls.some(([url]) => String(url).includes('/respostas?'))).toBe(true);
});
it('troca de conta oculta imediatamente dados privados durante carregamento da nova conta', async () => {
  const hA = async () => ({ Authorization: 'Bearer A' });
  const hB = async () => ({ Authorization: 'Bearer B' });
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, opts) => {
    if (new Headers(opts.headers).get('Authorization') === 'Bearer A') return Response.json(dados());
    return new Promise(() => {});
  });
  const view = render(<AcompanhamentoAplicacao aplicacaoId="ap-1" obterHeaders={hA} />);
  await screen.findByText('Aplicação privada A');
  await act(async () => view.rerender(<AcompanhamentoAplicacao aplicacaoId="ap-1" obterHeaders={hB} />));
  expect(screen.queryByText('Aplicação privada A')).not.toBeInTheDocument();
});
