import { describe, it, expect } from 'vitest';
import { criarHandlerAplicacoes } from '@/infraestrutura/formularios/http';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
import { FirestoreFormulariosStore } from '@/infraestrutura/formularios/FirestoreStore';

function criarDbCompleto({ turmasDocente = {}, vinculos = {} } = {}) {
  const docs = new Map();
  for (const [uid, turmas] of Object.entries(turmasDocente)) {
    docs.set(`professores/${uid}/turmas/data`, { turmas });
  }
  for (const [path, val] of Object.entries(vinculos)) {
    docs.set(path, val);
  }

  const snap = (path) => ({
    exists: docs.has(path),
    id: path.split('/').pop(),
    data: () => structuredClone(docs.get(path)),
  });

  const listarPorPrefixo = (prefixo) => {
    const out = [];
    for (const [path, val] of docs.entries()) {
      if (path.startsWith(prefixo) && !path.slice(prefixo.length).includes('/')) {
        out.push({ id: path.split('/').pop(), data: () => structuredClone(val) });
      }
    }
    return out;
  };

  const queryCollectionGroupDest = (filtros) => {
    const out = [];
    for (const [path, val] of docs.entries()) {
      if (/^aplicacoesFormularios\/[^/]+\/destinatarios\/[^/]+$/.test(path)) {
        if (filtros.every(([k, v]) => val[k] === v)) {
          out.push({ id: path.split('/').pop(), data: () => structuredClone(val) });
        }
      }
    }
    return out;
  };

  const makeQuery = (collName, isGroup = false, filtros = []) => ({
    where(campo, _op, valor) {
      return makeQuery(collName, isGroup, [...filtros, [campo, valor]]);
    },
    orderBy() {
      return this;
    },
    startAfter() {
      return this;
    },
    limit() {
      return this;
    },
    async get() {
      if (isGroup && collName === 'destinatarios') {
        return { docs: queryCollectionGroupDest(filtros) };
      }
      return { docs: listarPorPrefixo(`${collName}/`).filter(d => filtros.every(([k, v]) => d.data()[k] === v)) };
    },
  });

  const db = {
    doc: (path) => ({
      path,
      get: async () => snap(path),
      set: async (val) => docs.set(path, structuredClone(val)),
    }),
    collection: (name) => makeQuery(name, false),
    collectionGroup: (name) => makeQuery(name, true),
    runTransaction: async (fn) => {
      const staged = [];
      const tx = {
        get: async (ref) => ref.path ? snap(ref.path) : ref.get(),
        set: (ref, val) => staged.push(['set', ref.path, val]),
        update: (ref, val) => staged.push(['update', ref.path, val]),
        delete: (ref) => staged.push(['delete', ref.path]),
      };
      const res = await fn(tx);
      for (const [op, path, val] of staged) {
        if (op === 'set') docs.set(path, structuredClone(val));
        if (op === 'update') docs.set(path, { ...(docs.get(path) || {}), ...structuredClone(val) });
        if (op === 'delete') docs.delete(path);
      }
      return res;
    },
    _docs: docs,
  };
  return db;
}

function reqDelete(url, body) {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  return {
    method: 'DELETE',
    url: `https://app.rotinadocente.test${url}`,
    headers: new Headers({
      origin: 'https://app.rotinadocente.test',
      'content-type': 'application/json',
    }),
    body: new ReadableStream({
      start(c) {
        c.enqueue(bytes);
        c.close();
      },
    }),
  };
}

describe('Exclusão segura de aplicação sem respostas', () => {
  it('exclui aplicação sem respostas, remove cards do Portal do Aluno, libera lock da turma e bloqueia quando há envio', async () => {
    const loginKey = 'a'.repeat(64);
    const agora = 1_700_000_000_000;
    const db = criarDbCompleto({
      turmasDocente: {
        'prof-1': [
          { id: 't101', nome: '101', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] },
        ],
      },
      vinculos: {
        [`alunoLogin/${loginKey}/vinculos/prof-1`]: {
          professorUid: 'prof-1',
          turmaId: 't101',
          alunoId: 'al-1',
        },
      },
    });
    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const apSvc = new AplicacoesService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });
    const prof = { tipo: 'professor', uid: 'prof-1' };

    const form = await formSvc.criar(prof, { modeloId: 'jogos_estudantes_v1' });
    const { aplicacao: ap1 } = await formSvc.publicar(prof, form.id, {
      expectedRevision: 1,
      turmaId: 't101',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 86_400_000,
      requestId: 'pub-exc-1',
      bloquearDuplicataAberta: true,
    });

    // Antes de excluir: aluno enxerga 1 card
    const antes = await alunoSvc.listarCards({ tipo: 'aluno', loginKey });
    expect(antes.formularios).toHaveLength(1);

    // Outro professor não pode excluir -> 403
    const hIntruso = criarHandlerAplicacoes({
      autenticar: async () => ({ tipo: 'professor', uid: 'intruso' }),
      service: apSvc,
    });
    const res403 = await hIntruso.excluir(
      reqDelete(`/api/formularios/aplicacoes/${ap1.id}`, { expectedRevision: 1 }),
      ap1.id
    );
    expect(res403.status).toBe(403);

    // Professor dono exclui aplicação sem respostas -> 200
    const hProf = criarHandlerAplicacoes({
      autenticar: async () => prof,
      service: apSvc,
    });
    const resDel = await hProf.excluir(
      reqDelete(`/api/formularios/aplicacoes/${ap1.id}`, { expectedRevision: 1 }),
      ap1.id
    );
    expect(resDel.status).toBe(200);
    expect(await resDel.json()).toEqual({ excluida: true, aplicacaoId: ap1.id });

    // Card desaparece do Portal do Aluno
    const depois = await alunoSvc.listarCards({ tipo: 'aluno', loginKey });
    expect(depois.formularios).toHaveLength(0);

    // Lock da turma 101 foi liberado para republicar
    const { aplicacao: ap2, versao: v2 } = await formSvc.publicar(prof, form.id, {
      expectedRevision: 1,
      turmaId: 't101',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 86_400_000,
      requestId: 'pub-exc-2',
      bloquearDuplicataAberta: true,
    });

    // Aluno envia resposta na ap2 -> exclusão passa a ser bloqueada com 409
    await alunoSvc.enviarResposta({ tipo: 'aluno', loginKey }, ap2.id, {
      versaoId: v2.versaoId,
      requestId: 'env-exc-1',
      respostas: {
        b_formas: ['esporte'],
        b_engajamento: 5,
        b_empenho: 5,
        b_combinados: 5,
        b_organizacao: 5,
        b_equipe: 5,
        b_respeito: 5,
        b_esportivo: 5,
        b_turma: 5,
        b_auto_reflexao: 'Enviado.',
      },
    });

    const res409 = await hProf.excluir(
      reqDelete(`/api/formularios/aplicacoes/${ap2.id}`, { expectedRevision: 1 }),
      ap2.id
    );
    expect(res409.status).toBe(409);
    expect(db._docs.has(`aplicacoesFormularios/${ap2.id}`)).toBe(true);
  });
});
