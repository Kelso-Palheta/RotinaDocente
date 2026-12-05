import { describe, it, expect, vi } from 'vitest';
import { criarHandlerFormularios } from '@/infraestrutura/formularios/http';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { FirestoreFormulariosStore } from '@/infraestrutura/formularios/FirestoreStore';

function criarDbMemoria({ turmasDocente = {} } = {}) {
  const docs = new Map();
  const escritasDiario = [];

  for (const [uid, turmas] of Object.entries(turmasDocente)) {
    docs.set(`professores/${uid}/turmas/data`, { turmas });
  }

  const snap = (path) => ({
    exists: docs.has(path),
    id: path.split('/').pop(),
    data: () => structuredClone(docs.get(path)),
  });

  const db = {
    doc: (path) => ({
      path,
      get: async () => snap(path),
      set: async (val) => {
        if (/^(atividades|entregas|notasAluno)\b|professores\/.*\/turmas/.test(path)) {
          escritasDiario.push(path);
        }
        docs.set(path, structuredClone(val));
      },
    }),
    collection: (name) => {
      const query = (filters = [], cap = Infinity) => ({
        where: (key, _op, value) => query([...filters, [key, value]], cap),
        limit: (size) => query(filters, size),
        get: async () => ({ docs: [...docs.entries()]
          .filter(([p, value]) => p.startsWith(name + '/') && !p.slice(name.length + 1).includes('/') && filters.every(([k, v]) => value[k] === v))
          .slice(0, cap).map(([p]) => snap(p)) }),
      });
      return query();
    },
    runTransaction: async (fn) => {
      const staged = [];
      let leuAposEscrita = false;
      const tx = {
        get: async (ref) => {
          if (staged.length > 0) leuAposEscrita = true;
          return ref.path ? snap(ref.path) : ref.get();
        },
        set: (ref, val) => {
          staged.push(['set', ref.path, val]);
        },
        update: (ref, val) => {
          staged.push(['update', ref.path, val]);
        },
        delete: (ref) => {
          staged.push(['delete', ref.path]);
        },
      };
      const res = await fn(tx);
      if (leuAposEscrita) throw new Error('Leitura transacional após escrita!');
      for (const [op, path, val] of staged) {
        if (/^(atividades|entregas|notasAluno)\b|professores\/.*\/turmas/.test(path)) {
          escritasDiario.push(path);
        }
        if (op === 'set') docs.set(path, structuredClone(val));
        if (op === 'update') docs.set(path, { ...(docs.get(path) || {}), ...structuredClone(val) });
        if (op === 'delete') docs.delete(path);
      }
      return res;
    },
    _docs: docs,
    _escritasDiario: escritasDiario,
  };
  return db;
}

function reqJson(method, url, body) {
  const bytes = body !== undefined ? new TextEncoder().encode(JSON.stringify(body)) : null;
  return {
    method,
    url: `https://app.rotinadocente.test${url}`,
    headers: new Headers({
      origin: 'https://app.rotinadocente.test',
      'content-type': 'application/json',
    }),
    body: bytes
      ? new ReadableStream({
          start(c) {
            c.enqueue(bytes);
            c.close();
          },
        })
      : undefined,
  };
}

