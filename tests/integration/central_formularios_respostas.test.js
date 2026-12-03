import { describe, it, expect } from 'vitest';
import { FirestoreFormulariosStore, destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';

function criarDbMemoria({ turmasDocente = {}, vinculos = {} } = {}) {
  const docs = new Map();
  let escritas = 0;

  for (const [uid, turmas] of Object.entries(turmasDocente)) {
    docs.set(`professores/${uid}/turmas/data`, { turmas });
  }
  for (const [k, v] of Object.entries(vinculos)) {
    docs.set(k, v);
  }

  const snap = (path) => ({
    exists: docs.has(path),
    id: path.split('/').pop(),
    data: () => structuredClone(docs.get(path)),
  });

  return {
    doc: (path) => ({
      path,
      get: async () => snap(path),
      set: async (val) => {
        escritas += 1;
        docs.set(path, structuredClone(val));
      },
    }),
    runTransaction: async (fn) => {
      const staged = [];
      let leuAposEscrita = false;
      const tx = {
        get: async (ref) => {
          if (staged.length > 0) leuAposEscrita = true;
          return snap(ref.path);
        },
        set: (ref, val) => staged.push(['set', ref.path, val]),
        delete: (ref) => staged.push(['delete', ref.path]),
      };
      const res = await fn(tx);
      if (leuAposEscrita) throw new Error('Leitura após escrita');
      for (const [op, path, val] of staged) {
        escritas += 1;
        if (op === 'set') docs.set(path, structuredClone(val));
        if (op === 'delete') docs.delete(path);
      }
      return res;
    },
    _docs: docs,
    _getEscritas: () => escritas,
    _resetEscritas: () => {
      escritas = 0;
    },
  };
}

function respostasValidasEstudantes(extra = {}) {
  return {
    b_formas: ['esporte', 'organizacao'],
    b_engajamento: 4,
    b_empenho: 5,
    b_combinados: 4,
    b_organizacao: 4,
    b_equipe: 5,
    b_respeito: 5,
    b_esportivo: 5,
    b_turma: 4,
    b_auto_percepcao: 8.5,
    b_auto_reflexao: 'Colaborei com a equipe e respeitei os combinados.',
    ...extra,
  };
}

describe('CF-06 e CF-07: Rascunho privado, envio atômico, replay idempotente e prazo', () => {
  it('salva rascunho parcial com revisão, rejeita conflito e envia atomicamente removendo rascunho', async () => {
    let agora = 1_700_000_000_000;
    const loginKey = 'b'.repeat(64);
    const db = criarDbMemoria({
      turmasDocente: {
        'prof-1': [
          { id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] },
        ],
      },
      vinculos: {
        [`alunoLogin/${loginKey}/vinculos/prof-1`]: {
          professorUid: 'prof-1',
          turmaId: 't-1',
          alunoId: 'al-1',
        },
      },
    });

    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });

    const form = await formSvc.criar({ tipo: 'professor', uid: 'prof-1' }, { modeloId: 'jogos_estudantes_v1' });
    const { aplicacao, versao } = await formSvc.publicar({ tipo: 'professor', uid: 'prof-1' }, form.id, {
      expectedRevision: 1,
      turmaId: 't-1',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 10_000,
      requestId: 'pub-1',
    });

    // Rascunho parcial válido (sem obrigatórias completas)
    const rasc1 = await alunoSvc.salvarRascunho({ tipo: 'aluno', loginKey }, aplicacao.id, {
      versaoId: versao.versaoId,
      expectedRevision: 0,
      respostas: { b_auto_percepcao: 0 },
    });
    expect(rasc1.revisao).toBe(1);
    expect(rasc1.respostas.b_auto_percepcao).toBe(0);

    // Conflito de revisão no rascunho -> 409
    await expect(
      alunoSvc.salvarRascunho({ tipo: 'aluno', loginKey }, aplicacao.id, {
        versaoId: versao.versaoId,
        expectedRevision: 0,
        respostas: { b_auto_percepcao: 9 },
      })
    ).rejects.toMatchObject({ status: 409 });

    // Envio final atômico
    const respostas = respostasValidasEstudantes();
    const env1 = await alunoSvc.enviarResposta({ tipo: 'aluno', loginKey }, aplicacao.id, {
      versaoId: versao.versaoId,
      respostas,
      requestId: 'env-1',
    });
    expect(env1.replay).toBe(false);
    expect(env1.recibo.reciboId).toMatch(/^rec_/);

    const destId = destIdCanonico('prof-1', 't-1', 'al-1');
    expect(db._docs.has(`aplicacoesFormularios/${aplicacao.id}/rascunhos/${destId}`)).toBe(false);
    expect(db._docs.get(`aplicacoesFormularios/${aplicacao.id}/respostas/${destId}`).respostas.b_auto_percepcao).toBe(8.5);

    // Replay idempotente mesmo após o prazo encerrar -> 0 escritas!
    agora += 20_000;
    db._resetEscritas();
    const replay = await alunoSvc.enviarResposta({ tipo: 'aluno', loginKey }, aplicacao.id, {
      versaoId: versao.versaoId,
      respostas,
      requestId: 'env-1',
    });
    expect(replay.replay).toBe(true);
    expect(replay.recibo.reciboId).toBe(env1.recibo.reciboId);
    expect(db._getEscritas()).toBe(0);

    // Tentar alterar resposta enviada -> 409
    await expect(
      alunoSvc.enviarResposta({ tipo: 'aluno', loginKey }, aplicacao.id, {
        versaoId: versao.versaoId,
        respostas: respostasValidasEstudantes({ b_auto_percepcao: 10 }),
        requestId: 'env-2',
      })
    ).rejects.toMatchObject({ status: 409 });
  });

  it('bloqueia novo envio quando o prazo encerrou', async () => {
    let agora = 1_700_000_000_000;
    const loginKey = 'c'.repeat(64);
    const db = criarDbMemoria({
      turmasDocente: {
        'prof-1': [
          { id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] },
        ],
      },
      vinculos: {
        [`alunoLogin/${loginKey}/vinculos/prof-1`]: {
          professorUid: 'prof-1',
          turmaId: 't-1',
          alunoId: 'al-1',
        },
      },
    });
    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });
    const form = await formSvc.criar({ tipo: 'professor', uid: 'prof-1' }, { modeloId: 'jogos_estudantes_v1' });
    const { aplicacao, versao } = await formSvc.publicar({ tipo: 'professor', uid: 'prof-1' }, form.id, {
      expectedRevision: 1,
      turmaId: 't-1',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 1000,
      requestId: 'pub-exp',
    });

    agora += 5000;
    await expect(
      alunoSvc.enviarResposta({ tipo: 'aluno', loginKey }, aplicacao.id, {
        versaoId: versao.versaoId,
        respostas: respostasValidasEstudantes(),
        requestId: 'env-exp',
      })
    ).rejects.toMatchObject({ status: 409 });
  });
});
