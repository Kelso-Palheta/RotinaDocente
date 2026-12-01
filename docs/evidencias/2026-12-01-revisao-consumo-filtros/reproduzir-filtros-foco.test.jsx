import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RevisaoAutonoma } from '@/components/revisao-autonoma/RevisaoAutonoma';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('preserva série e busca ao retomar foco com catálogo inalterado', async () => {
  const conteudos = ['1º ano EF', '1º ano EM'].map(anoEscolar => ({
    professorId: 'prof1', turma: 'Minha turma', disciplina: 'Matemática',
    conteudo: anoEscolar === '1º ano EM' ? 'Frações' : 'Divisões', anoEscolar, dificuldade: 'facil', quantidade: 4,
  }));
  const fetcher = vi.fn(async url => new Response(JSON.stringify(
    url.endsWith('/catalogo') ? { conteudos } : { sessoes: [] },
  ), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  render(<RevisaoAutonoma />);
  await screen.findByText('Prepare sua aventura');
  fireEvent.change(screen.getByLabelText('Série / Ano escolar'), { target: { value: '1º ano EM' } });
  fireEvent.change(screen.getByLabelText('Buscar conteúdo'), { target: { value: 'fracoes' } });
  fireEvent.change(screen.getByLabelText('Disciplina'), { target: { value: 'Matemática' } });
  expect(screen.getByLabelText('Série / Ano escolar').value).toBe('1º ano EM');
  expect([...screen.getByLabelText('Conteúdo').options].map(o => o.text)).not.toContain('Divisões');
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(4));
  expect(screen.getByLabelText('Série / Ano escolar').value).toBe('1º ano EM');
  expect(screen.getByLabelText('Buscar conteúdo').value).toBe('fracoes');
  expect([...screen.getByLabelText('Conteúdo').options].map(o => o.text)).not.toContain('Divisões');
});
