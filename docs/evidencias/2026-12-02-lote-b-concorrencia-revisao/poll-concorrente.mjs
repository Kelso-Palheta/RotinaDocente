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

  for (let run=1;run<=3;run++) {
    const codigo=`POL03${run}`;
    const {c,service,store}=await prepararSala(codigo,30);
    const start=Date.now();
    const envios=c.alunos.map((a,i)=>service.responder(a,codigo,{rodada:1,requestId:`p_${i}`,resposta:{alternativaId:'B'}}));
    const poll=service.estado(c.professor,codigo);
    const rs=await Promise.allSettled([...envios,poll]);
    const erros=rs.map((r,i)=>r.status==='rejected'?{i,code:r.reason.code,message:r.reason.message}:null).filter(Boolean);
    const final=await service.estado(c.professor,codigo);
    console.log(JSON.stringify({caso:'poll_docente_em_voo',run,confirmadas:rs.slice(0,30).filter(r=>r.status==='fulfilled').length,erros,respondentes:final.estado.respondentes.length,ms:Date.now()-start}));
  }
} finally {await db.terminate();await deleteApp(app);await server.close();}
