import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import PaginaEditar from '@/app/avaliacoes/[id]/page';
import PortalAluno from '@/app/aluno/notas/page';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
import { criarHandlerAlunoFormularios } from '@/infraestrutura/formularios/http';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';

const ctx = vi.hoisted(() => ({ user: { uid: 'prof-A' }, loading: false }));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock('@/lib/auth-context', () => ({ useAuth: () => ctx }));
vi.mock('@/components/formularios/authDocenteCliente', () => ({
  obterHeadersDocente: async (u) => ({ Authorization: `Bearer ${u.uid}` }),
}));
vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useParams: () => ({ id: 'form-1' }),
  useRouter: () => router,
}));
vi.mock('@/components/aula-gamificada/AcessoAulaGamificada', () => ({
  AcessoAulaGamificada: () => null,
}));
vi.mock('@/lib/aluno/boletim-pdf', () => ({ generateBoletimPDF: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
  ctx.user = { uid: 'prof-A' };
});

it('integração real RespostasAlunoService -> HTTP -> PortalAluno atravessa orçamento de 10 rodadas de revogados até item ativo', async () => {
  const loginKey = 'b'.repeat(64);
  const dId = destIdCanonico('prof-A', 't1', 'al1');
  const registros = [
    ...Array.from({ length: 215 }, (_, i) => ({
      aplicacaoId: `ap-rev-${i + 1}`,
      destId: dId,
      revogado: true,
      enviadoEmMs: null,
      publicadoEmMs: 10_000 - i,
    })),
    {
      aplicacaoId: 'ap-ativa-216',
      destId: dId,
      revogado: false,
      enviadoEmMs: null,
      publicadoEmMs: 10_000 - 215,
    },
  ].map((r) => ({
    ...r,
    cursor: Buffer.from(
      JSON.stringify({ publicadoEmMs: r.publicadoEmMs, aplicacaoId: r.aplicacaoId })
    ).toString('base64url'),
  }));

  const store = {
    listarVinculosAluno: async () => [{ professorUid: 'prof-A', turmaId: 't1', alunoId: 'al1' }],
    lerTurmasDocente: async () => [{ id: 't1', alunos: [{ id: 'al1' }] }],
    listarDestinatariosPorAluno: async (ids, { limite, cursor }) => {
      const c = cursor ? JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) : null;
      return registros
        .filter(
          (r) =>
            ids.includes(r.destId) &&
            (!c ||
              r.publicadoEmMs < c.publicadoEmMs ||
              (r.publicadoEmMs === c.publicadoEmMs && r.aplicacaoId < c.aplicacaoId))
        )
        .slice(0, limite);
    },
    doc: (p) => p,
    ler: async (p) => {
      if (p.includes('/rascunhos/')) return null;
      if (p.endsWith('ap-ativa-216')) {
        return {
          id: 'ap-ativa-216',
          ownerUid: 'prof-A',
          versaoId: 'v1',
          titulo: 'Avaliação Ativa Após Orçamento',
          evento: 'Jogos Escolares',
          turmaNome: '1º EM A',
          estado: 'aberta',
          prazoEmMs: Date.now() + 3_600_000,
        };
      }
      return null;
    },
  };

  const handler = criarHandlerAlunoFormularios({
    autenticar: async () => ({ tipo: 'aluno', loginKey }),
    service: new RespostasAlunoService({ store }),
  });

  sessionStorage.setItem(
    'aluno_login',
    JSON.stringify({ professorUid: 'prof-A', turmaId: 't1', alunoId: 'al1', nome: 'Estudante R4' })
  );

  const chamadasForms = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const urlStr = String(url);
    if (urlStr.includes('/api/aluno/formularios')) {
      chamadasForms.push(urlStr);
      return handler.listar(new Request(`https://app.local${urlStr}`, { method: 'GET' }));
    }
    return Response.json({
      notas: { bimestres: {}, recuperacao: {} },
      atividades: [],
      jogos: [],
      entregas: [],
      tokens: {},
      falhas: {},
    });
  });

  render(<PortalAluno />);

  const btnMais = await screen.findByRole('button', { name: 'Carregar mais formulários' });
  expect(btnMais).toBeInTheDocument();
  expect(chamadasForms).toEqual(['/api/aluno/formularios']);
  expect(screen.queryByText('Avaliação Ativa Após Orçamento')).not.toBeInTheDocument();

  await act(async () => {
    fireEvent.click(btnMais);
  });

  expect(await screen.findByText('Avaliação Ativa Após Orçamento')).toBeInTheDocument();
  expect(chamadasForms).toHaveLength(2);
  expect(chamadasForms[1]).toContain('cursor=');
  expect(screen.queryByRole('button', { name: 'Carregar mais formulários' })).not.toBeInTheDocument();
});

