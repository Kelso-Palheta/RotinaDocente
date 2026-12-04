// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { EnvioNotasDiarioService } from '@/aplicacao/formularios/EnvioNotasDiarioService';
import { EnvioDiarioRepository } from '@/infraestrutura/formularios/EnvioDiarioRepository';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';
import { configurarNota } from '@/dominio/formularios/nota';

const host = process.env.FIRESTORE_EMULATOR_HOST;
const local = Boolean(host && /^(127\.0\.0\.1|localhost):\d+$/.test(host));
if (host && !local)
  throw new Error('Teste permitido apenas no emulador local explícito.');
const require = createRequire(
  new URL('../../frontend/package.json', import.meta.url),
);
let app;
afterAll(async () => {
  if (app) await require('firebase-admin/app').deleteApp(app);
});

describe.skipIf(!local)(
  'ED-09/ED-10: transação Admin real e isolamento Rules',
  () => {
    it('concorrência, replay, fonte alterada, coluna reutilizada e desfazer mantêm um único efeito', async () => {
      const projectId = process.env.GCLOUD_PROJECT || 'demo-rotina-envio';
      app = require('firebase-admin/app').initializeApp(
        { projectId },
        `ed-${Date.now()}`,
      );
      const db = require('firebase-admin/firestore').getFirestore(app);
      const versao = criarModeloJogosEstudantes(),
        uid = 'prof-envio',
        apId = 'ap-envio',
        turmaId = 'turma-envio';
      const ator = { tipo: 'professor', uid },
        diaryPath = `professores/${uid}/turmas/data`,
        apPath = `aplicacoesFormularios/${apId}`;
      const alunos = [
        { id: 'al-1', nome: 'Pessoa privada de teste' },
        { id: 'al-2', nome: 'Outra pessoa de teste' },
      ];
      const resposta = {
        versaoId: 'v-envio',
        respostas: {
          b_empenho: 5,
          b_combinados: 5,
          b_organizacao: 5,
          b_equipe: 5,
          b_respeito: 5,
          b_esportivo: 5,
          b_engajamento: 5,
          b_auto_reflexao: 'REFLEXAO_PRIVADA',
        },
      };
      const bimestre = {
        config: {
          simuladoMaxLanca: 10,
          simuladoMaxFinal: 4,
          atividadesMaxFinal: 6,
        },
        atividades: [{ id: 'a', nome: 'Atividade', max: 2 }],
        notas: { 'al-1': { simulado: 0 }, 'al-2': {} },
      };
      await db
        .doc(apPath)
        .set({
          id: apId,
          ownerUid: uid,
          turmaId,
          formId: 'f-envio',
          versaoId: 'v-envio',
          calculoNota: { ...configurarNota(versao, 10), revisao: 1 },
        });
      await db
        .doc('formulariosPedagogicos/f-envio/versoes/v-envio')
        .set(versao);
      await db.doc(diaryPath).set({
        revision: 1,
        turmas: [
          {
            id: turmaId,
            nome: '103',
            anoLetivo: 2026,
            alunos,
            bimestres: { 1: bimestre, 2: bimestre },
          },
          { id: 'outra', alunos: [], bimestres: {} },
        ],
      });
      for (const a of alunos) {
        const dest = destIdCanonico(uid, turmaId, a.id);
        await db
          .doc(`${apPath}/destinatarios/${dest}`)
          .set({ destId: dest, alunoId: a.id, enviadoEmMs: 1 });
        await db.doc(`${apPath}/respostas/${dest}`).set(resposta);
      }
      const portalPath = 'notas_publicadas/portal-envio';
      await db.doc(portalPath).set({ sentinela: 'PORTAL_INALTERADO' });
      const service = new EnvioNotasDiarioService({
        repository: new EnvioDiarioRepository({ db }),
      });
      const entrada = {
        anoLetivo: 2026,
        bimestre: '1',
        destino: { tipo: 'nova', nome: 'Autoavaliação', max: 2 },
        alunoIds: ['al-1'],
        substituirAlunoIds: [],
      };
      const p = await service.previa(ator, apId, entrada);
      const resultados = await Promise.all(
        ['req-a', 'req-b', 'req-c'].map((requestId) =>
          service.confirmar(ator, apId, {
            planoId: p.planoId,
            hash: p.hash,
            requestId,
          }),
        ),
      );
      expect(resultados.filter((r) => !r.replay)).toHaveLength(1);
      expect(new Set(resultados.map((r) => r.recibo.id)).size).toBe(1);
      const apos = await db.doc(diaryPath).get();
      expect(apos.data().revision).toBe(2);
      expect(apos.data().turmas[0].bimestres['2']).toEqual(bimestre);
      expect(apos.data().turmas[1]).toEqual({
        id: 'outra',
        alunos: [],
        bimestres: {},
      });
      await service.confirmar(ator, apId, {
        planoId: p.planoId,
        hash: p.hash,
        requestId: 'retry',
      });
      expect(
        (await db.doc(diaryPath).get()).updateTime.isEqual(apos.updateTime),
      ).toBe(true);
      // Exceção após preparar todos os writes da transação real: nada deve ser commitado.
      const falhaPlano = await service.previa(ator, apId, {
        ...entrada,
        destino: { tipo: 'existente', atividadeId: 'a' },
        alunoIds: ['al-2'],
      });
      const repoFalha = new EnvioDiarioRepository({ db });
      repoFalha.transaction = (fn) =>
        db.runTransaction(async (tx) => {
          await fn(tx);
          throw new Error('FALHA_COMMIT_SINTETICA');
        });
      const serviceFalha = new EnvioNotasDiarioService({
        repository: repoFalha,
      });
      const antesFalha = await db.doc(diaryPath).get();
      await expect(
        serviceFalha.confirmar(ator, apId, {
          planoId: falhaPlano.planoId,
          hash: falhaPlano.hash,
          requestId: 'falha-commit',
        }),
      ).rejects.toThrow('FALHA_COMMIT_SINTETICA');
      expect(
        (await db.doc(diaryPath).get()).updateTime.isEqual(
          antesFalha.updateTime,
        ),
      ).toBe(true);
      expect(
        (
          await db
            .doc(`professores/${uid}/enviosFormulariosDiario/falha-commit`)
            .get()
        ).exists,
      ).toBe(false);
      expect(
        (
          await db
            .doc(
              `professores/${uid}/previasFormulariosDiario/${falhaPlano.planoId}`,
            )
            .get()
        ).data().consumidoPor,
      ).toBeUndefined();
      const q = await service.previa(ator, apId, {
        ...entrada,
        alunoIds: ['al-2'],
      });
      expect(q.destino.campo).toBe(p.destino.campo);
      await service.confirmar(ator, apId, {
        planoId: q.planoId,
        hash: q.hash,
        requestId: 'lote-2',
      });
      expect(
        (await db.doc(diaryPath).get()).data().turmas[0].bimestres['1']
          .atividades,
      ).toHaveLength(2);
      const undo = await service.previaDesfazer(ator, apId, {
        envioId: resultados[0].recibo.id,
      });
      expect(undo.linhas[0]).toMatchObject({
        notaAtual: 2,
        notaNova: null,
        acao: 'remover',
      });
      await service.confirmar(ator, apId, {
        planoId: undo.planoId,
        hash: undo.hash,
        requestId: 'undo',
      });
      const estado = (await db.doc(diaryPath).get()).data();
      expect(estado.turmas[0].bimestres['1'].atividades).toHaveLength(2);
      expect(
        estado.turmas[0].bimestres['1'].notas['al-2'][p.destino.campo],
      ).toBe(2);
      const sourcePath = `${apPath}/respostas/${destIdCanonico(uid, turmaId, 'al-1')}`;
      expect((await db.doc(sourcePath).get()).data()).toEqual(resposta);
      expect((await db.doc(portalPath).get()).data()).toEqual({
        sentinela: 'PORTAL_INALTERADO',
      });
      const existente = await service.previa(ator, apId, {
        ...entrada,
        destino: { tipo: 'existente', atividadeId: 'a' },
      });
      await db
        .doc(`${apPath}/destinatarios/${destIdCanonico(uid, turmaId, 'al-1')}`)
        .update({ revogado: true });
      const ultima = await db.doc(diaryPath).get();
      await expect(
        service.confirmar(ator, apId, {
          planoId: existente.planoId,
          hash: existente.hash,
          requestId: 'revogado',
        }),
      ).rejects.toMatchObject({ status: 409 });
      expect(
        (await db.doc(diaryPath).get()).updateTime.isEqual(ultima.updateTime),
      ).toBe(true);
      await expect(
        service.previa(
          { tipo: 'professor', uid: 'outra-conta' },
          apId,
          entrada,
        ),
      ).rejects.toMatchObject({ status: 403 });
      const planos = (
        await db.collection(`professores/${uid}/previasFormulariosDiario`).get()
      ).docs.map((d) => d.data());
      const recibos = (
        await db.collection(`professores/${uid}/enviosFormulariosDiario`).get()
      ).docs.map((d) => d.data());
      const duravel = JSON.stringify({ planos, recibos });
      expect(duravel).not.toContain('Pessoa privada de teste');
      expect(duravel).not.toContain('REFLEXAO_PRIVADA');
    }, 30000);

    it('REST autenticado permite dados próprios e Rules bloqueiam planos/recibos e outra conta', async () => {
      const projectId = process.env.GCLOUD_PROJECT || 'demo-rotina-envio';
      const base = `http://${host}/v1/projects/${projectId}/databases/(default)/documents`;
      const token = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ uid: 'prof-envio', sub: 'prof-envio' })).toString('base64url')}.`;
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
      const fields = JSON.stringify({
        fields: { sentinela: { stringValue: 'permitido' } },
      });
      const permitido = `${base}/professores/prof-envio/preferencias/controle`;
      expect(
        (await fetch(permitido, { method: 'PATCH', headers, body: fields }))
          .status,
      ).toBe(200);
      expect((await fetch(permitido, { headers })).status).toBe(200);
      expect(
        (
          await fetch(`${base}/professores/outra-conta/preferencias/controle`, {
            headers,
          })
        ).status,
      ).toBe(403);
      expect(
        (
          await fetch(`${base}/professores/outra-conta/preferencias/controle`, {
            method: 'PATCH',
            headers,
            body: fields,
          })
        ).status,
      ).toBe(403);
      for (const collection of [
        'previasFormulariosDiario',
        'enviosFormulariosDiario',
      ]) {
        const url = `${base}/professores/prof-envio/${collection}/qualquer`;
        expect(
          (await fetch(url, { headers: { Authorization: `Bearer ${token}` } }))
            .status,
        ).toBe(403);
        expect(
          (
            await fetch(url, {
              method: 'PATCH',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                fields: { ownerUid: { stringValue: 'prof-envio' } },
              }),
            })
          ).status,
        ).toBe(403);
      }
    });
  },
);
