import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { PublicarFormulario } from '@/components/formularios/PublicarFormulario';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const turmasMock = [
  {
    id: 't1',
    nome: '1º EM A',
    alunos: [
      { id: 'al-ana', nome: 'Ana Clara' },
      { id: 'al-joao', nome: 'João Pedro' },
      { id: 'al-maria', nome: 'Maria Eduarda' },
    ],
  },
  {
    id: 't2',
    nome: '1º EM B',
    alunos: [{ id: 'al-lucas', nome: 'Lucas Silva' }],
  },
];

it('filtra estudantes sem acentos/maiúsculas, preserva seleções entre buscas e envia todos marcados', async () => {
  const onPublicar = vi.fn(async () => ({
    aplicacao: { id: 'ap-1', versaoId: 'v-1' },
  }));

  render(
    <PublicarFormulario
      formId="form-1"
      revisao={1}
      tituloPadrao="Comissão Organizadora"
      turmas={turmasMock}
      onPublicar={onPublicar}
    />
  );

  expect(screen.getByLabelText('Turma')).toHaveValue('');
  fireEvent.change(screen.getByLabelText('Turma'), { target: { value: 't1' } });

  const busca = screen.getByLabelText('Buscar estudante por nome');
  fireEvent.change(busca, { target: { value: 'joao' } });

  expect(screen.getByRole('checkbox', { name: 'João Pedro' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Ana Clara' })).not.toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'Maria Eduarda' })).not.toBeInTheDocument();
  expect(screen.getByText('Exibindo 1 de 3')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('checkbox', { name: 'João Pedro' }));
  expect(screen.getByText('Destinatários (1/3)')).toBeInTheDocument();

  fireEvent.change(busca, { target: { value: 'MARIA' } });
  expect(screen.getByRole('checkbox', { name: 'Maria Eduarda' })).toBeInTheDocument();
  expect(screen.queryByRole('checkbox', { name: 'João Pedro' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('checkbox', { name: 'Maria Eduarda' }));
  expect(screen.getByText('Destinatários (2/3)')).toBeInTheDocument();

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Publicar versão imutável' }));
  });

  expect(onPublicar).toHaveBeenCalledTimes(1);
  expect(onPublicar.mock.calls[0][0].destinatarioIds.sort()).toEqual(['al-joao', 'al-maria']);
});

it('exibe estado vazio sem perder seleções e limpa busca/seleção ao trocar de turma', () => {
  render(
    <PublicarFormulario
      formId="form-1"
      revisao={1}
      tituloPadrao="Jogos Escolares"
      turmas={turmasMock}
      onPublicar={vi.fn()}
    />
  );

  fireEvent.change(screen.getByLabelText('Turma'), { target: { value: 't1' } });

  const busca = screen.getByLabelText('Buscar estudante por nome');
  fireEvent.change(busca, { target: { value: 'ana' } });
  fireEvent.click(screen.getByRole('button', { name: 'Selecionar filtrados' }));
  expect(screen.getByText('Destinatários (1/3)')).toBeInTheDocument();

  fireEvent.change(busca, { target: { value: 'inexistente' } });
  expect(screen.getByText('Nenhum estudante encontrado para esta busca.')).toBeInTheDocument();
  expect(screen.getByText('Destinatários (1/3)')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));
  expect(busca).toHaveValue('');
  expect(screen.getByRole('checkbox', { name: 'Ana Clara' })).toBeChecked();

  fireEvent.change(screen.getByLabelText('Turma'), { target: { value: 't2' } });
  expect(busca).toHaveValue('');
  expect(screen.getByText('Destinatários (0/1)')).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Lucas Silva' })).not.toBeChecked();

  fireEvent.click(screen.getByRole('button', { name: 'Selecionar todos' }));
  expect(screen.getByText('Destinatários (1/1)')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
  expect(screen.getByText('Destinatários (0/1)')).toBeInTheDocument();
});
