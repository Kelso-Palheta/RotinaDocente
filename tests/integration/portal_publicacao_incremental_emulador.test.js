// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { criarPublicacaoServidor } from '@/infraestrutura/diario/publicacaoServidor';
import { PublicacaoNotasService } from '@/aplicacao/diario/PublicacaoNotasService';
import { caminhoNotasPrivadas } from '@/dominio/diario/notasPublicadas';
const require = createRequire(
  new URL('../../frontend/package.json', import.meta.url),
);
const host = process.env.FIRESTORE_EMULATOR_HOST;
const local = Boolean(host && /^(127\.0\.0\.1|localhost):\d+$/.test(host));
if (host && !local)
  throw Error('Teste permitido somente no emulador local explícito.');
let app;
afterAll(async () => {
  if (app) await require('firebase-admin/app').deleteApp(app);
});
describe.skipIf(!local)('publicação incremental em Firestore real', () => {
  it('concorrência e retry não regravam; fonte antiga/conta isoladas e falha de commit sem efeito parcial', async () => {
    app = require('firebase-admin/app').initializeApp(
      { projectId: process.env.GCLOUD_PROJECT || 'demo-rotina-envio' },
      `pi-${Date.now()}`,
    );
    const db = require('firebase-admin/firestore').getFirestore(app),
      uid = 'prof-incremental';
    const turma = {
      id: 't-incremental',
      nome: '103',
      anoLetivo: 2026,
      alunos: [
        { id: 'a', nome: 'Ana Sintetica', dataNascimento: '1503' },
        { id: 'b', nome: 'Bia Sintetica', dataNascimento: '1603' },
      ],
      bimestres: {
        1: {
          atividades: [],
          notas: { a: { simulado: 0 }, b: { simulado: 4 } },
        },
        2: { atividades: [], notas: { a: { simulado: 3 } } },
      },
    };
    const diario = {
      revision: 1,
      turmas: [turma, { id: 'outra', nome: '104', alunos: [], bimestres: {} }],
    };
    await db.doc(`professores/${uid}/turmas/data`).set(diario);
    const body = {
      turmas: [structuredClone(turma)],
      periodo: '1',
      turmaId: turma.id,
      todasTurmas: false,
    };
    const services = [criarPublicacaoServidor(db), criarPublicacaoServidor(db)];
    const concorrentes = await Promise.all(
      services.map((s) => s.publicar(uid, body)),
    );
    expect(concorrentes.reduce((n, r) => n + r.total, 0)).toBe(2);
    expect(concorrentes.reduce((n, r) => n + r.semAlteracao, 0)).toBe(2);
    const pathA = caminhoNotasPrivadas(uid, turma.id, 'a'),
      pathB = caminhoNotasPrivadas(uid, turma.id, 'b');
    const antesA = await db.doc(pathA).get(),
      antesB = await db.doc(pathB).get();
    const acessos = await db
      .collection(`professores/${uid}/acessosAluno`)
      .get();
    expect(acessos.size).toBe(2);
    const vinculos = await Promise.all(
      acessos.docs.map((d) =>
        db.doc(`alunoLogin/${d.id}/vinculos/${uid}`).get(),
      ),
    );
    const retry = await services[0].publicar(uid, body);
    expect(retry).toMatchObject({ total: 0, semAlteracao: 2, erros: 0 });
    expect(
      (await db.doc(pathA).get()).updateTime.isEqual(antesA.updateTime),
    ).toBe(true);
    for (const v of vinculos)
      expect((await v.ref.get()).updateTime.isEqual(v.updateTime)).toBe(true);
    turma.bimestres[1].notas.a.simulado = 2;
    diario.revision++;
    await db.doc(`professores/${uid}/turmas/data`).set(diario);
    const stale = await services[0].publicar(uid, body);
    expect(stale).toMatchObject({ total: 0, erros: 2 });
    expect(
      (await db.doc(pathA).get()).updateTime.isEqual(antesA.updateTime),
    ).toBe(true);
    body.turmas = [structuredClone(turma)];
    const alterada = await services[0].publicar(uid, body);
    expect(alterada).toMatchObject({ total: 1, semAlteracao: 1 });
    expect(
      (await db.doc(pathB).get()).updateTime.isEqual(antesB.updateTime),
    ).toBe(true);
    const novoA = await db.doc(pathA).get();
    expect(novoA.data().bimestres['2']).toBeUndefined(); // primeiro envio foi só do1ºbimestre
    turma.bimestres[1].notas.a.simulado = 3;
    turma.bimestres[1].notas.b.simulado = 2;
    diario.revision++;
    await db.doc(`professores/${uid}/turmas/data`).set(diario);
    body.turmas = [structuredClone(turma)];
    const falho = new PublicacaoNotasService({
      store: {
        transaction: (fn) =>
          db.runTransaction(async (tx) => {
            await fn({
              get: async (p) => {
                const s = await tx.get(db.doc(p));
                return s.exists ? s.data() : null;
              },
              set: (p, d) => tx.set(db.doc(p), d),
            });
            throw Error('FALHA_ATOMICA_SINTETICA');
          }),
      },
    });
    expect(await falho.publicar(uid, body)).toMatchObject({
      total: 0,
      erros: 2,
    });
    expect(
      (await db.doc(pathA).get()).updateTime.isEqual(novoA.updateTime),
    ).toBe(true);
    expect(
      (await db.doc(pathB).get()).updateTime.isEqual(antesB.updateTime),
    ).toBe(true);
    expect(await services[0].publicar('outra-conta', body)).toMatchObject({
      total: 0,
      erros: 2,
    });
    expect(
      (await db.doc(`professores/${uid}/turmas/data`).get()).data(),
    ).toEqual(diario);
  }, 30000);
});
