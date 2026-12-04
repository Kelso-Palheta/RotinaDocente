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
  alunos: [{ id: `al-${id}`, nome: `Pessoa ${id}`, dataNascimento: '1503' }],
  bimestres: { 1: { atividades: [], notas: {} } },
}));
it('turma inicial restringe envio; todas as turmas só entram quando essa opção é escolhida', async () => {
  const publicar = vi.fn(async () => ({ resultados: [] }));
  render(
    <PublicarNotasModal
      turmas={turmas}
      turmaInicialId="103"
      bimestre={1}
      onPublicar={publicar}
      onClose={() => {}}
    />,
  );
  expect(screen.getByLabelText('Turma para publicar')).toHaveValue('103');
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar publicação' }));
  await waitFor(() => expect(publicar).toHaveBeenCalledTimes(1));
  expect(publicar.mock.calls[0][0].turmas.map((t) => t.id)).toEqual(['103']);
  expect(publicar.mock.calls[0][0].alvos).toBeNull();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Nova publicação' }),
  );
  fireEvent.change(screen.getByLabelText('Turma para publicar'), {
    target: { value: 'todas' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar publicação' }));
  await waitFor(() => expect(publicar).toHaveBeenCalledTimes(2));
  expect(publicar.mock.calls[1][0].turmas.map((t) => t.id)).toEqual([
    '103',
    '104',
  ]);
});
