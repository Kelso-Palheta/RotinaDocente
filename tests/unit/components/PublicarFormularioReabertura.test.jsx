import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PublicarFormulario } from '@/components/formularios/PublicarFormulario';
afterEach(cleanup);
it('reabertura aparece como aplicação ativa para evitar duplicação acidental', () => {
  render(<PublicarFormulario formId="f" revisao={1} turmas={[{
    id: 't',
    nome: '101',
    alunos: [{
      id: 'a',
      nome: 'Ana'
    }]
  }]} aplicacoesExistentes={[{
    id: 'ap',
    turmaId: 't',
    turmaNome: '101',
    estado: 'encerrada',
    estadoEfetivo: 'encerrada',
    reaberturaAtiva: true
  }]} onPublicar={vi.fn()} />);
  expect(screen.getByRole('option', {
    name: /reaberta para pendentes/i
  })).toBeInTheDocument();
  expect(screen.getByLabelText(/Publicar mesmo assim/)).toBeInTheDocument();
});
