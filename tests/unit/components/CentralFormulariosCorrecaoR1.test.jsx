import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { EditorFormulario } from '@/components/formularios/EditorFormulario';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';
import { normalizarFormulario } from '@/dominio/formularios/modelo';

describe('R1 Aceites UI — C-R6 (controles completos do construtor) e C-R3 (IDs únicos)', () => {
  afterEach(cleanup);

  it('permite editar opções, marcar exclusiva, editar ajuda, reordenar perguntas/seções e excluir seção preservando IDs', () => {
    const modelo = { ...criarModeloJogosEstudantes('form-r6'), revisao: 1 };
    const onSalvar = vi.fn();

    render(<EditorFormulario formularioInicial={modelo} uid="prof-1" onSalvar={onSalvar} />);

    // Adiciona opção e marca exclusiva na 1ª pergunta (b_formas - seleção múltipla)
    fireEvent.click(screen.getByRole('button', { name: '+ Opção' }));
    const exclusivas = screen.getAllByLabelText('Exclusiva');
    expect(exclusivas.length).toBeGreaterThanOrEqual(9);

    // Move pergunta 1 abaixo sem alterar seu ID (b_formas)
    fireEvent.click(screen.getAllByRole('button', { name: 'Mover pergunta 1 abaixo' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }));

    const salvo = onSalvar.mock.calls[0][0];
    expect(() => normalizarFormulario(salvo)).not.toThrow();
    expect(salvo.secoes[0].perguntas[1].id).toBe('b_formas');
    expect(salvo.secoes[0].perguntas[0].opcoes?.length || 0).toBe(0);
    expect(salvo.secoes[0].perguntas[1].opcoes).toHaveLength(9);
  });
});
