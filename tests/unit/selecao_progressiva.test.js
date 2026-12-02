// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  MAX_QUESTOES_SESSAO,
  calcularCotasProgressivas,
  contarPorNivel,
  formatarComposicao,
  selecionarQuestoesProgressivas,
} from '@/dominio/revisao-autonoma/selecaoProgressiva';
import { planejarFasesPorQuantidade } from '@/dominio/revisao-autonoma/plataformaV2';

function bancoExemplo({ facil = 0, medio = 0, dificil = 0 } = {}) {
  const lista = [];
  for (let i = 1; i <= facil; i++) lista.push({ id: `f_${i}`, dificuldade: 'facil' });
  for (let i = 1; i <= medio; i++) lista.push({ id: `m_${i}`, dificuldade: 'medio' });
  for (let i = 1; i <= dificil; i++) lista.push({ id: `d_${i}`, dificuldade: 'dificil' });
  return lista;
}

describe('Seleção progressiva pura (Lote A)', () => {
  it('aloca 3 fáceis, 2 médias e 1 difícil quando quantidade = 6 e banco suficiente', () => {
    const cotas = calcularCotasProgressivas({ facil: 10, medio: 10, dificil: 10 }, 6);
    expect(cotas).toEqual({ facil: 3, medio: 2, dificil: 1, total: 6 });
    expect(formatarComposicao(cotas)).toBe('6 questões: 3 fáceis, 2 médias e 1 difícil');
  });

  it('redistribui cotas quando faltam níveis e não inventa ou repete questões', () => {
    expect(calcularCotasProgressivas({ facil: 4, medio: 4, dificil: 0 }, 6)).toEqual({
      facil: 4,
      medio: 2,
      dificil: 0,
      total: 6,
    });
    expect(calcularCotasProgressivas({ facil: 3, medio: 3, dificil: 0 }, 6)).toEqual({
      facil: 3,
      medio: 3,
      dificil: 0,
      total: 6,
    });
    expect(calcularCotasProgressivas({ facil: 0, medio: 2, dificil: 4 }, 6)).toEqual({
      facil: 0,
      medio: 2,
      dificil: 4,
      total: 6,
    });
    expect(formatarComposicao({ facil: 3, medio: 3, dificil: 0 })).toBe('6 questões: 3 fáceis e 3 médias');
  });

  it('usarTodas: preserva composição real sem impor 50/33/17 e não corta em 10 ou 24', () => {
    const banco = bancoExemplo({ facil: 8, medio: 6, dificil: 4 });
    const copiaOriginal = structuredClone(banco);
    const { questoes, composicao } = selecionarQuestoesProgressivas(banco, { usarTodas: true, seed: 's1' });
    expect(banco).toEqual(copiaOriginal);
    expect(composicao).toEqual({ facil: 8, medio: 6, dificil: 4, total: 18 });
    expect(questoes).toHaveLength(18);
    expect(new Set(questoes.map((q) => q.id)).size).toBe(18);
    expect(questoes.slice(0, 8).every((q) => q.dificuldade === 'facil')).toBe(true);
    expect(questoes.slice(8, 14).every((q) => q.dificuldade === 'medio')).toBe(true);
    expect(questoes.slice(14, 18).every((q) => q.dificuldade === 'dificil')).toBe(true);

    // Suporta 54 questões (como no acervo atual) sem cortar em 10 ou 24
    const banco54 = bancoExemplo({ facil: 20, medio: 20, dificil: 14 });
    const res54 = selecionarQuestoesProgressivas(banco54, { usarTodas: true, seed: 's54' });
    expect(res54.questoes).toHaveLength(54);
    expect(res54.composicao).toEqual({ facil: 20, medio: 20, dificil: 14, total: 54 });
    expect(contarPorNivel(res54.questoes)).toEqual({ facil: 20, medio: 20, dificil: 14, total: 54 });
  });

  it('ordena fácil -> médio -> difícil sorteando internamente sem reposição e com determinismo por seed', () => {
    const banco = bancoExemplo({ facil: 6, medio: 5, dificil: 4 });
    const chamada = [];
    const r1 = selecionarQuestoesProgressivas(banco, {
      quantidade: 10,
      seed: 'fixa_1',
      embaralharFn: (lista, nivel) => {
        chamada.push(nivel);
        return [...lista].reverse();
      },
    });
    expect(chamada).toEqual(['facil', 'medio', 'dificil']);
    expect(r1.questoes.map((q) => q.dificuldade)).toEqual([
      ...Array(r1.composicao.facil).fill('facil'),
      ...Array(r1.composicao.medio).fill('medio'),
      ...Array(r1.composicao.dificil).fill('dificil'),
    ]);
    // Mesma seed produz sequência idêntica; seed distinta pode variar internamente mantendo ordem global dos níveis
    const a1 = selecionarQuestoesProgressivas(banco, { quantidade: 10, seed: 'seed_A' });
    const a2 = selecionarQuestoesProgressivas(banco, { quantidade: 10, seed: 'seed_A' });
    expect(a1.questoes.map((q) => q.id)).toEqual(a2.questoes.map((q) => q.id));
  });

  it('rejeita pedido acima do disponível ou do limite real sem truncar silenciosamente', () => {
    expect(() => calcularCotasProgressivas({ facil: 2, medio: 2, dificil: 1 }, 6)).toThrow(/somente 5/i);
    expect(() => calcularCotasProgressivas({ facil: 30, medio: 20, dificil: 15 }, 65)).toThrow(
      new RegExp(String(MAX_QUESTOES_SESSAO)),
    );
    expect(() => calcularCotasProgressivas({ facil: 30, medio: 20, dificil: 15 }, null, { usarTodas: true })).toThrow(
      new RegExp(String(MAX_QUESTOES_SESSAO)),
    );
  });

  it('planejarFasesPorQuantidade cria fases para >24 questões com última fase parcial exata', () => {
    expect(planejarFasesPorQuantidade(1)).toEqual([1]);
    expect(planejarFasesPorQuantidade(6, { estrelasPorFase: 3 })).toEqual([4, 2]);
    expect(planejarFasesPorQuantidade(25, { estrelasPorFase: 3 })).toEqual([4, 4, 4, 4, 4, 4, 1]);
    expect(planejarFasesPorQuantidade(26, { estrelasPorFase: 3 })).toEqual([4, 4, 4, 4, 4, 4, 2]);
    expect(planejarFasesPorQuantidade(54, { estrelasPorFase: 3 })).toEqual([
      4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 2,
    ]);
  });
});
