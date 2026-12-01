import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EditarSalaModal } from '@/components/aula-gamificada/EditarSalaModal';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('permite remover questão selecionada que ficou incompatível após troca de modalidade', async () => {
  const questoes = [
    { id: 'q1', tipo: 'multipla_escolha', enunciado: 'Questão do quiz', status: 'revisada' },
    { id: 'q2', tipo: 'pares', enunciado: 'Pares para memória', status: 'revisada' },
  ];
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ turmas: [], questoes }), { status: 200 })));
  render(<EditarSalaModal estado={{ codigo: 'SALA1', titulo: 'Sala', fase: 'espera', modalidade: 'quiz', questaoIds: ['q1'], turmaIds: ['t1'] }} obterToken={async () => 'token_fixture'} />);
  await screen.findByText('Questão do quiz');
  fireEvent.change(screen.getByLabelText('Modalidade'), { target: { value: 'memoria' } });
  const selecionada = screen.getByRole('checkbox', { name: /Questão do quiz/ });
  expect(selecionada.checked).toBe(true);
  fireEvent.click(selecionada);
  expect(selecionada.checked).toBe(false);
});
