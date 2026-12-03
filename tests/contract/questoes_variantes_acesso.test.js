import { describe, it, expect, vi } from 'vitest';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';

describe('Lote B Contrato/Acesso — Isolamento de conta, variantes não aprovadas e zero escrita em notas/Diário', () => {
  it('bloqueia acesso de outro docente, bloqueia variante não aprovada e não vaza gabarito no catálogo', async () => {
    const docs = new Map();
    const escritasProibidas = [];
    const snap = (p) => (docs.has(p) ? structuredClone(docs.get(p)) : null);
    const store = {
      get: async (p) => snap(p),
      set: async (p, v) => {
        if (/notasAluno|professores\/.*\/turmas/.test(p)) escritasProibidas.push(p);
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
          set: (p, v) => staged.push(['set', p, v]),
        };
        const res = await fn(tx);
        for (const [, p, v] of staged) {
          if (/notasAluno|professores\/.*\/turmas/.test(p)) escritasProibidas.push(p);
          docs.set(p, structuredClone(v));
        }
        return res;
      },
    };

    const aulaSvc = new AulaGamificadaService({ store, agora: () => 1000, gerarId: () => 'q-iso' });
    const { questao } = await aulaSvc.salvarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      {
        requestId: 'r-1',
        questao: {
          tipo: 'multipla_escolha',
          dificuldade: 'facil',
          disciplina: 'História',
          anoEscolar: '1º ano EM',
          conteudo: 'Brasil Colônia',
          enunciado: 'Qual foi o primeiro produto econômico explorado no Brasil Colônia?',
          alternativas: [
            { id: 'A', texto: 'Pau-brasil' },
            { id: 'B', texto: 'Café' },
            { id: 'C', texto: 'Borracha' },
            { id: 'D', texto: 'Soja' },
          ],
          respostaCorreta: 'A',
          explicacao: 'O pau-brasil foi explorado no início do século XVI.',
        },
      }
    );

    const adaptSvc = new AdaptacaoVariantesService({ store, ia: null, agora: () => 2000 });
    await expect(
      adaptSvc.aprovarVariantes(
        { tipo: 'professor', uid: 'prof-invasor' },
        questao.id,
        { formatos: ['pares'], expectedRevision: 1, requestId: 'inv-1' }
      )
    ).rejects.toMatchObject({ status: 404 });

    // Libera revisão autônoma apenas para a origem (multipla_escolha), sem variante pares aprovada
    await store.set('professores/prof-1/turmas/data', {
      turmas: [{ id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] }],
    });
    const loginKey = 'b'.repeat(64);
    await store.set(`alunoLogin/${loginKey}/vinculos/prof-1`, {
      professorUid: 'prof-1',
      turmaId: 't-1',
      alunoId: 'al-1',
    });
    escritasProibidas.length = 0;

    await aulaSvc.revisarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      questao.id,
      { expectedRevision: 1, requestId: 'rev-1' }
    );
    const revSvc = new RevisaoAutonomaService({ store, agora: () => 3000, gerarId: () => 's-1' });
    await revSvc.publicar(
      { tipo: 'professor', uid: 'prof-1' },
      { questaoId: questao.id, turmaIds: ['t-1'], expectedRevision: 2 }
    );

    const cat = await revSvc.catalogo({ tipo: 'aluno', loginKey });
    expect(JSON.stringify(cat)).not.toContain('Pau-brasil'); // sem gabarito no catálogo!
    expect(cat.jogos.every((j) => !j.modalidades.includes('memoria'))).toBe(true);
    expect(escritasProibidas).toHaveLength(0);
  });
});
