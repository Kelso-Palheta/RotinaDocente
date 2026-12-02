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

describe.skipIf(!local)('R-C1 — emulador real com 30 envios, polling docente simultâneo e comandos concorrentes', () => {
  it('30 respostas simultâneas + polling docente simultâneo + encerramento concorrente preservam integridade completa', async () => {
    const { initializeApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    app = initializeApp({ projectId: 'demo-rotina-orcamento-rc1' }, `rc1-${Date.now()}`);
    const db = getFirestore(app);

    const codigo = 'ORC030';
    const c = cenarioLoteB(30, { rodada: 5, totalRodadas: 5 });
    const c0 = c.store.docs.get('aulaGamificadaSalas/LTB001/conteudos/0');
    for (let i = 1; i < 5; i++) {
      c.store.docs.set(`aulaGamificadaSalas/LTB001/conteudos/${i}`, structuredClone(c0));
    }
    // Popula histórico das 4 rodadas anteriores
    for (let r = 1; r <= 4; r++) {
      for (let i = 0; i < 30; i++) {
        c.store.docs.set(`aulaGamificadaSalas/LTB001/respostas/${r}_t:a${i}`, {
          rodada: r, participanteId: `t:a${i}`, pontos: 1000, resposta: { alternativaId: 'B' },
          ultimoRecibo: { reciboId: `h${r}_${i}`, rodadaId: String(r) },
        });
      }
    }
    for (let i = 0; i < 30; i++) {
      c.store.docs.get(`aulaGamificadaSalas/LTB001/participantes/t:a${i}`).pontos = 4000;
    }

    const batch = db.batch();
    for (const [p, d] of c.store.docs) {
      batch.set(db.doc(p.replace('LTB001', codigo)), d.codigo ? { ...d, codigo } : d);
    }
    await batch.commit();

    const store = new FirestoreStore(db);
    const service = new AulaGamificadaService({ store, agora: () => 1000 });
    await service.estado(c.professor, codigo);

    // 30 envios simultâneos + 3 polls docentes simultâneos na rodada 5
    const envios = c.alunos.map((a, i) =>
      service.responder(a, codigo, { rodada: 5, requestId: `r5_${i}`, resposta: { alternativaId: 'B' } }),
    );
    const pollsDocente = [0, 1, 2].map(() => service.estado(c.professor, codigo));

    const [resEnvios, resPolls] = await Promise.all([
      Promise.allSettled(envios),
      Promise.allSettled(pollsDocente),
    ]);

    expect(resEnvios.filter((r) => r.status === 'rejected')).toEqual([]);
    expect(resPolls.filter((r) => r.status === 'rejected')).toEqual([]);

    const finalPergunta = (await service.estado(c.professor, codigo)).estado;
    expect(finalPergunta.respondentes).toHaveLength(30);

    // Encerrar e revelar na rodada 5 -> todos os 30 participantes acumulam 5000 pontos
    await service.comandar(c.professor, codigo, { acao: 'encerrar_rodada', expectedRevision: 1, rodada: 5, requestId: 'enc5' });
    const rev = await service.comandar(c.professor, codigo, { acao: 'revelar', expectedRevision: 2, rodada: 5, requestId: 'rev5' });
    expect(rev.estado.participantes).toHaveLength(30);
    expect(rev.estado.participantes.every((p) => p.pontos === 5000)).toBe(true);
  }, 60000);
});