it('Portal preserva erro/retry e isola conta em paginação explícita de formulários', async () => {
  const loginA = JSON.stringify({ professorUid: 'prof-A', turmaId: 't1', alunoId: 'al-A', nome: 'Aluno A' });
  const loginB = JSON.stringify({ professorUid: 'prof-B', turmaId: 't2', alunoId: 'al-B', nome: 'Aluno B' });
  sessionStorage.setItem('aluno_login', loginA);

  let tentativaPag = 0;
  let resolverJsonTardio;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const urlStr = String(url);
    if (urlStr === '/api/aluno/formularios') {
      return Response.json({ formularios: [], proximoCursor: 'cur-p1' });
    }
    if (urlStr.includes('/api/aluno/formularios?cursor=cur-p1')) {
      tentativaPag += 1;
      if (tentativaPag === 1) {
        return Response.json({ message: 'Falha transitória' }, { status: 500 });
      }
      if (tentativaPag === 2) {
        return Response.json({
          formularios: [
            {
              aplicacaoId: 'ap-rec',
              versaoId: 'v1',
              titulo: 'Formulário Recuperado',
              prazoEmMs: Date.now() + 3_600_000,
              estadoEfetivo: 'aberta',
              situacao: 'pendente',
              origem: 'central_formularios',
              rota: '/aluno/formularios/ap-rec',
            },
          ],
          proximoCursor: 'cur-p2',
        });
      }
      return {
        ok: true,
        json: () =>
          new Promise((resolve) => {
            resolverJsonTardio = resolve;
          }),
      };
    }
    if (urlStr.includes('/api/aluno/formularios?cursor=cur-p2')) {
      return {
        ok: true,
        json: () =>
          new Promise((resolve) => {
            resolverJsonTardio = resolve;
          }),
      };
    }
    return Response.json({
      notas: { bimestres: {}, recuperacao: {} },
      atividades: [],
      jogos: [],
      entregas: [],
      tokens: {},
      falhas: {},
    });
  });

  render(<PortalAluno />);
  const btnMais = await screen.findByRole('button', { name: 'Carregar mais formulários' });

  await act(async () => {
    fireEvent.click(btnMais);
  });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Alguns formulários estão indisponíveis agora. Suas notas e jogos continuam preservados.'
  );
  expect(screen.getByRole('button', { name: 'Carregar mais formulários' })).toBeInTheDocument();

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Carregar mais formulários' }));
  });
  expect(await screen.findByText('Formulário Recuperado')).toBeInTheDocument();

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Carregar mais formulários' }));
  });
  await waitFor(() => expect(resolverJsonTardio).toBeTypeOf('function'));

  sessionStorage.setItem('aluno_login', loginB);
  await act(async () => {
    resolverJsonTardio({
      formularios: [
        {
          aplicacaoId: 'ap-vazado-A',
          versaoId: 'v1',
          titulo: 'Formulário Privado Aluno A',
          prazoEmMs: Date.now() + 3_600_000,
          estadoEfetivo: 'aberta',
          situacao: 'pendente',
          origem: 'central_formularios',
          rota: '/aluno/formularios/ap-vazado-A',
        },
      ],
      proximoCursor: null,
    });
  });

  expect(screen.queryByText('Formulário Privado Aluno A')).not.toBeInTheDocument();
});

it('JSON tardio de publicar e desmontagem durante salvar em /avaliacoes/[id] não vazam estado', async () => {
  const form = { ...criarModeloJogosEstudantes('form-1'), titulo: 'Formulário Conta A', revisao: 1 };
  const turmas = [{ id: 't1', nome: '1º EM', alunos: [{ id: 'al1', nome: 'Ana' }] }];
  let resolverJsonSalvar;
  let resolverJsonPublicar;

  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
    const auth = new Headers(opts.headers).get('Authorization');
    if (opts.method === 'PATCH') {
      return {
        ok: true,
        json: () =>
          new Promise((resolve) => {
            resolverJsonSalvar = resolve;
          }),
      };
    }
    if (opts.method === 'POST' && String(url).includes('/publicar')) {
      return {
        ok: true,
        json: () =>
          new Promise((resolve) => {
            resolverJsonPublicar = resolve;
          }),
      };
    }
    if (auth !== 'Bearer prof-A') {
      return Response.json({ message: 'Acesso negado' }, { status: 403 });
    }
    if (String(url).includes('/turmas')) return Response.json({ turmas });
    return Response.json({ formulario: form });
  });

  const view = render(<PaginaEditar />);
  await screen.findByLabelText('Título do formulário');

  fireEvent.click(screen.getByRole('checkbox', { name: 'Ana' }));
  fireEvent.click(screen.getByRole('button', { name: 'Publicar versão imutável' }));
  await waitFor(() => expect(resolverJsonPublicar).toBeTypeOf('function'));

  ctx.user = { uid: 'prof-B' };
  await act(async () => view.rerender(<PaginaEditar />));
  await screen.findByRole('alert');

  await act(async () => {
    resolverJsonPublicar({
      aplicacao: {
        id: 'ap-vazado',
        versaoId: 'v-vazado',
        totalDestinatarios: 1,
      },
    });
  });
  expect(screen.queryByText(/Aplicação publicada!/i)).not.toBeInTheDocument();
  expect(screen.queryByDisplayValue('Formulário Conta A')).not.toBeInTheDocument();

  cleanup();
  ctx.user = { uid: 'prof-A' };
  const view2 = render(<PaginaEditar />);
  await screen.findByLabelText('Título do formulário');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
  await waitFor(() => expect(resolverJsonSalvar).toBeTypeOf('function'));

  view2.unmount();
  await act(async () => {
    resolverJsonSalvar({ formulario: { ...form, revisao: 2 } });
  });
});
