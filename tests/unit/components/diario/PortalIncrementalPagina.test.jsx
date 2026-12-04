import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
const m = vi.hoisted(() => ({
  persistir: vi.fn(async () => {}),
  aguardar: vi.fn(async () => {}),
  token: vi.fn(async () => 'token'),
  turmas: ['103', '104'].map((id) => ({
    id,
    nome: id,
    anoLetivo: 2026,
    alunos: [{ id: 'a', nome: 'Pessoa', dataNascimento: '1503' }],
    bimestres: { 1: { atividades: [], notas: { a: { simulado: 2 } } } },
  })),
  user: null,
}));
m.user = { uid: 'p', getIdToken: m.token };
m.carregando = false;
vi.mock('../../../../frontend/node_modules/next/navigation.js', () => ({
  useRouter: () => ({ replace: () => {}, push: () => {} }),
}));
vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({
    user: m.user,
    perfil: { modulos_permitidos: ['diario-planejamento'] },
    loading: false,
  }),
}));
vi.mock('@/hooks/diario/usePersistenciaDiario', () => ({
  usePersistenciaDiario: () => ({
    turmas: m.turmas,
    historico: [],
    carregando: m.carregando,
    podeEditar: true,
    estado: 'salvo',
    persistir: m.persistir,
    aguardarSalvamento: m.aguardar,
  }),
}));
vi.mock('@/components/diario/Sidebar', () => ({ Sidebar: () => null }));
vi.mock('@/components/diario/TurmaView', () => ({
  TurmaView: ({ onPublicar }) => (
    <button onClick={onPublicar}>Publicar turma atual</button>
  ),
}));
vi.mock('@/components/diario/ProfileModal', () => ({
  ProfileModal: () => null,
}));
import DiarioPage from '@/app/diario/page';
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  m.user = { uid: 'p', getIdToken: m.token };
  m.carregando = false;
});
it('página envia modo/escopo explícitos; no-op não persiste turma e reabrir resultado preserva turma única', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({
      total: 0,
      semAlteracao: 1,
      erros: 0,
      resultados: [
        {
          turmaId: '103',
          alunoId: 'a',
          nome: 'Pessoa',
          status: 'sem_alteracao',
        },
      ],
    }),
  );
  render(<DiarioPage />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Publicar turma atual' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar publicação' }));
  await screen.findByText('Pessoa: Sem alteração');
  const body = JSON.parse(fetch.mock.calls[0][1].body);
  expect(body).toMatchObject({
    modo: 'alteradas',
    turmaId: '103',
    todasTurmas: false,
  });
  expect(body.turmas.map((t) => t.id)).toEqual(['103']);
  expect(m.persistir).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  fireEvent.click(
    screen.getByRole('button', { name: 'Ver resultado / repetir falhas' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Nova publicação' }));
  expect(screen.getByLabelText('Turma para publicar')).toHaveValue('103');
});

it('revisão: trocar conta durante token pendente bloqueia POST mesmo com o Diário da nova conta carregando', async () => {
  let liberarToken;
  m.token.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        liberarToken = resolve;
      }),
  );
  const rede = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(
      Response.json({ total: 0, semAlteracao: 1, resultados: [] }),
    );
  const view = render(<DiarioPage />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Publicar turma atual' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar publicação' }));
  await waitFor(() => expect(liberarToken).toBeTruthy());
  m.user = { uid: 'conta-B', getIdToken: vi.fn(async () => 'token-B') };
  m.carregando = true;
  view.rerender(<DiarioPage />);
  await act(async () => liberarToken('token-A'));
  expect(rede).not.toHaveBeenCalled();
  expect(screen.queryByText('Pessoa: Sem alteração')).not.toBeInTheDocument();
});
it('revisão: reabrir resultado de Todas mantém o escopo necessário para repetir falha de outra turma', async () => {
  const rede = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({
      total: 0,
      semAlteracao: 1,
      erros: 1,
      resultados: [
        {
          turmaId: '103',
          alunoId: 'a',
          nome: 'Pessoa 103',
          status: 'sem_alteracao',
        },
        {
          turmaId: '104',
          alunoId: 'a',
          nome: 'Pessoa 104',
          status: 'error',
          error: 'Falha sintética',
        },
      ],
    }),
  );
  render(<DiarioPage />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Publicar turma atual' }),
  );
  fireEvent.change(screen.getByLabelText('Turma para publicar'), {
    target: { value: 'todas' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar publicação' }));
  await screen.findByText('Pessoa 103: Sem alteração');
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  fireEvent.click(
    screen.getByRole('button', { name: 'Ver resultado / repetir falhas' }),
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Tentar somente as falhas' }),
  );
  await waitFor(() => expect(rede).toHaveBeenCalledTimes(2));
  const body = JSON.parse(rede.mock.calls[1][1].body);
  expect(body.turmas.some((t) => t.id === '104')).toBe(true);
  expect(body.alvos).toEqual([{ turmaId: '104', alunoId: 'a' }]);
});
