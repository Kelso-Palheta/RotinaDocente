import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { instrumentarFirestoreAdmin } from '@/infraestrutura/consumo/firestoreAdmin';
import {
  derivarIdentidadeAtor,
  executarComContextoConsumo,
  gerarAtorOpacoAluno,
} from '@/infraestrutura/consumo/contextoServidor';
import { FirestoreFormulariosStore, destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';

function criarDbInstrumentado(nAlunos) {
  const docs = new Map();
  const alunos = Array.from({ length: nAlunos }, (_, i) => ({
    id: `al-${i + 1}`,
    nome: `Estudante ${i + 1}`,
  }));
  docs.set('professores/prof-1/turmas/data', {
    turmas: [{ id: 't-1', nome: '1º A', arquivada: false, alunos }],
  });

  const loginKey = 'e'.repeat(64);
  docs.set(`alunoLogin/${loginKey}/vinculos/prof-1`, {
    professorUid: 'prof-1',
    turmaId: 't-1',
    alunoId: 'al-1',
  });

  const eventos = [];
  const snap = (p) => ({
    exists: docs.has(p),
    id: p.split('/').pop(),
    data: () => structuredClone(docs.get(p)),
  });

  const rawDb = {
    doc: (p) => ({
      path: p,
      get: async () => snap(p),
      set: async (v) => {
        docs.set(p, structuredClone(v));
      },
    }),
    collection: (colPath) => ({
      limit: (n) => ({
        get: async () => ({
          docs: [...docs.entries()]
            .filter(([k]) => k.startsWith(`${colPath}/`) && !k.slice(colPath.length + 1).includes('/'))
            .slice(0, n)
            .map(([k, v]) => ({ id: k.split('/').pop(), data: () => structuredClone(v) })),
        }),
      }),
    }),
    runTransaction: async (fn) => {
      const staged = [];
      const tx = {
        get: async (ref) => snap(ref.path),
        set: (ref, v) => staged.push(['set', ref.path, v]),
        delete: (ref) => staged.push(['delete', ref.path]),
      };
      const res = await fn(tx);
      for (const [op, p, v] of staged) {
        if (op === 'set') docs.set(p, structuredClone(v));
        if (op === 'delete') docs.delete(p);
      }
      return res;
    },
  };

  const db = instrumentarFirestoreAdmin(rawDb, {
    modulo: 'atividades',
    registrar: (ev) => eventos.push(ev),
  });
  return { db, eventos, loginKey, alunos };
}

function somarEventos(eventos) {
  return eventos.reduce(
    (acc, e) => ({
      leituras: acc.leituras + (e.leituras || 0),
      gravacoes: acc.gravacoes + (e.gravacoes || 0),
      exclusoes: acc.exclusoes + (e.exclusoes || 0),
      modulo: e.modulo || acc.modulo,
      atorUid: e.atorUid || acc.atorUid,
      tipoAtor: e.tipoAtor || acc.tipoAtor,
    }),
    { leituras: 0, gravacoes: 0, exclusoes: 0, modulo: null, atorUid: null, tipoAtor: null }
  );
}

describe('CF-13 Medição de custos (1, 30 e 60 alunos) e instrumentação Atividades', () => {
  it('mantém custo O(1) por envio de aluno independente do tamanho da turma e registra métricas', async () => {
    const relatorio = [];

    for (const n of [1, 30, 60]) {
      const agora = 1_700_000_000_000;
      const { db, eventos, loginKey, alunos } = criarDbInstrumentado(n);
      const store = new FirestoreFormulariosStore({ db });
      const formSvc = new FormulariosService({ store, agora: () => agora });
      const apSvc = new AplicacoesService({ store, agora: () => agora });
      const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });

      const ctxProf = derivarIdentidadeAtor({ tipo: 'professor', uid: 'prof-1' });
      const ctxAluno = derivarIdentidadeAtor({ tipo: 'aluno', loginKey, professorUid: 'prof-1' });

      const form = await executarComContextoConsumo(ctxProf, () =>
        formSvc.criar({ tipo: 'professor', uid: 'prof-1' }, { modeloId: 'jogos_estudantes_v1' })
      );

      eventos.length = 0;
      const { aplicacao, versao } = await executarComContextoConsumo(ctxProf, () =>
        formSvc.publicar({ tipo: 'professor', uid: 'prof-1' }, form.id, {
          expectedRevision: 1,
          turmaId: 't-1',
          destinatarioIds: alunos.map((a) => a.id),
          prazoEmMs: agora + 86_400_000,
          requestId: `pub-${n}`,
        })
      );
      const pubCusto = somarEventos(eventos);

      const respostas = {
        b_formas: ['esporte'],
        b_engajamento: 4,
        b_empenho: 4,
        b_combinados: 4,
        b_organizacao: 4,
        b_equipe: 4,
        b_respeito: 4,
        b_esportivo: 4,
        b_turma: 4,
        b_auto_reflexao: 'Reflexão completa.',
      };

      eventos.length = 0;
      await executarComContextoConsumo(ctxAluno, () =>
        alunoSvc.enviarResposta({ tipo: 'aluno', loginKey }, aplicacao.id, {
          versaoId: versao.versaoId,
          respostas,
          requestId: `env-${n}`,
        })
      );
      const envioCusto = somarEventos(eventos);

      eventos.length = 0;
      await executarComContextoConsumo(ctxAluno, () =>
        alunoSvc.enviarResposta({ tipo: 'aluno', loginKey }, aplicacao.id, {
          versaoId: versao.versaoId,
          respostas,
          requestId: `env-${n}`,
        })
      );
      const replayCusto = somarEventos(eventos);

      eventos.length = 0;
      await executarComContextoConsumo(ctxProf, () =>
        apSvc.obterAcompanhamento({ tipo: 'professor', uid: 'prof-1' }, aplicacao.id)
      );
      const acompCusto = somarEventos(eventos);

      expect(envioCusto.modulo).toBe('atividades');
      expect(envioCusto.atorUid).toBe(gerarAtorOpacoAluno(loginKey));
      expect(envioCusto.atorUid).not.toBe(loginKey);
      expect(envioCusto.gravacoes).toBe(2); // respostas/{destId} + destinatarios/{destId} (sem contador compartilhado!)
      expect(replayCusto.gravacoes).toBe(0);

      relatorio.push({
        turmaAlunos: n,
        publicacao: pubCusto,
        envioAluno: envioCusto,
        replayAluno: replayCusto,
        acompanhamentoDocente: acompCusto,
      });
    }

    // Custo de envio do aluno com 60 colegas é igual ao de 1 colega!
    expect(relatorio[2].envioAluno.gravacoes).toBe(relatorio[0].envioAluno.gravacoes);
    expect(relatorio[2].envioAluno.leituras).toBe(relatorio[0].envioAluno.leituras);

    const outPath = path.resolve(
      process.cwd(),
      '../docs/evidencias/2026-12-03-central-avaliacoes-fase1/custos-medicao.json'
    );
    fs.writeFileSync(outPath, JSON.stringify(relatorio, null, 2));
  });
});