describe('CF-03 e CF-04: Rascunho com revisão e publicação transacional imutável', () => {
  it('cria cópia de modelo, salva com expectedRevision e rejeita conflito 409 preservando rascunho', async () => {
    const db = criarDbMemoria();
    const store = new FirestoreFormulariosStore({ db });
    const service = new FormulariosService({ store, agora: () => 1_700_000_000_000 });
    const handler = criarHandlerFormularios({
      autenticar: async () => ({ tipo: 'professor', uid: 'prof-1' }),
      service,
    });

    const resCriar = await handler.criar(reqJson('POST', '/api/formularios', { modeloId: 'jogos_estudantes_v1' }));
    expect(resCriar.status).toBe(201);
    const { formulario } = await resCriar.json();
    expect(formulario.revisao).toBe(1);
    expect(formulario.secoes.flatMap((s) => s.perguntas)).toHaveLength(14);

    // Salva revisão 1 -> 2
    const resPatch = await handler.atualizar(
      reqJson('PATCH', `/api/formularios/${formulario.id}`, {
        expectedRevision: 1,
        formulario: { ...formulario, titulo: 'Jogos 1ºEM A' },
      }),
      formulario.id
    );
    expect(resPatch.status).toBe(200);
    const { formulario: salvo2 } = await resPatch.json();
    expect(salvo2.revisao).toBe(2);

    // Conflito com expectedRevision: 1 -> 409 e não sobrescreve
    const resConflito = await handler.atualizar(
      reqJson('PATCH', `/api/formularios/${formulario.id}`, {
        expectedRevision: 1,
        formulario: { ...formulario, titulo: 'Sobrescrita Indevida' },
      }),
      formulario.id
    );
    expect(resConflito.status).toBe(409);
    expect(db._docs.get(`formulariosPedagogicos/${formulario.id}`).titulo).toBe('Jogos 1ºEM A');
    expect(db._escritasDiario).toHaveLength(0);
  });

  it('publica snapshot imutável por turma, isola duas turmas, suporta replay idempotente e rejeita 409/422 sem publicação parcial', async () => {
    const db = criarDbMemoria({
      turmasDocente: {
        'prof-1': [
          {
            id: 'turma-1a',
            nome: '1º A',
            arquivada: false,
            alunos: [
              { id: 'al-1', nome: 'Ana' },
              { id: 'al-2', nome: 'Bruno' },
            ],
          },
          {
            id: 'turma-1b',
            nome: '1º B',
            arquivada: false,
            alunos: [{ id: 'al-3', nome: 'Carla' }],
          },
        ],
      },
    });
    const store = new FirestoreFormulariosStore({ db });
    const agora = 1_700_000_000_000;
    const service = new FormulariosService({ store, agora: () => agora });
    const handler = criarHandlerFormularios({
      autenticar: async () => ({ tipo: 'professor', uid: 'prof-1' }),
      service,
    });

    const { formulario } = await (
      await handler.criar(reqJson('POST', '/api/formularios', { modeloId: 'jogos_comissao_v1' }))
    ).json();

    // Destinatário falso não presente na turma -> 422 sem nenhuma aplicação criada
    const resFake = await handler.publicar(
      reqJson('POST', `/api/formularios/${formulario.id}/publicar`, {
        expectedRevision: 1,
        turmaId: 'turma-1a',
        destinatarioIds: ['al-1', 'al-fantasma'],
        prazoEmMs: agora + 86_400_000,
        requestId: 'req-fake-1',
      }),
      formulario.id
    );
    expect(resFake.status).toBe(422);
    expect([...db._docs.keys()].filter((k) => k.startsWith('aplicacoesFormularios/'))).toHaveLength(0);

    // Publicação válida para turma-1a
    const payloadPub = {
      expectedRevision: 1,
      turmaId: 'turma-1a',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 86_400_000,
      tituloAplicacao: 'Comissão 1º A',
      requestId: 'req-pub-1a',
    };
    const resPub1 = await handler.publicar(
      reqJson('POST', `/api/formularios/${formulario.id}/publicar`, payloadPub),
      formulario.id
    );
    expect(resPub1.status).toBe(201);
    const pub1 = await resPub1.json();

    // Replay idempotente com mesmo requestId e mesmo payload -> devolve mesma aplicação sem duplicar
    const resReplay = await handler.publicar(
      reqJson('POST', `/api/formularios/${formulario.id}/publicar`, payloadPub),
      formulario.id
    );
    expect([200, 201]).toContain(resReplay.status);
    const replayJson = await resReplay.json();
    expect(replayJson.aplicacao.id).toBe(pub1.aplicacao.id);

    // Mesmo requestId com payload alterado -> 409
    const resAlt = await handler.publicar(
      reqJson('POST', `/api/formularios/${formulario.id}/publicar`, {
        ...payloadPub,
        destinatarioIds: ['al-1', 'al-2'],
      }),
      formulario.id
    );
    expect(resAlt.status).toBe(409);

    // Publicar em turma-1b cria segunda aplicação independente
    const resPubB = await handler.publicar(
      reqJson('POST', `/api/formularios/${formulario.id}/publicar`, {
        expectedRevision: 1,
        turmaId: 'turma-1b',
        destinatarioIds: ['al-3'],
        prazoEmMs: agora + 86_400_000,
        tituloAplicacao: 'Comissão 1º B',
        requestId: 'req-pub-1b',
      }),
      formulario.id
    );
    expect(resPubB.status).toBe(201);
    const pubB = await resPubB.json();
    expect(pubB.aplicacao.id).not.toBe(pub1.aplicacao.id);

    // Editar formulário no construtor depois não altera o snapshot da versão publicada
    await handler.atualizar(
      reqJson('PATCH', `/api/formularios/${formulario.id}`, {
        expectedRevision: 1,
        formulario: { ...formulario, titulo: 'Editado Depois' },
      }),
      formulario.id
    );
    const versaoSalva = db._docs.get(`formulariosPedagogicos/${formulario.id}/versoes/${pub1.versao.versaoId}`);
    expect(versaoSalva.titulo).toBe('Jogos Escolares — avaliação da comissão organizadora');
    expect(db._escritasDiario).toHaveLength(0);
  });

  it('rejeita duplicação aberta com 409 quando bloquearDuplicataAberta=true e libera após encerrar a aplicação anterior', async () => {
    const db = criarDbMemoria({
      turmasDocente: {
        'prof-1': [
          {
            id: 'turma-101',
            nome: '101',
            arquivada: false,
            alunos: [{ id: 'al-1', nome: 'Ana' }],
          },
        ],
      },
    });
    const store = new FirestoreFormulariosStore({ db });
    const agora = 1_700_000_000_000;
    const service = new FormulariosService({ store, agora: () => agora });
    const prof = { tipo: 'professor', uid: 'prof-1' };

    const form = await service.criar(prof, { modeloId: 'jogos_estudantes_v1' });
    const primeira = await service.publicar(prof, form.id, {
      expectedRevision: 1,
      turmaId: 'turma-101',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 86_400_000,
      requestId: 'req-dup-1',
      bloquearDuplicataAberta: true,
    });

    await expect(
      service.publicar(prof, form.id, {
        expectedRevision: 1,
        turmaId: 'turma-101',
        destinatarioIds: ['al-1'],
        prazoEmMs: agora + 86_400_000,
        requestId: 'req-dup-2',
        bloquearDuplicataAberta: true,
      })
    ).rejects.toMatchObject({ status: 409 });

    // Se a aplicação anterior foi encerrada, permite nova publicação normalmente
    const apPath = `aplicacoesFormularios/${primeira.aplicacao.id}`;
    db._docs.set(apPath, { ...db._docs.get(apPath), estado: 'encerrada' });

    const segunda = await service.publicar(prof, form.id, {
      expectedRevision: 1,
      turmaId: 'turma-101',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 86_400_000,
      requestId: 'req-dup-3',
      bloquearDuplicataAberta: true,
    });
    expect(segunda.aplicacao.id).not.toBe(primeira.aplicacao.id);
  });
});
