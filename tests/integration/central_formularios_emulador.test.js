// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { FirestoreFormulariosStore, destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';

const host = process.env.FIRESTORE_EMULATOR_HOST;
const local = Boolean(host && /^(127\.0\.0\.1|localhost):\d+$/.test(host));
if (host && !local) throw new Error('Teste permitido apenas em emulador local explícito.');
const require = createRequire(new URL('../../frontend/package.json', import.meta.url));

let app;

afterAll(async () => {
  if (app) await require('firebase-admin/app').deleteApp(app);
});

describe.skipIf(!local)('CF-08 e CF-14: Concorrência real e Rules no Emulador Firestore', () => {
  it('CF-08: 30 envios simultâneos, replay concorrente e encerramento concorrente preservam estado canônico', async () => {
    const { initializeApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    const projectId = process.env.GCLOUD_PROJECT || 'demo-rotina-central';
    app = initializeApp({ projectId }, `cf-emu-${Date.now()}`);
    const db = getFirestore(app);

    const agora = 1_700_000_000_000;
    const alunos = Array.from({ length: 30 }, (_, i) => ({
      id: `al-${i + 1}`,
      nome: `Aluno ${i + 1}`,
    }));
    await db.doc('professores/prof-1/turmas/data').set({
      turmas: [{ id: 't-1', nome: '1º A', arquivada: false, alunos }],
    });

    const loginKeys = alunos.map((_, i) => String(i + 1).padStart(64, 'a'));
    const batch = db.batch();
    alunos.forEach((a, i) => {
      batch.set(db.doc(`alunoLogin/${loginKeys[i]}/vinculos/prof-1`), {
        professorUid: 'prof-1',
        turmaId: 't-1',
        alunoId: a.id,
      });
    });
    await batch.commit();

    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const apSvc = new AplicacoesService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });

    const form = await formSvc.criar({ tipo: 'professor', uid: 'prof-1' }, { modeloId: 'jogos_estudantes_v1' });
    const { aplicacao, versao } = await formSvc.publicar({ tipo: 'professor', uid: 'prof-1' }, form.id, {
      expectedRevision: 1,
      turmaId: 't-1',
      destinatarioIds: alunos.map((a) => a.id),
      prazoEmMs: agora + 86_400_000,
      requestId: 'pub-emu-30',
    });

    const respostas = {
      b_formas: ['esporte'],
      b_engajamento: 4,
      b_empenho: 4,
      b_combinados: 4,
      b_organizacao: 4,
      b_equipe: 4,
      b_respeito: 4,
      b_esportivo: 4,
      b_turma: 4,
      b_auto_reflexao: 'Participação ativa no emulador.',
    };

    // 30 envios simultâneos
    const envios = await Promise.allSettled(
      loginKeys.map((lk, i) =>
        alunoSvc.enviarResposta({ tipo: 'aluno', loginKey: lk }, aplicacao.id, {
          versaoId: versao.versaoId,
          respostas,
          requestId: `env-emu-${i}`,
        })
      )
    );
    expect(envios.every((r) => r.status === 'fulfilled')).toBe(true);

    // Replay concorrente do mesmo aluno com mesmo requestId
    const replays = await Promise.allSettled([
      alunoSvc.enviarResposta({ tipo: 'aluno', loginKey: loginKeys[0] }, aplicacao.id, {
        versaoId: versao.versaoId,
        respostas,
        requestId: 'env-emu-0',
      }),
      alunoSvc.enviarResposta({ tipo: 'aluno', loginKey: loginKeys[0] }, aplicacao.id, {
        versaoId: versao.versaoId,
        respostas,
        requestId: 'env-emu-0',
      }),
    ]);
    expect(replays.every((r) => r.status === 'fulfilled')).toBe(true);
    expect(replays[0].value.recibo.reciboId).toBe(envios[0].value.recibo.reciboId);
    expect(replays[1].value.recibo.reciboId).toBe(envios[0].value.recibo.reciboId);

    const acomp = await apSvc.obterAcompanhamento({ tipo: 'professor', uid: 'prof-1' }, aplicacao.id);
    expect(acomp.contagens.recebidos).toBe(30);
    expect(acomp.contagens.pendentes).toBe(0);

    // Concorrência encerramento vs novo envio em segunda aplicação
    const { aplicacao: ap2, versao: v2 } = await formSvc.publicar(
      { tipo: 'professor', uid: 'prof-1' },
      form.id,
      {
        expectedRevision: 1,
        turmaId: 't-1',
        destinatarioIds: ['al-1'],
        prazoEmMs: agora + 86_400_000,
        requestId: 'pub-emu-conc',
      }
    );

    const [resEnc, resEnv] = await Promise.allSettled([
      apSvc.encerrar({ tipo: 'professor', uid: 'prof-1' }, ap2.id, {
        expectedRevision: 1,
        requestId: 'enc-emu',
      }),
      alunoSvc.enviarResposta({ tipo: 'aluno', loginKey: loginKeys[0] }, ap2.id, {
        versaoId: v2.versaoId,
        respostas,
        requestId: 'env-conc-1',
      }),
    ]);
    expect(resEnc.status).toBe('fulfilled');

    const dest1 = destIdCanonico('prof-1', 't-1', 'al-1');
    const respSalva = (await db.doc(`aplicacoesFormularios/${ap2.id}/respostas/${dest1}`).get()).exists;
    if (resEnv.status === 'fulfilled') {
      expect(respSalva).toBe(true);
    } else {
      expect(resEnv.reason?.status).toBe(409);
      expect(respSalva).toBe(false);
    }
  });

  it('CF-14: SDK cliente não acessa formulariosPedagogicos nem aplicacoesFormularios, mesmo proprietário', async () => {
    const projectId = process.env.GCLOUD_PROJECT || 'demo-rotina-central';
    const base = `http://${host}/v1/projects/${projectId}/databases/(default)/documents`;
    const fakeAuthProf = JSON.stringify({ uid: 'prof-1', sub: 'prof-1' });
    const fakeJwt = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(fakeAuthProf).toString('base64url')}.`;

    const leituraForm = await fetch(`${base}/formulariosPedagogicos/f-qualquer`, {
      headers: { Authorization: `Bearer ${fakeJwt}` },
    });
    expect(leituraForm.status).toBe(403);

    const escritaForm = await fetch(`${base}/formulariosPedagogicos/f-qualquer`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${fakeJwt}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: { ownerUid: { stringValue: 'prof-1' } } }),
    });
    expect(escritaForm.status).toBe(403);

    const leituraAp = await fetch(`${base}/aplicacoesFormularios/ap-qualquer`, {
      headers: { Authorization: `Bearer ${fakeJwt}` },
    });
    expect(leituraAp.status).toBe(403);
  });
});
