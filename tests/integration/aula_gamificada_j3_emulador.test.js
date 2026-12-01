// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { FirestoreStore } from '@/infraestrutura/aula-gamificada/FirestoreStore';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';

const host = process.env.FIRESTORE_EMULATOR_HOST;
const local = Boolean(host) && /^(127\.0\.0\.1|localhost):\d+$/.test(host);
if (host && !local) throw new Error('Teste permitido apenas em emulador local explícito.');
const require = createRequire(new URL('../../frontend/package.json', import.meta.url));
let app;

afterAll(async () => {
  if (app) await require('firebase-admin/app').deleteApp(app);
});

describe.skipIf(!local)('R2-J3 — contrato real do SDK Firestore em emulador', () => {
  it('executa ao_vivo -> remota -> encerrar -> nova_versao ao_vivo sem violar leituras/escritas', async () => {
    const { initializeApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    app = initializeApp({ projectId: 'demo-rotina-r2-j3' }, `r2-j3-${Date.now()}`);
    const db = getFirestore(app);
    const prof = { tipo: 'professor', uid: 'prof' };
    const aluno = { tipo: 'aluno', loginKey: 'a'.repeat(64) };
    const batch = db.batch();
    batch.set(db.doc('professores/prof/turmas/data'), {
      turmas: [{ id: 't1', anoLetivo: 2026, alunos: [{ id: 'a1', nome: 'Ana' }], bimestres: { 1: { atividades: [], notas: {} } } }],
    });
    batch.set(db.doc(`alunoLogin/${aluno.loginKey}/vinculos/prof`), {
      professorUid: 'prof',
      turmaId: 't1',
      alunoId: 'a1',
      revogado: false,
    });
    for (const q of ['q1', 'q2']) {
      batch.set(db.doc(`aulaGamificadaDocentes/prof/questoes/${q}`), {
        id: q,
        professorId: 'prof',
        status: 'revisada',
        revision: 1,
        disciplina: 'Ciências',
        anoEscolar: '1º ano',
        conteudo: 'Ecologia',
        tipo: 'multipla_escolha',
        dificuldade: 'medio',
        enunciado: `Questão ${q}?`,
        alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }],
        respostaCorreta: 'A',
        explicacao: 'Ok',
      });
    }
    await batch.commit();

    let seq = 0;
    const store = new FirestoreStore(db);
    const svc = new AulaGamificadaService({ store, agora: () => 1000, gerarCodigo: () => `EMJ${++seq}AAA`, gerarId: () => `id${++seq}` });
    const cfg = {
      titulo: 'Emulador J3',
      modalidade: 'quiz',
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      finalidade: 'avaliativa',
      avaliacao: { tituloAtividade: 'Prova', disciplina: 'Ciências', bimestre: 1, anoLetivo: '2026', valorMaximo: 10 },
    };

    const { sala } = await svc.criarSala(prof, { ...cfg, modoAplicacao: 'ao_vivo', requestId: 'em1' });
    await svc.estado(prof, sala.codigo);
    const rem = await svc.editarSala(prof, sala.codigo, { ...cfg, modoAplicacao: 'remota', prazoEmMs: 5000, expectedRevision: 1, requestId: 'em2' });
    expect((await store.get(`aulaGamificadaSalas/${sala.codigo}`)).versaoLeitura).toBeUndefined();
    expect(await store.get(`aulaGamificadaSalas/${sala.codigo}/projecoes/agregados`)).toBeNull();

    await svc.comandar(prof, sala.codigo, { acao: 'encerrar_sala', rodada: 1, expectedRevision: rem.sala.revision, requestId: 'em3' });
    const nv = await svc.editarSala(prof, sala.codigo, { ...cfg, questaoIds: ['q2'], modoAplicacao: 'ao_vivo', expectedRevision: rem.sala.revision + 1, confirmarNovaVersao: true, requestId: 'em4' });

    expect(nv.modoEdicao).toBe('nova_versao');
    expect((await store.get(`aulaGamificadaSalas/${nv.sala.codigo}`)).versaoLeitura).toBe(1);
    expect((await svc.estado(aluno, nv.sala.codigo)).estado.sala.modoAplicacao).toBe('ao_vivo');
  }, 20000);
});
