import React, { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { EditorFormulario } from '@/components/formularios/EditorFormulario';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';
import { normalizarFormulario } from '@/dominio/formularios/modelo';
afterEach(cleanup);
const modelo = () => ({ ...criarModeloJogosEstudantes('rev-form'), revisao: 1 });
describe('Reproduções independentes CF-11; aceite esperado', () => {
  it('preserva edição feita durante salvamento em voo', async () => {
    let resolver;
    const salvar = vi.fn(() => new Promise(r => { resolver = r; }));
    render(<EditorFormulario formularioInicial={modelo()} uid="prof-1" onSalvar={salvar} />);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    fireEvent.change(screen.getByLabelText('Título do formulário'), { target: { value: 'Edição posterior importante' } });
    await act(async () => resolver({ ...salvar.mock.calls[0][0], revisao: 2 }));
    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Edição posterior importante');
  });
  it('adiciona seção com IDs únicos ao reabrir formulário anteriormente ampliado', () => {
    const inicial = modelo();
    inicial.secoes.push({ id: 'sec_n2', titulo: 'Seção já salva', perguntas: [{ id: 'perg_s2', tipo: 'texto_longo', enunciado: 'Pergunta já salva', obrigatoria: false }] });
    const salvar = vi.fn();
    render(<EditorFormulario formularioInicial={inicial} uid="prof-1" onSalvar={salvar} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar seção' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    expect(() => normalizarFormulario(salvar.mock.calls[0][0])).not.toThrow();
  });
  it('salva revisão atualizada quando página recebe retorno do servidor', async () => {
    const inicial = modelo();
    const salvar = vi.fn(async f => ({ ...f, revisao: f.revisao + 1 }));
    function Pagina() {
      const [f, setF] = useState(inicial);
      return <EditorFormulario formularioInicial={f} uid="prof-1" onSalvar={async editado => { const novo = await salvar(editado); setF(novo); return novo; }} />;
    }
    render(<Pagina />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' })));
    expect(screen.getByRole('button', { name: 'Salvar rascunho' })).not.toBeDisabled();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' })));
    expect(salvar.mock.calls[1][0].revisao).toBe(2);
  });
});
