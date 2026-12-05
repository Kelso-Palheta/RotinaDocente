import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { EditorFormulario } from '@/components/formularios/EditorFormulario';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';

describe('CF-11 e CF-15: Editor, prévia igual ao renderer, duplo clique e resposta tardia', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('adiciona seção/pergunta, alterna para prévia idêntica ao renderer e bloqueia duplo clique no salvar', async () => {
    let resolverSalvar;
    const onSalvar = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverSalvar = resolve;
        })
    );
    const modelo = { ...criarModeloJogosEstudantes('form-ed-1'), revisao: 1 };

    render(
      <EditorFormulario
        formularioInicial={modelo}
        uid="prof-1"
        onSalvar={onSalvar}
      />
    );

    // Sem botões inoperantes de IA
    expect(screen.queryByRole('button', { name: /\bIA\b|Gerar com/i })).not.toBeInTheDocument();

    // Edita título e adiciona nova pergunta
    fireEvent.change(screen.getByLabelText('Título do formulário'), {
      target: { value: 'Jogos 1º A — Editado' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: '+ Pergunta' })[0]);

    // Prévia usa o mesmo renderer
    fireEvent.click(screen.getByRole('button', { name: 'Prévia' }));
    expect(screen.getByText('Jogos 1º A — Editado')).toBeInTheDocument();
    expect(screen.getByText(/orientam a avaliação pedagógica/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

    // Duplo clique síncrono no salvar -> apenas 1 chamada
    const salvarBtn = screen.getByRole('button', { name: 'Salvar rascunho' });
    fireEvent.click(salvarBtn);
    fireEvent.click(salvarBtn);
    expect(onSalvar).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolverSalvar({ ...modelo, titulo: 'Jogos 1º A — Editado', revisao: 2 });
    });

    await waitFor(() => {
      expect(screen.getByText(/Salvo · revisão 2/)).toBeInTheDocument();
    });
  });

  it('descarta resposta tardia de salvamento quando o uid docente muda', async () => {
    let resolverSalvar;
    const onSalvar = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverSalvar = resolve;
        })
    );
    const modelo = { ...criarModeloJogosEstudantes('form-ed-2'), revisao: 1 };

    const { rerender } = render(
      <EditorFormulario formularioInicial={modelo} uid="prof-1" onSalvar={onSalvar} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    expect(onSalvar).toHaveBeenCalledTimes(1);

    rerender(
      <EditorFormulario
        formularioInicial={{ ...modelo, id: 'form-outro', titulo: 'Outro Docente' }}
        uid="prof-2"
        onSalvar={onSalvar}
      />
    );

    await act(async () => {
      resolverSalvar({ ...modelo, titulo: 'Vazamento Prof 1', revisao: 9 });
    });

    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Outro Docente');
  });
});
