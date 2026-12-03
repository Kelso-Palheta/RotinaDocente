// @vitest-environment node
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import { FirestoreStore } from '@/infraestrutura/aula-gamificada/FirestoreStore';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';

const host = process.env.FIRESTORE_EMULATOR_HOST;
const local = Boolean(host && /^(127\.0\.0\.1|localhost):\d+$/.test(host));
if (host && !local) throw new Error('Teste permitido apenas em emulador local explícito.');
const require = createRequire(new URL('../../frontend/package.json', import.meta.url));

let app;
afterAll(async () => {
  if (app) await require('firebase-admin/app').deleteApp(app);
});

describe.skipIf(!local)('Lote B R3 — Fencing (M-R5) e Idempotência (M-R11) no Firestore Emulator real', () => {
  it('prova posse por tentativa e 409 após edição da fonte diretamente no FirestoreStore real', async () => {
    const { initializeApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    app = initializeApp({ projectId: 'demo-rotina-multijogo-r3' }, `emu-r3-${Date.now()}`);
    const db = getFirestore(app);
    const store = new FirestoreStore(db);

    const professor = { tipo: 'professor', uid: 'prof-emu-r3' };
    let clock = 50_000;
    let seq = 0;
    const agora = () => clock;
    const gerarId = () => `id_r3_${++seq}`;

    const aulaSvc = new AulaGamificadaService({ store, agora, gerarId });
    const { questao } = await aulaSvc.salvarQuestao(professor, {
      requestId: 'emu-r3-save-1',
      questao: {
        tipo: 'multipla_escolha',
        dificuldade: 'facil',
        disciplina: 'Ciências',
        anoEscolar: '7º ano EF',
        conteudo: 'Ecologia',
        enunciado: 'Quais seres produzem o próprio alimento na cadeia alimentar?',
        alternativas: [
          { id: 'A', texto: 'Produtores' },
          { id: 'B', texto: 'Consumidores primários' },
          { id: 'C', texto: 'Consumidores secundários' },
          { id: 'D', texto: 'Decompositores' },
        ],
        respostaCorreta: 'A',
        explicacao: 'Produtores sintetizam matéria orgânica.',
      },
    });

    const resolvers = [];
    const ia = {
      gerarVariantesAgrupadas: vi.fn(
        () => new Promise((resolve) => resolvers.push(resolve))
      ),
    };
    const payloadPares = (texto) => ({
      pares: {
        enunciado: texto,
        pares: [
          { esquerda: 'Algas', direita: 'Produtores' },
          { esquerda: 'Peixes', direita: 'Consumidores' },
        ],
      },
    });

    const pedido = {
      questaoId: questao.id,
      formatos: ['pares'],
      requestId: 'emu-r3-op',
      configIA: { apiKey: 'chave-emu-r3-secreta' },
    };

    const instA = new AdaptacaoVariantesService({ store: new FirestoreStore(db), ia, agora });
    const promA = instA.prepararVariantes(professor, pedido);
    await vi.waitFor(() => expect(resolvers).toHaveLength(1));

    clock += 120_001;
    const instB = new AdaptacaoVariantesService({ store: new FirestoreStore(db), ia, agora });
    const promB = instB.prepararVariantes(professor, pedido);
    await vi.waitFor(() => expect(resolvers).toHaveLength(2));

    resolvers[1](payloadPares('Versão autorizada B no emulador'));
    const resB = await promB;
    expect(resB.questao.variantes.pares.dados.enunciado).toBe('Versão autorizada B no emulador');

    resolvers[0](payloadPares('Versão tardia A expirada'));
    const resA = await promA;
    expect(resA.descartadaPorExpiracao).toBe(true);

    const qSnap = await db.doc(`aulaGamificadaDocentes/${professor.uid}/questoes/${questao.id}`).get();
    expect(qSnap.data().variantes.pares.dados.enunciado).toBe('Versão autorizada B no emulador');
    expect(JSON.stringify(qSnap.data())).not.toContain('chave-emu-r3-secreta');

    // Replay legítimo antes de editar retorna replay:true
    const replayOk = await instB.prepararVariantes(professor, pedido);
    expect(replayOk.replay).toBe(true);

    // Após editar a questão no Firestore real, mesmo requestId deve retornar 409
    await aulaSvc.salvarQuestao(professor, {
      requestId: 'emu-r3-save-2',
      expectedRevision: qSnap.data().revision,
      questao: {
        ...qSnap.data(),
        respostaCorreta: 'B',
      },
    });
    await expect(instB.prepararVariantes(professor, pedido)).rejects.toMatchObject({ status: 409 });
  });
});
