import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { PublicarNotasModal } from '@/components/diario/PublicarNotasModal';
afterEach(cleanup);
const turmas = ['103', '104'].map((id) => ({
  id,
  nome: id,
  alunos: [{ id: 'a', nome: 'Pessoa', dataNascimento: '1503' }],
  bimestres: { 1: { atividades: [], notas: {} } },
}));
it('publicação atual envia modo incremental e turma explícita; resultado distingue sem alteração de publicado', async () => {
  const publicar = vi.fn(async () => ({
    resultados: [
      { turmaId: '103', alunoId: 'a', nome: 'Pessoa', status: 'sem_alteracao' },
    ],
  }));
  render(
    <PublicarNotasModal
      turmas={turmas}
      turmaInicialId="103"
      bimestre={1}
      onPublicar={publicar}
      onClose={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar publicação' }));
  await waitFor(() => expect(publicar).toHaveBeenCalled());
  expect(publicar.mock.calls[0][0]).toMatchObject({
    modo: 'alteradas',
    turmaId: '103',
    todasTurmas: false,
  });
  expect(await screen.findByText('Pessoa: Sem alteração')).toBeInTheDocument();
});
it('sem turma inicial exige escolha e não seleciona todas implicitamente', () => {
  render(
    <PublicarNotasModal
      turmas={turmas}
      bimestre={1}
      onPublicar={vi.fn()}
      onClose={() => {}}
    />,
  );
  expect(screen.getByLabelText('Turma para publicar')).toHaveValue('');
  expect(
    screen.getByRole('button', { name: 'Confirmar publicação' }),
  ).toBeDisabled();
});
it('retry preserva escopo Todas já confirmado; Nova publicação volta à turma atual', async () => {
  const publicar = vi.fn(async () => ({ resultados: [] }));
  render(
    <PublicarNotasModal
      turmas={turmas}
      turmaInicialId="103"
      bimestre={1}
      resultadoInicial={{
        turmaIds: ['103', '104'],
        periodo: '1',
        resultados: [
          {
            turmaId: '104',
            alunoId: 'a',
            nome: 'Pessoa',
            status: 'error',
            error: 'Falhou',
          },
        ],
      }}
      onPublicar={publicar}
      onClose={() => {}}
    />,
  );
  expect(screen.getByLabelText('Turma para publicar')).toHaveValue('todas');
  fireEvent.click(
    screen.getByRole('button', { name: 'Tentar somente as falhas' }),
  );
  await waitFor(() => expect(publicar).toHaveBeenCalled());
  expect(publicar.mock.calls[0][0].turmas.map((t) => t.id)).toEqual([
    '103',
    '104',
  ]);
  expect(publicar.mock.calls[0][0].alvos).toEqual([
    { turmaId: '104', alunoId: 'a' },
  ]);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Nova publicação' }),
  );
  expect(screen.getByLabelText('Turma para publicar')).toHaveValue('103');
});
