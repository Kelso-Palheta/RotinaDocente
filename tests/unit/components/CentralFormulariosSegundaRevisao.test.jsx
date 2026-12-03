import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { CentralAvaliacoes } from '@/components/formularios/CentralAvaliacoes';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';
import PaginaEditar from '@/app/avaliacoes/[id]/page';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';
const contexto = vi.hoisted(() => ({ user: { uid: 'prof-A' }, loading: false }));
vi.mock('@/lib/auth-context', () => ({ useAuth: () => contexto }));
vi.mock('@/components/formularios/authDocenteCliente', () => ({ obterHeadersDocente: async user => ({ Authorization: `Bearer ${user.uid}` }) }));
vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({ useParams: () => ({ id: 'form-1' }), useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); contexto.user = { uid: 'prof-A' }; });
const djangoHeaders = { Authorization: 'Bearer django-token', 'x-user-ai-auth-provider': 'django' };
it('Django preserva provider no acompanhamento da aplicação', async () => {
  const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'Negado' }, { status: 401 }));
  render(<AcompanhamentoAplicacao aplicacaoId="ap-1" obterToken={async () => 'django-token'} obterHeaders={async () => djangoHeaders} />);
  await waitFor(() => expect(f).toHaveBeenCalled());
  expect(new Headers(f.mock.calls[0][1].headers).get('x-user-ai-auth-provider')).toBe('django');
});
it('Django preserva provider ao carregar segunda página de formulários', async () => {
  const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async url => Response.json(String(url).includes('/aplicacoes') ? { aplicacoes: [] } : { formularios: [], proximoCursor: 'cursor-1' }));
  render(<CentralAvaliacoes obterToken={async () => 'django-token'} obterHeaders={async () => djangoHeaders} />);
  fireEvent.click(await screen.findByRole('button', { name: /Carregar mais formulários/i }));
  await waitFor(() => expect(f).toHaveBeenCalledTimes(3));
  expect(new Headers(f.mock.calls[2][1].headers).get('x-user-ai-auth-provider')).toBe('django');
});
it('troca de conta não mantém formulário privado da conta anterior após acesso negado', async () => {
  const form = { ...criarModeloJogosEstudantes('form-1'), titulo: 'Formulário privado A', revisao: 1 };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
    if (String(url).includes('/turmas')) return Response.json({ turmas: [] });
    if (new Headers(opts.headers).get('Authorization') === 'Bearer prof-A') return Response.json({ formulario: form });
    return Response.json({ message: 'Acesso negado' }, { status: 403 });
  });
  const view = render(<PaginaEditar />);
  await waitFor(() => expect(screen.getByLabelText('Título do formulário')).toHaveValue('Formulário privado A'));
  contexto.user = { uid: 'prof-B' };
  await act(async () => view.rerender(<PaginaEditar />));
  expect(screen.queryAllByDisplayValue('Formulário privado A')).toHaveLength(0);
});
it('não publica silenciosamente snapshot antigo com alterações locais não salvas', async () => {
  let salvo = { ...criarModeloJogosEstudantes('form-1'), titulo: 'Versão antiga', revisao: 1 };
  const publicados = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
    if (String(url).includes('/turmas')) return Response.json({ turmas: [{ id: 't1', nome: 'Turma', alunos: [{ id: 'a1', nome: 'Aluno' }] }] });
    if (opts.method === 'PATCH') { salvo = { ...JSON.parse(opts.body).formulario, revisao: 2 }; return Response.json({ formulario: salvo }); }
    if (String(url).endsWith('/publicar')) { publicados.push(salvo.titulo); return Response.json({ aplicacao: { id: 'ap-1' } }); }
    return Response.json({ formulario: salvo });
  });
  render(<PaginaEditar />);
  const titulo = await screen.findByLabelText('Título do formulário');
  fireEvent.change(titulo, { target: { value: 'Versão nova desejada' } });
  fireEvent.click(screen.getByRole('button', { name: 'Selecionar todos' }));
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Publicar versão imutável' })));
  expect(publicados).not.toContain('Versão antiga');
});
