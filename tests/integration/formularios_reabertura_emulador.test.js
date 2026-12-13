import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { randomUUID } from 'node:crypto';
import { FirestoreFormulariosStore, destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('reabertura em Firestore real local', () => {
  let app, db;
  beforeAll(() => {
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST)) throw Error('Exige emulador local');
    app = initializeApp({
      projectId: 'demo-form-reabrir'
    }, 'reabertura-testes');
    db = getFirestore(app);
  });
  afterAll(async () => {
    await db?.terminate();
    if (app) await deleteApp(app);
  });
  async function fixture() {
    const uid = 'prof-' + randomUUID(),
      id = 'ap-' + randomUUID(),
      ator = {
        tipo: 'professor',
        uid
      };
    const store = new FirestoreFormulariosStore({
        db
      }),
      service = new AplicacoesService({
        store,
        agora: () => 1000
      });
    const form = new FormulariosService({
      store,
      agora: () => 1000
    });
    const f = await form.criar(ator, {
      modeloId: 'jogos_estudantes_v1'
    });
    const ids = {
      a: destIdCanonico(uid, 't', 'a'),
      b: destIdCanonico(uid, 't', 'b')
    };
    const base = `aplicacoesFormularios/${id}`;
    await Promise.all([db.doc(`professores/${uid}/turmas/data`).set({
      turmas: [{
        id: 't',
        nome: 'Teste',
        alunos: [{
          id: 'a',
          nome: 'A'
        }, {
          id: 'b',
          nome: 'B'
        }]
      }]
    }), db.doc(base).set({
      id,
      formId: f.id,
      ownerUid: uid,
      versaoId: 'v',
      turmaId: 't',
      estado: 'encerrada',
      prazoEmMs: 500,
      revisao: 1,
      calculoNota: {
        valorMaximo: 10
      }
    }), db.doc(`formulariosPedagogicos/${f.id}/versoes/v`).set({
      versaoId: 'v',
      secoes: [{
        id: 's',
        perguntas: [{
          id: 'p',
          tipo: 'texto_curto',
          enunciado: 'P',
          obrigatoria: true
        }]
      }]
    }), ...['a', 'b'].map(a => db.doc(`${base}/destinatarios/${ids[a]}`).set({
      destId: ids[a],
      ownerUid: uid,
      aplicacaoId: id,
      formId: f.id,
      versaoId: 'v',
      turmaId: 't',
      alunoId: a,
      enviadoEmMs: a === 'b' ? 100 : null
    })), db.doc(`${base}/respostas/${ids.b}`).set({
      respostas: {
        p: 'Original'
      },
      nota: 0
    }), db.doc(`${base}/rascunhos/${ids.a}`).set({
      revisao: 3,
      respostas: {
        p: 'Rascunho'
      }
    }), db.doc(`alunoLogin/${'a'.repeat(64)}/vinculos/${uid}`).set({
      professorUid: uid,
      turmaId: 't',
      alunoId: 'a'
    })]);
    return {
      service,
      form,
      ator,
      uid,
      id,
      base,
      f,
      ids,
      store,
      body: {
        expectedRevision: 1,
        requestId: 'r1',
        destIds: [ids.a],
        prazoEmMs: 200000
      }
    };
  }
  it('preserva rascunho e resposta com zero, replay não regrava marcador', async () => {
    const c = await fixture();
    const draft = await db.doc(`${c.base}/rascunhos/${c.ids.a}`).get(),
      sent = await db.doc(`${c.base}/respostas/${c.ids.b}`).get();
    await c.service.reabrir(c.ator, c.id, c.body);
    const dest = await db.doc(`${c.base}/destinatarios/${c.ids.a}`).get();
    await c.service.reabrir(c.ator, c.id, c.body);
    expect((await db.doc(`${c.base}/destinatarios/${c.ids.a}`).get()).updateTime.isEqual(dest.updateTime)).toBe(true);
    expect((await db.doc(`${c.base}/rascunhos/${c.ids.a}`).get()).updateTime.isEqual(draft.updateTime)).toBe(true);
    expect((await db.doc(`${c.base}/respostas/${c.ids.b}`).get()).updateTime.isEqual(sent.updateTime)).toBe(true);
  });
  it('envio concorrente com extensão nunca é substituído nem volta a pendente', async () => {
    const c = await fixture();
    await c.service.reabrir(c.ator, c.id, c.body);
    const aluno = new RespostasAlunoService({
      store: c.store,
      agora: () => 1000
    });
    const resultados = await Promise.allSettled([c.service.reabrir(c.ator, c.id, {
      ...c.body,
      expectedRevision: 2,
      requestId: 'r2',
      prazoEmMs: 300000
    }), aluno.enviarResposta({
      tipo: 'aluno',
      loginKey: 'a'.repeat(64)
    }, c.id, {
      versaoId: 'v',
      requestId: 'env-a',
      respostas: {
        p: 'Envio final'
      }
    })]);
    expect(resultados[1].status).toBe('fulfilled');
    if (resultados[0].status === 'rejected') expect(resultados[0].reason.status).toBe(409);
    expect((await db.doc(`${c.base}/respostas/${c.ids.a}`).get()).data().respostas.p).toBe('Envio final');
    expect((await db.doc(`${c.base}/destinatarios/${c.ids.a}`).get()).data().enviadoEmMs).toBe(1000);
  });
  it('publicação nova e reabertura concorrentes não deixam duas aplicações ativas', async () => {
    const c = await fixture();
    const resultados = await Promise.allSettled([c.service.reabrir(c.ator, c.id, c.body), c.form.publicar(c.ator, c.f.id, {
      expectedRevision: 1,
      requestId: 'pub',
      turmaId: 't',
      destinatarioIds: ['a'],
      prazoEmMs: 200000,
      bloquearDuplicataAberta: true
    })]);
    expect(resultados.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(resultados.find(r => r.status === 'rejected').reason.status).toBe(409);
  }, 20000);
});
