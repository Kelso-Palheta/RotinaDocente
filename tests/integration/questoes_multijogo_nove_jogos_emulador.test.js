import { describe, expect, it, vi } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
import { normalizarQuestao } from '@/dominio/aula-gamificada/questoes';

function criarStoreMemoria() {
  const docs = new Map();
  const snap = (p) => (docs.has(p) ? structuredClone(docs.get(p)) : null);
  const semUndefined = (v) => {
    if (v === undefined) throw new Error('Cannot use "undefined" as a Firestore value');
    if (Array.isArray(v)) v.forEach(semUndefined);
    else if (v && typeof v === 'object') Object.values(v).forEach(semUndefined);
  };
  return {
    docs,
    get: async (p) => snap(p),
    set: async (p, v) => {
      semUndefined(v);
      docs.set(p, structuredClone(v));
    },
    list: async (col) =>
      [...docs.entries()]
        .filter(([k]) => k.startsWith(`${col}/`) && !k.slice(col.length + 1).includes('/'))
        .map(([, v]) => structuredClone(v)),
    transaction: async (fn) => {
      const staged = [];
      const tx = {
        get: async (p) => snap(p),
        set: (p, v) => {
          semUndefined(v);
          staged.push(['set', p, v]);
        },
        delete: (p) => staged.push(['delete', p]),
      };
      const res = await fn(tx);
      for (const [op, p, v] of staged) {
        if (op === 'set') docs.set(p, structuredClone(v));
        if (op === 'delete') docs.delete(p);
      }
      return res;
    },
  };
}

describe('Lote B R1 — Fluxo completo nos 9 jogos, zero undefined e tamanho de documento', () => {
  it('salva questão com 4 alternativas, adapta em 1 chamada agrupada, aprova e cria salas nos 9 jogos', async () => {
    const store = criarStoreMemoria();
    await store.set('professores/prof-1/turmas/data', {
      turmas: [
        {
          id: 't1',
          nome: '1º A',
          arquivada: false,
          alunos: [
            { id: 'al1', nome: 'Ana' },
            { id: 'al2', nome: 'Bruno' },
          ],
        },
      ],
    });

    let seq = 0;
    const gerarId = () => `id_${++seq}`;
    let cod = 0;
    const gerarCodigo = () => `SALA${++cod}`;

    const iaVariantes = {
      gerarVariantesAgrupadas: vi.fn(async () => ({
        pares: {
          enunciado: 'Associe os processos celulares às organelas.',
          pares: [
            { esquerda: 'Respiração celular', direita: 'Mitocôndria' },
            { esquerda: 'Síntese proteica', direita: 'Ribossomo' },
            { esquerda: 'Digestão intracelular', direita: 'Lisossomo' },
          ],
          explicacao: 'Cada organela cumpre função específica.',
        },
        ordenacao: {
          enunciado: 'Ordene os níveis de organização biológica do menor para o maior.',
          criterioOrdenacao: 'Complexidade estrutural crescente',
          itens: [
            { texto: 'Célula', ordem: 1 },
            { texto: 'Tecido', ordem: 2 },
            { texto: 'Órgão', ordem: 3 },
            { texto: 'Sistema', ordem: 4 },
          ],
          explicacao: 'A organização biológica progride de células até sistemas.',
        },
      })),
    };

    const svc = new AulaGamificadaService({
      store,
      iaVariantes,
      agora: () => 10_000,
      gerarId,
      gerarCodigo,
    });

    const { questao } = await svc.salvarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      {
        requestId: 'save-9jogos',
        questao: {
          tipo: 'multipla_escolha',
          dificuldade: 'medio',
          disciplina: 'Biologia',
          anoEscolar: '1º ano EM',
          conteudo: 'Citologia',
          enunciado: 'Qual organela realiza a respiração celular?',
          alternativas: [
            { id: 'A', texto: 'Mitocôndria' },
            { id: 'B', texto: 'Ribossomo' },
            { id: 'C', texto: 'Lisossomo' },
            { id: 'D', texto: 'Complexo golgiense' },
          ],
          respostaCorreta: 'A',
          explicacao: 'A mitocôndria produz ATP na respiração celular.',
        },
      },
      { configIA: { provider: 'gemini', apiKey: 'chave-sintetica' } }
    );

    expect(iaVariantes.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);
    expect(Buffer.byteLength(JSON.stringify(questao), 'utf8')).toBeLessThan(15_000);

    const rev1 = await svc.revisarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      questao.id,
      { expectedRevision: questao.revision, requestId: 'rev-1' }
    );

    const aprovada = await svc.aprovarVariantes(
      { tipo: 'professor', uid: 'prof-1' },
      questao.id,
      {
        formatos: ['pares', 'ordenacao'],
        versoesVariantes: {
          pares: rev1.questao.variantes.pares.versaoVariante,
          ordenacao: rev1.questao.variantes.ordenacao.versaoVariante,
        },
        expectedRevision: rev1.questao.revision,
        requestId: 'aprov-1',
      }
    );
    expect(aprovada.questao.formatosProntos).toEqual(
      expect.arrayContaining(['multipla_escolha', 'pares', 'ordenacao'])
    );

    const modalidades = [
      'quiz',
      'memoria',
      'associacao',
      'ordenacao',
      'equipes',
      'herois',
      'tabuleiro',
      'natacao',
      'acerte_perde',
    ];

    for (const modalidade of modalidades) {
      const { sala } = await svc.criarSala(
        { tipo: 'professor', uid: 'prof-1' },
        {
          titulo: `Sala ${modalidade}`,
          modalidade,
          turmaIds: ['t1'],
          questaoIds: [questao.id],
          tempoSegundos: 60,
          requestId: `sala_${modalidade}`,
        }
      );
      expect(sala.modalidade).toBe(modalidade);
      const docConteudo = await store.get(`aulaGamificadaSalas/${sala.codigo}/conteudos/0`);
      const qSala = docConteudo.questaoPublica;
      if (['quiz', 'equipes', 'herois', 'tabuleiro', 'natacao', 'acerte_perde'].includes(modalidade)) {
        expect(qSala.tipo).toBe('multipla_escolha');
        expect(qSala.alternativas).toHaveLength(4);
      } else if (['memoria', 'associacao'].includes(modalidade)) {
        expect(qSala.tipo).toBe('pares');
      } else {
        expect(qSala.tipo).toBe('ordenacao');
      }
    }
  });
});
