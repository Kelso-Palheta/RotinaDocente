import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { PublicarFormulario } from '@/components/formularios/PublicarFormulario';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const turmasMock = [
  {
    id: 't101',
    nome: '101',
    alunos: [
      { id: 'a1', nome: 'Alice Vitoria' },
      { id: 'a2', nome: 'Ana Beatriz' },
    ],
  },
  {
    id: 't203',
    nome: '203',
    alunos: [
      { id: 'b1', nome: 'Bruno Silva' },
      { id: 'b2', nome: 'Carla Dias' },
    ],
  },
];

it('não pré-seleciona a turma 101, exibe publicações do formulário, carrega turma/destinatários e trava duplicata aberta', async () => {
  const onCarregarDestinatariosAplicacao = vi.fn(async (apId) =>
    apId === 'ap-203' ? ['b2'] : ['a1', 'a2']
  );
  const onPublicar = vi.fn(async (payload) => ({
    aplicacao: { id: 'ap-nova', turmaId: payload.turmaId, versaoId: 'v-1' },
  }));

  render(
    <PublicarFormulario
      formId="form-1"
      revisao={2}
      tituloPadrao="203 - Jogos Escolares"
      turmas={turmasMock}
      aplicacoesExistentes={[
        {
          id: 'ap-203',
          turmaId: 't203',
          turmaNome: '203',
          estado: 'aberta',
          estadoEfetivo: 'aberta',
          totalDestinatariosOriginal: 1,
          titulo: '203 - Jogos Escolares',
        },
        {
          id: 'ap-101-enc',
          turmaId: 't101',
          turmaNome: '101',
          estado: 'encerrada',
          estadoEfetivo: 'encerrada',
          totalDestinatariosOriginal: 2,
          titulo: '101 - Jogos Escolares',
        },
      ]}
      onCarregarDestinatariosAplicacao={onCarregarDestinatariosAplicacao}
      onPublicar={onPublicar}
    />
  );

  // Não pré-seleciona a primeira turma (101) quando há múltiplas turmas
  const selectTurma = screen.getByLabelText('Turma');
  expect(selectTurma).toHaveValue('');
  expect(screen.getByText('Publicações deste formulário (2)')).toBeInTheDocument();
  expect(screen.getByRole('option', { name: /203 \(já publicada · aberta\)/ })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: /101 \(já publicada · encerrada\)/ })).toBeInTheDocument();

  // Ao clicar em "Ver turma e destinatários" da 203, seleciona turma 203 e marca exatamente os destinatários dela
  const botoesVer = screen.getAllByRole('button', { name: 'Ver turma e destinatários' });
  await act(async () => {
    fireEvent.click(botoesVer[0]);
  });

  await waitFor(() => {
    expect(selectTurma).toHaveValue('t203');
    expect(screen.getByRole('checkbox', { name: 'Carla Dias' })).toBeChecked();
  });
  expect(screen.getByRole('checkbox', { name: 'Bruno Silva' })).not.toBeChecked();
  expect(screen.getByText(/Exibindo 1 destinatário\(s\) configurados na publicação da turma 203/i)).toBeInTheDocument();

  // Turma 203 tem publicação aberta -> botão fica travado até confirmar duplicata
  const btnPublicar = screen.getByRole('button', { name: 'Publicar versão imutável' });
  expect(btnPublicar).toBeDisabled();
  expect(screen.getByRole('alert')).toHaveTextContent(/já possui uma aplicação aberta/i);

  // Turma 101 tem apenas encerrada -> permite publicar normalmente e reseta seleção/turma após publicar
  fireEvent.change(selectTurma, { target: { value: 't101' } });
  expect(screen.queryByText(/já possui uma aplicação aberta/i)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Selecionar todos' }));
  expect(btnPublicar).not.toBeDisabled();

  await act(async () => {
    fireEvent.click(btnPublicar);
  });

  expect(onPublicar).toHaveBeenCalledTimes(1);
  expect(onPublicar.mock.calls[0][0]).toMatchObject({
    turmaId: 't101',
    bloquearDuplicataAberta: true,
    evento: 'Jogos Escolares',
  });
  expect(selectTurma).toHaveValue('');
});

it('sincroniza o Título da aplicação quando tituloPadrao muda sem edição manual divergente', () => {
  const { rerender } = render(
    <PublicarFormulario
      formId="form-1"
      revisao={1}
      tituloPadrao="Título Inicial"
      turmas={turmasMock}
      onPublicar={vi.fn()}
    />
  );

  expect(screen.getByLabelText('Título da aplicação')).toHaveValue('Título Inicial');

  rerender(
    <PublicarFormulario
      formId="form-1"
      revisao={2}
      tituloPadrao="203 - Jogos Escolares"
      turmas={turmasMock}
      onPublicar={vi.fn()}
    />
  );
  expect(screen.getByLabelText('Título da aplicação')).toHaveValue('203 - Jogos Escolares');

  fireEvent.change(screen.getByLabelText('Título da aplicação'), {
    target: { value: 'Título Personalizado Manual' },
  });
  rerender(
    <PublicarFormulario
      formId="form-1"
      revisao={3}
      tituloPadrao="Outro Título do Editor"
      turmas={turmasMock}
      onPublicar={vi.fn()}
    />
  );
  expect(screen.getByLabelText('Título da aplicação')).toHaveValue('Título Personalizado Manual');
});
