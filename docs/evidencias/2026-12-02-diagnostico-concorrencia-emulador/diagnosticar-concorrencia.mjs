import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/node_modules/vite/dist/node/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../..');
const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host || !/^(127\.0\.0\.1|localhost):\d+$/.test(host)) {
  throw new Error('Diagnóstico permitido apenas em emulador local explícito.');
}

const require = createRequire(path.join(root, 'frontend/package.json'));
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const server = await createServer({
  configFile: path.join(root, 'frontend/vitest.config.js'),
  server: { middlewareMode: true },
  appType: 'custom',
});

const app = initializeApp({ projectId: 'demo-diag-concorrencia' }, `diag-${Date.now()}`);
const db = getFirestore(app);

const logJson = (tipo, payload) => {
  console.log(`DIAG_JSONL ${JSON.stringify({ tipo, ...payload })}`);
};

const distribuicao = (arr) =>
  arr.reduce((m, v) => {
    m[v] = (m[v] || 0) + 1;
    return m;
  }, {});

try {
  const { FirestoreStore } = await server.ssrLoadModule('/src/infraestrutura/aula-gamificada/FirestoreStore.js');
  const { AulaGamificadaService } = await server.ssrLoadModule('/src/aplicacao/aula-gamificada/AulaGamificadaService.js');
  const { cenarioLoteB } = await server.ssrLoadModule(path.join(root, 'tests/helpers/loteBCenario.js'));

  async function prepararSala(codigo, n) {
    const c = cenarioLoteB(n);
    const batch = db.batch();
    for (const [p, d] of c.store.docs) {
      batch.set(db.doc(p.replace('LTB001', codigo)), d.codigo ? { ...d, codigo } : d);
    }
    await batch.commit();
    const store = new FirestoreStore(db);
    const service = new AulaGamificadaService({ store, agora: () => 1000 });
    await service.estado(c.professor, codigo);
    return { c, store, service };
  }

  async function rodarFluxoReal(caso, codigo, n, concorrencia, run = 1) {
    const { c, store, service } = await prepararSala(codigo, n);
    let tentativas = 0;
    let gets = 0;
    let abortsNoGet = 0;
    const perAluno = Array(n).fill(0);
    const txDuracoes = [];
    const origTx = store.transaction.bind(store);

    const criarServiceAluno = (idx) => {
      const storeI = Object.create(store);
      storeI.transaction = (fn) =>
        origTx(async (tx) => {
          tentativas++;
          perAluno[idx]++;
          const t0 = Date.now();
          const origGet = tx.get.bind(tx);
          tx.get = async (p) => {
            gets++;
            try {
              return await origGet(p);
            } catch (e) {
              abortsNoGet++;
              throw e;
            }
          };
          try {
            return await fn(tx);
          } finally {
            txDuracoes.push(Date.now() - t0);
          }
        });
      return new AulaGamificadaService({ store: storeI, agora: () => 1000 });
    };

    const inicio = Date.now();
    const resultados = [];
    const latencias = [];
    if (concorrencia === 1) {
      for (let i = 0; i < n; i++) {
        const t = Date.now();
        try {
          await criarServiceAluno(i).responder(c.alunos[i], codigo, {
            rodada: 1,
            requestId: `req_${i}`,
            resposta: { alternativaId: 'B' },
          });
          const ms = Date.now() - t;
          resultados.push({ ok: true, i, ms });
          latencias.push(ms);
        } catch (e) {
          resultados.push({ ok: false, i, ms: Date.now() - t, code: e.code, msg: e.message });
        }
      }
    } else {
      const fila = c.alunos.map((a, i) => ({ a, i }));
      const worker = async () => {
        while (fila.length) {
          const { a, i } = fila.shift();
          const t = Date.now();
          try {
            await criarServiceAluno(i).responder(a, codigo, {
              rodada: 1,
              requestId: `req_${i}`,
              resposta: { alternativaId: 'B' },
            });
            const ms = Date.now() - t;
            resultados.push({ ok: true, i, ms });
            latencias.push(ms);
          } catch (e) {
            resultados.push({ ok: false, i, ms: Date.now() - t, code: e.code, msg: e.message });
          }
        }
      };
      await Promise.all(Array.from({ length: concorrencia }, worker));
    }

    const duracaoMs = Date.now() - inicio;
    const estado = (await service.estado(c.professor, codigo)).estado;
    const salaDoc = await store.get(`aulaGamificadaSalas/${codigo}`);
    const respostasDocs = await store.list(`aulaGamificadaSalas/${codigo}/respostas`);
    const ok = resultados.filter((r) => r.ok).length;
    const falhas = resultados.filter((r) => !r.ok);
    latencias.sort((a, b) => a - b);
    txDuracoes.sort((a, b) => a - b);

    const integridadeOk =
      estado.respondentes.length === ok &&
      respostasDocs.length === ok &&
      salaDoc.versaoLeitura === 1 + ok &&
      salaDoc.revision === 1;

    logJson('fluxo_real', {
      caso,
      run,
      n,
      concorrencia,
      ok,
      rejeicoes: falhas.length,
      motivos: [...new Set(falhas.map((f) => f.msg))],
      tentativas,
      distribuicaoTentativas: distribuicao(perAluno),
      gets,
      abortsNoGet,
      duracaoMs,
      latenciaP50Ms: latencias[Math.floor(latencias.length * 0.5)] ?? null,
      latenciaP95Ms: latencias[Math.floor(latencias.length * 0.95)] ?? null,
      latenciaMaxMs: latencias.at(-1) ?? null,
      txP50Ms: txDuracoes[Math.floor(txDuracoes.length * 0.5)] ?? null,
      txMaxMs: txDuracoes.at(-1) ?? null,
      respondentes: estado.respondentes.length,
      respostasDocs: respostasDocs.length,
      versaoLeitura: salaDoc.versaoLeitura,
      revision: salaDoc.revision,
      integridadeOk,
    });
  }

  // 1. Fluxo real AulaGamificadaService (sequencial vs concorrente)
  await rodarFluxoReal('seq_1', 'SQ0001', 30, 1, 1);
  await rodarFluxoReal('conc_5', 'CN0005', 30, 5, 1);
  await rodarFluxoReal('conc_10', 'CN0010', 30, 10, 1);
  await rodarFluxoReal('conc_15', 'CN0015', 30, 15, 1);
  for (let r = 1; r <= 3; r++) {
    await rodarFluxoReal('conc_30', `CN030${r}`, 30, 30, r);
  }

  // 2. Isolamento do emulador / SDK sem codigo de aplicacao
  // 2a. Duas transacoes com barreira explicita (deadlock read -> write upgrade)
  await db.doc('iso/bar2').set({ v: 0 });
  let got = 0;
  let release;
  const bothRead = new Promise((res) => { release = res; });
  const tBar = Date.now();
  const barRes = await Promise.allSettled([0, 1].map((i) =>
    db.runTransaction(async (tx) => {
      const s = await tx.get(db.doc('iso/bar2'));
      got++;
      if (got === 2) release();
      await bothRead;
      tx.set(db.doc('iso/bar2'), { v: s.data().v + 1 });
    }, { maxAttempts: 1 }).then(
      () => ({ i, ok: true, endMs: Date.now() - tBar }),
      (e) => ({ i, ok: false, endMs: Date.now() - tBar, code: e.code, msg: e.message }),
    ),
  ));
  logJson('isolamento_sdk', {
    caso: '2tx_barrier_maxAttempts1',
    resultados: barRes.map((x) => x.value),
  });

  // 2b. Duas transacoes sem barreira artificial (4 reads + 1 write)
  await db.doc('iso/nb2').set({ v: 0 });
  await db.doc('iso/a').set({ v: 0 });
  await db.doc('iso/b').set({ v: 0 });
  await db.doc('iso/c').set({ v: 0 });
  const tNb = Date.now();
  const nbRes = await Promise.allSettled([0, 1].map((i) =>
    db.runTransaction(async (tx) => {
      const s = await tx.get(db.doc('iso/nb2'));
      await tx.get(db.doc('iso/a'));
      await tx.get(db.doc('iso/b'));
      await tx.get(db.doc('iso/c'));
      tx.set(db.doc('iso/nb2'), { v: s.data().v + 1 });
    }, { maxAttempts: 1 }).then(
      () => ({ i, ok: true, endMs: Date.now() - tNb }),
      (e) => ({ i, ok: false, endMs: Date.now() - tNb, code: e.code, msg: e.message }),
    ),
  ));
  logJson('isolamento_sdk', {
    caso: '2tx_nobarrier_maxAttempts1',
    resultados: nbRes.map((x) => x.value),
  });

  // 2c. 30 transacoes em 1 tentativa (maxAttempts: 1)
  await db.doc('iso/d30_1').set({ v: 0 });
  const t30 = Date.now();
  const r30 = await Promise.allSettled(Array.from({ length: 30 }, (_, i) =>
    db.runTransaction(async (tx) => {
      const s = await tx.get(db.doc('iso/d30_1'));
      tx.set(db.doc('iso/d30_1'), { v: s.data().v + 1 });
    }, { maxAttempts: 1 }).then(
      () => ({ i, ok: true, endMs: Date.now() - t30 }),
      (e) => ({ i, ok: false, endMs: Date.now() - t30, code: e.code, msg: e.message }),
    ),
  ));
  const v30 = r30.map((x) => x.value);
  logJson('isolamento_sdk', {
    caso: '30tx_maxAttempts1',
    ok: v30.filter((v) => v.ok).length,
    rejeicoes: v30.filter((v) => !v.ok).length,
    okMs: v30.filter((v) => v.ok).map((v) => v.endMs),
    rejMinMs: Math.min(...v30.filter((v) => !v.ok).map((v) => v.endMs)),
    rejMaxMs: Math.max(...v30.filter((v) => !v.ok).map((v) => v.endMs)),
    motivos: [...new Set(v30.filter((v) => !v.ok).map((v) => v.msg))],
  });

  // 2d. Leitura compartilhada + escrita privada (padrao sem hot doc compartilhado)
  await db.doc('iso/shared_sala').set({ v: 1 });
  for (let i = 0; i < 30; i++) {
    await db.doc(`iso/part_${i}`).set({ v: 1 });
    await db.doc(`iso/vinc_${i}`).set({ v: 1 });
  }
  let tPriv = 0;
  const startPriv = Date.now();
  const rsPriv = await Promise.allSettled(Array.from({ length: 30 }, (_, i) =>
    db.runTransaction(async (tx) => {
      tPriv++;
      await tx.get(db.doc('iso/shared_sala'));
      await tx.get(db.doc(`iso/vinc_${i}`));
      const p = await tx.get(db.doc(`iso/part_${i}`));
      await tx.get(db.doc(`iso/resp_${i}`));
      tx.set(db.doc(`iso/part_${i}`), { v: p.data().v + 1 });
      tx.set(db.doc(`iso/resp_${i}`), { ok: true });
    }),
  ));
  logJson('isolamento_sdk', {
    caso: 'read_shared_write_private_30',
    ok: rsPriv.filter((r) => r.status === 'fulfilled').length,
    rejeicoes: rsPriv.filter((r) => r.status === 'rejected').length,
    tentativas: tPriv,
    duracaoMs: Date.now() - startPriv,
  });

  // 2e. 30 transacoes minimas (1 get + 1 set) x 3 rodadas
  for (let r = 1; r <= 3; r++) {
    const ref = db.doc(`iso/min_${r}`);
    await ref.set({ count: 0 });
    let tent = 0;
    const per = Array(30).fill(0);
    const t0 = Date.now();
    const rs = await Promise.allSettled(Array.from({ length: 30 }, (_, i) =>
      db.runTransaction(async (tx) => {
        tent++;
        per[i]++;
        const s = await tx.get(ref);
        tx.set(ref, { count: s.data().count + 1 });
      }),
    ));
    const rej = rs.filter((x) => x.status === 'rejected');
    const finalCount = (await ref.get()).data().count;
    logJson('isolamento_sdk', {
      caso: 'minima_1get_1set_30',
      run: r,
      ok: 30 - rej.length,
      rejeicoes: rej.length,
      tentativas: tent,
      distribuicaoTentativas: distribuicao(per),
      duracaoMs: Date.now() - t0,
      finalCount,
    });
  }

  // 2f. 4-hop getAll vs lock tardio em sala+agregados x 3 rodadas
  for (const modo of ['hop4_getAll', 'late_lock_getAll']) {
    for (let r = 1; r <= 3; r++) {
      const codigo = `${modo === 'hop4_getAll' ? 'HP000' : 'LL000'}${r}`;
      const { c, store } = await prepararSala(codigo, 30);
      let tent = 0;
      const per = Array(30).fill(0);
      const t0 = Date.now();
      const rs = await Promise.allSettled(c.alunos.map((a, i) =>
        db.runTransaction(async (tx) => {
          tent++;
          per[i]++;
          const salaRef = db.doc(`aulaGamificadaSalas/${codigo}`);
          const vincRef = db.doc(`alunoLogin/${a.loginKey}/vinculos/prof`);
          const turmRef = db.doc('professores/prof/turmas/data');
          const partRef = db.doc(`aulaGamificadaSalas/${codigo}/participantes/t:a${i}`);
          const contRef = db.doc(`aulaGamificadaSalas/${codigo}/conteudos/0`);
          const respRef = db.doc(`aulaGamificadaSalas/${codigo}/respostas/1_t:a${i}`);
          const agrRef = db.doc(`aulaGamificadaSalas/${codigo}/projecoes/agregados`);

          let sala;
          let partData;
          let agrData;
          if (modo === 'hop4_getAll') {
            sala = (await tx.get(salaRef)).data();
            await tx.getAll(vincRef, turmRef);
            partData = (await tx.get(partRef)).data();
            const [, , agrS] = await tx.getAll(contRef, respRef, agrRef);
            agrData = agrS.data();
          } else {
            const [, , partS] = await tx.getAll(vincRef, turmRef, partRef, contRef, respRef);
            partData = partS.data();
            const [salaS, agrS] = await tx.getAll(salaRef, agrRef);
            sala = salaS.data();
            agrData = agrS.data();
          }
          const v = (sala.versaoLeitura || 0) + 1;
          tx.set(respRef, { rodada: 1, participanteId: `t:a${i}`, pontos: 1000 });
          tx.set(partRef, { ...partData, pontos: 1000 });
          tx.set(salaRef, { ...sala, versaoLeitura: v });
          tx.set(agrRef, { ...agrData, versaoLeitura: v });
          tx.set(db.doc(`aulaGamificadaSalas/${codigo}/projecoes/publica`), { versaoLeitura: v });
          tx.set(db.doc(`aulaGamificadaSalas/${codigo}/projecoes/docente`), { versaoLeitura: v });
        }),
      ));
      const rej = rs.filter((x) => x.status === 'rejected');
      const salaDoc = await store.get(`aulaGamificadaSalas/${codigo}`);
      logJson('experimento_getAll', {
        caso: modo,
        run: r,
        ok: 30 - rej.length,
        rejeicoes: rej.length,
        tentativas: tent,
        distribuicaoTentativas: distribuicao(per),
        duracaoMs: Date.now() - t0,
        versaoLeitura: salaDoc.versaoLeitura,
      });
    }
  }
} finally {
  await db.terminate();
  await deleteApp(app);
  await server.close();
}
