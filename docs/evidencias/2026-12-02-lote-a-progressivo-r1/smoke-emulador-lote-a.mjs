import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/node_modules/vite/dist/node/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../..');
const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host || !/^(127\.0\.0\.1|localhost):\d+$/.test(host)) {
  throw new Error('Smoke permitido apenas no emulador local.');
}

const require = createRequire(path.join(root, 'frontend/package.json'));
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const server = await createServer({
  configFile: path.join(root, 'frontend/vitest.config.js'),
  server: { middlewareMode: true },
  appType: 'custom',
});

const app = initializeApp({ projectId: 'demo-rotina-progressivo' }, `smoke-lote-a-${Date.now()}`);
const db = getFirestore(app);

try {
  const { FirestoreStore } = await server.ssrLoadModule('/src/infraestrutura/aula-gamificada/FirestoreStore.js');
  const { RevisaoAutonomaService } = await server.ssrLoadModule('/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js');

  const store = new FirestoreStore(db);
  let seq = 0;
  const service = new RevisaoAutonomaService({ store, agora: () => 50_000, gerarId: () => `emu_${++seq}` });
  const ANA = { tipo: 'aluno', loginKey: 'e'.repeat(64) };

  await db.doc('professores/p1/turmas/data').set({
    turmas: [{ id: 't1', nome: 'Turma Emu', alunos: [{ id: 'a1', nome: 'Ana Emu' }] }],
  });
  await db.doc(`alunoLogin/${ANA.loginKey}/vinculos/p1`).set({
    professorUid: 'p1', turmaId: 't1', alunoId: 'a1', revogado: false,
  });

  const batch = db.batch();
  const add = (nivel, total) => {
    for (let i = 1; i <= total; i++) {
      const id = `em_${nivel}_${i}`;
      batch.set(db.doc(`aulaGamificadaDocentes/p1/questoes/${id}`), {
        id, professorId: 'p1', disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia',
        dificuldade: nivel, tipo: 'multipla_escolha', status: 'revisada', revisaoAutonomaLiberada: true,
        turmaIdsRevisaoAutonoma: ['t1'], revision: 1, enunciado: `Pergunta ${id}`,
        alternativas: [{ id: 'A', texto: 'Certa' }, { id: 'B', texto: 'Errada' }],
        respostaCorreta: 'A', explicacao: `Explicação ${id}`,
      });
    }
  };
  add('facil', 25);
  add('medio', 20);
  add('dificil', 20); // 65 no acervo (> 60)
  await batch.commit();

  const base = { professorId: 'p1', disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia' };

  // 1. Progressiva com 5 questões -> 2/2/1 (R2)
  const { sessao: s5 } = await service.criarSessao(ANA, {
    ...base, estrategia: 'progressiva', quantidade: 5, estrelasPorFase: 3, requestId: 'emu_5',
  });
  assert.deepEqual(s5.composicao, { facil: 2, medio: 2, dificil: 1, total: 5 });

  // 2. Progressiva com 60 questões (limite operacional com acervo 65)
  const { sessao: s60 } = await service.criarSessao(ANA, {
    ...base, estrategia: 'progressiva', quantidade: 60, estrelasPorFase: 3, novaTentativa: true, requestId: 'emu_60',
  });
  assert.equal(s60.total, 60);
  assert.equal(s60.totalFases, 15);

  // 3. Schema 1 concluída com erros + repetirSessaoId + usarTodas:true -> não grava vazia e retoma
  let leg = (await service.criarSessao(ANA, {
    ...base, dificuldade: 'facil', quantidade: 2, novaTentativa: true, requestId: 'emu_leg',
  })).sessao;
  for (let i = 0; i < 2; i++) {
    leg = (await service.responder(ANA, leg.id, { questaoId: leg.questao.id, alternativaId: 'B', expectedRevision: leg.revision, requestId: `r${i}` })).sessao;
    leg = (await service.avancar(ANA, leg.id, { expectedRevision: leg.revision, requestId: `a${i}` })).sessao;
  }
  const { sessao: rep } = await service.criarSessao(ANA, {
    ...base, dificuldade: 'facil', usarTodas: true, repetirSessaoId: leg.id, requestId: 'emu_leg_rep',
  });
  assert.equal(rep.total, 2);
  const retomada = await service.obterSessao(ANA, rep.id);
  assert.equal(retomada.sessao.total, 2);

  console.log(JSON.stringify({
    emulador: 'demo-rotina-progressivo',
    ok: true,
    s5: s5.composicao,
    s60: { total: s60.total, totalFases: s60.totalFases },
    r1Reforco: { total: rep.total, retomadaId: retomada.sessao.id },
  }));
} finally {
  await db.terminate();
  await deleteApp(app);
  await server.close();
}
