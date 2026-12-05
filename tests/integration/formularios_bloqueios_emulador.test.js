// @vitest-environment node
import { afterAll, describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { generateKeyPairSync } from 'node:crypto';
import {
  FirestoreFormulariosStore,
  destIdCanonico,
} from '@/infraestrutura/formularios/FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
const require = createRequire(
  new URL('../../frontend/package.json', import.meta.url),
);
const host = process.env.FIRESTORE_EMULATOR_HOST,
  local = Boolean(host && /^(127\.0\.0\.1|localhost):\d+$/.test(host));
if (host && !local) throw Error('Somente emulador local.');
let app;
afterAll(async () => {
  if (app) await require('firebase-admin/app').deleteApp(app);
});
describe.skipIf(!local)('bloqueios no Firestore real', () => {
  it('duplicatas múltiplas/legadas e concorrentes; rascunhos protegidos; retry excluído409', async () => {
    const projectId = process.env.GCLOUD_PROJECT || 'demo-rotina-envio';
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
    app = require('firebase-admin/app').initializeApp(
      { projectId, credential: require('firebase-admin/app').cert({ projectId, clientEmail: 'sintetico@demo-rotina-envio.iam.gserviceaccount.com', privateKey }) },
      `bloq-${Date.now()}`,
    );
    const db = require('firebase-admin/firestore').getFirestore(app),
      uid = 'prof-bloqueios',
      ator = { tipo: 'professor', uid };
    await db
      .doc(`professores/${uid}/turmas/data`)
      .set({
        turmas: [
          {
            id: 't',
            nome: '103',
            alunos: [{ id: 'a', nome: 'Pessoa sintética' }],
          },
        ],
      });
    const store = new FirestoreFormulariosStore({ db }),
      s = new FormulariosService({ store }),
      aps = new AplicacoesService({ store });
    const f = await s.criar(ator, { modeloId: 'jogos_estudantes_v1' });
    const body = (id) => ({
      expectedRevision: 1,
      turmaId: 't',
      destinatarioIds: ['a'],
      prazoEmMs: Date.now() + 3600000,
      requestId: id,
      bloquearDuplicataAberta: true,
    });
    const a = await s.publicar(ator, f.id, body('a')),
      b = await s.publicar(ator, f.id, {
        ...body('b'),
        bloquearDuplicataAberta: false,
      });
    await aps.encerrar(ator, b.aplicacao.id, {
      expectedRevision: 1,
      requestId: 'enc-b',
    });
    await expect(s.publicar(ator, f.id, body('c'))).rejects.toMatchObject({
      status: 409,
    });
    await db.doc(`formulariosPedagogicos/${f.id}/turmasPublicadas/t`).delete();
    await expect(s.publicar(ator, f.id, body('d'))).rejects.toMatchObject({
      status: 409,
    });
    const p = `aplicacoesFormularios/${a.aplicacao.id}`,
      draftPath = p + '/rascunhos/' + destIdCanonico(uid, 't', 'a'),
      draft = { respostas: { texto: 'PRESERVAR_RASCUNHO' } };
    await db.doc(draftPath).set(draft);
    const antes = await db.doc(draftPath).get();
    await expect(
      aps.excluir(ator, a.aplicacao.id, { expectedRevision: 1 }),
    ).rejects.toMatchObject({ status: 409 });
    expect(
      (await db.doc(draftPath).get()).updateTime.isEqual(antes.updateTime),
    ).toBe(true);
    expect((await db.doc(p).get()).exists).toBe(true);
    const bc = body('limpa');
    bc.bloquearDuplicataAberta = false;
    const limpa = await s.publicar(ator, f.id, bc);
    await aps.excluir(ator, limpa.aplicacao.id, { expectedRevision: 1 });
    await expect(s.publicar(ator, f.id, bc)).rejects.toMatchObject({
      status: 409,
    });
    const f2 = await s.criar(ator, { modeloId: 'jogos_estudantes_v1' });
    const concorrentes = await Promise.allSettled([
      s.publicar(ator, f2.id, body('conc-a')),
      s.publicar(ator, f2.id, body('conc-b')),
    ]);
    expect(concorrentes.filter((r) => r.status === 'fulfilled')).toHaveLength(
      1,
    );
    expect(
      concorrentes.find((r) => r.status === 'rejected').reason.status,
    ).toBe(409);
    // Salvar rascunho versus excluir lê o pai em ambas as transações: nenhum filho órfão.
    const race = await s.publicar(ator, f.id, {
        ...body('race'),
        bloquearDuplicataAberta: false,
      }),
      racePath = `aplicacoesFormularios/${race.aplicacao.id}`;
    await Promise.allSettled([
      aps.excluir(ator, race.aplicacao.id, { expectedRevision: 1 }),
      db.runTransaction(async (tx) => {
        const ap = await tx.get(db.doc(racePath));
        if (!ap.exists) throw Error('Aplicação removida');
        tx.set(db.doc(racePath + '/rascunhos/race'), draft);
      }),
    ]);
    const pai = await db.doc(racePath).get(),
      filho = await db.doc(racePath + '/rascunhos/race').get();
    expect(!filho.exists || pai.exists).toBe(true);
  }, 30000);
});
