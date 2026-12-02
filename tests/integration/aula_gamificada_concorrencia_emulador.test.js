// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { FirestoreStore } from '@/infraestrutura/aula-gamificada/FirestoreStore';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { cenarioLoteB } from '../helpers/loteBCenario';

const host = process.env.FIRESTORE_EMULATOR_HOST;
const local = Boolean(host && /^(127\.0\.0\.1|localhost):\d+$/.test(host));
if (host && !local) throw new Error('Teste permitido apenas em emulador local explícito.');
const require = createRequire(new URL('../../frontend/package.json', import.meta.url));

let app;

afterAll(async () => {
  if (app) await require('firebase-admin/app').deleteApp(app);
});

describe.skipIf(!local)('Lote B — concorrência real no emulador com escritas privadas e consolidação', () => {
  it('30 respostas simultâneas concluem sem lock timeout/rejeições, com consolidação e encerramento íntegros', async () => {
    const { initializeApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    app = initializeApp({ projectId: 'demo-rotina-concorrencia' }, `conc-${Date.now()}`);
    const db = getFirestore(app);

    const codigo = 'CONC30';
    const c = cenarioLoteB(30);
    const batch = db.batch();
    for (const [p, d] of c.store.docs) {
      batch.set(db.doc(p.replace('LTB001', codigo)), d.codigo ? { ...d, codigo } : d);
    }
    await batch.commit();

    const store = new FirestoreStore(db);
    const service = new AulaGamificadaService({ store, agora: () => 1000 });
    await service.estado(c.professor, codigo);

    let tentativas = 0;
    const origTx = store.transaction.bind(store);
    store.transaction = (fn) => origTx((tx) => {
      tentativas++;
      return fn(tx);
    });

    const resultados = await Promise.allSettled(
      c.alunos.map((a, i) =>
        service.responder(a, codigo, {
          rodada: 1,
          requestId: `c30_${i}`,
          resposta: { alternativaId: 'B' },
        }),
      ),
    );
    expect(resultados.filter((r) => r.status === 'rejected')).toEqual([]);
    expect(tentativas).toBe(30);

    // estado(professor) consolida todas as 30 respostas em um lote
    const estado = (await service.estado(c.professor, codigo)).estado;
    expect(estado.respondentes).toHaveLength(30);
    expect((await store.get(`aulaGamificadaSalas/${codigo}`)).versaoLeitura).toBe(2);

    // Encerramento + revelação preservam 100% dos 30 pontos
    await service.comandar(c.professor, codigo, {
      acao: 'encerrar_rodada',
      expectedRevision: 1,
      rodada: 1,
      requestId: 'c30_enc',
    });
    const rev = await service.comandar(c.professor, codigo, {
      acao: 'revelar',
      expectedRevision: 2,
      rodada: 1,
      requestId: 'c30_rev',
    });
    expect(rev.estado.participantes).toHaveLength(30);
    expect(rev.estado.participantes.every((p) => p.pontos === 1000)).toBe(true);
  }, 60000);

  it('responder() concorrente com comandar(encerrar_rodada) mantém consistência entre respostas confirmadas e rejeitadas após encerramento', async () => {
    const { getFirestore } = require('firebase-admin/firestore');
    const db = getFirestore(app);

    const codigo = 'RACE30';
    const c = cenarioLoteB(15);
    const batch = db.batch();
    for (const [p, d] of c.store.docs) {
      batch.set(db.doc(p.replace('LTB001', codigo)), d.codigo ? { ...d, codigo } : d);
    }
    await batch.commit();

    const store = new FirestoreStore(db);
    const service = new AulaGamificadaService({ store, agora: () => 1000 });
    await service.estado(c.professor, codigo);

    const promessasAlunos = c.alunos.map((a, i) =>
      service.responder(a, codigo, {
        rodada: 1,
        requestId: `race_${i}`,
        resposta: { alternativaId: 'B' },
      }),
    );
    const promessaEncerrar = service.comandar(c.professor, codigo, {
      acao: 'encerrar_rodada',
      expectedRevision: 1,
      rodada: 1,
      requestId: 'race_enc',
    });

    const [resAlunos, resCmd] = await Promise.all([
      Promise.allSettled(promessasAlunos),
      promessaEncerrar,
    ]);
    const confirmadas = resAlunos.filter((r) => r.status === 'fulfilled').length;
    const rejeitadas = resAlunos.filter((r) => r.status === 'rejected');
    for (const r of rejeitadas) {
      expect(r.reason?.status).toBe(409);
    }
    expect(resCmd.estado.sala.fase).toBe('feedback');

    const estadoFinal = (await service.estado(c.professor, codigo)).estado;
    expect(estadoFinal.respondentes).toHaveLength(confirmadas);
    const docsResp = await store.list(`aulaGamificadaSalas/${codigo}/respostas`);
    expect(docsResp).toHaveLength(confirmadas);
  }, 60000);
});
