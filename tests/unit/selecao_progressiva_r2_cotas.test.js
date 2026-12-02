// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  MAX_QUESTOES_SESSAO,
  calcularCotasProgressivas,
  contarPorNivel,
  selecionarQuestoesProgressivas,
} from '@/dominio/revisao-autonoma/selecaoProgressiva';

function banco(facil = 0, medio = 0, dificil = 0) {
  const lista = [];
  for (let i = 1; i <= facil; i++) lista.push({ id: `f_${i}`, dificuldade: 'facil' });
  for (let i = 1; i <= medio; i++) lista.push({ id: `m_${i}`, dificuldade: 'medio' });
  for (let i = 1; i <= dificil; i++) lista.push({ id: `d_${i}`, dificuldade: 'dificil' });
  return lista;
}

describe('Seleção progressiva R2 — método proporcional determinístico dos maiores restos', () => {
  it.each([
    [1, { facil: 1, medio: 0, dificil: 0, total: 1 }],
    [2, { facil: 1, medio: 1, dificil: 0, total: 2 }],
    [3, { facil: 2, medio: 1, dificil: 0, total: 3 }],
    [4, { facil: 2, medio: 1, dificil: 1, total: 4 }],
    [5, { facil: 2, medio: 2, dificil: 1, total: 5 }],
    [6, { facil: 3, medio: 2, dificil: 1, total: 6 }],
    [7, { facil: 4, medio: 2, dificil: 1, total: 7 }],
    [8, { facil: 4, medio: 3, dificil: 1, total: 8 }],
    [9, { facil: 5, medio: 3, dificil: 1, total: 9 }],
    [10, { facil: 5, medio: 3, dificil: 2, total: 10 }],
    [11, { facil: 5, medio: 4, dificil: 2, total: 11 }],
    [12, { facil: 6, medio: 4, dificil: 2, total: 12 }],
  ])('em banco abundante (100/100/100), quantidade=%i devolve cotas exatas sem enviesar fáceis', (n, esperado) => {
    const cotas = calcularCotasProgressivas({ facil: 100, medio: 100, dificil: 100 }, n);
    expect(cotas).toEqual(esperado);
    expect(cotas.facil + cotas.medio + cotas.dificil).toBe(n);
  });

  it('redistribui proporcionalmente apenas quando há saturação de capacidade em banco assimétrico', () => {
    expect(calcularCotasProgressivas({ facil: 2, medio: 10, dificil: 10 }, 10)).toEqual({
      facil: 2,
      medio: 5,
      dificil: 3,
      total: 10,
    });
    expect(calcularCotasProgressivas({ facil: 1, medio: 1, dificil: 10 }, 6)).toEqual({
      facil: 1,
      medio: 1,
      dificil: 4,
      total: 6,
    });
    expect(calcularCotasProgressivas({ facil: 10, medio: 1, dificil: 10 }, 9)).toEqual({
      facil: 6,
      medio: 1,
      dificil: 2,
      total: 9,
    });
  });

  it('lida com níveis ausentes mantendo soma exata e proporção entre os níveis presentes', () => {
    expect(calcularCotasProgressivas({ facil: 0, medio: 10, dificil: 10 }, 5)).toEqual({
      facil: 0,
      medio: 3,
      dificil: 2,
      total: 5,
    });
    expect(calcularCotasProgressivas({ facil: 10, medio: 0, dificil: 10 }, 5)).toEqual({
      facil: 4,
      medio: 0,
      dificil: 1,
      total: 5,
    });
    expect(calcularCotasProgressivas({ facil: 0, medio: 0, dificil: 8 }, 5)).toEqual({
      facil: 0,
      medio: 0,
      dificil: 5,
      total: 5,
    });
  });

  it('sorteia sem reposição, ordena facil -> medio -> dificil e usarTodas preserva composição real', () => {
    const orig = banco(20, 15, 25);
    const snapshot = structuredClone(orig);

    const sel5 = selecionarQuestoesProgressivas(orig, { quantidade: 5, seed: 'seed_5' });
    expect(orig).toEqual(snapshot);
    expect(sel5.composicao).toEqual({ facil: 2, medio: 2, dificil: 1, total: 5 });
    expect(sel5.questoes.map((q) => q.dificuldade)).toEqual(['facil', 'facil', 'medio', 'medio', 'dificil']);
    expect(new Set(sel5.questoes.map((q) => q.id)).size).toBe(5);

    const selTodas = selecionarQuestoesProgressivas(orig, { usarTodas: true, seed: 'seed_60' });
    expect(selTodas.composicao).toEqual({ facil: 20, medio: 15, dificil: 25, total: MAX_QUESTOES_SESSAO });
    expect(contarPorNivel(selTodas.questoes)).toEqual({ facil: 20, medio: 15, dificil: 25, total: 60 });
    expect(new Set(selTodas.questoes.map((q) => q.id)).size).toBe(60);
    expect(selTodas.questoes.map((q) => q.dificuldade)).toEqual([
      ...Array(20).fill('facil'),
      ...Array(15).fill('medio'),
      ...Array(25).fill('dificil'),
    ]);
  });
});
