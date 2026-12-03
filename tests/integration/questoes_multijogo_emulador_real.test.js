// @vitest-environment node
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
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

const sha256 = (txt) => createHash('sha256').update(txt).digest('hex');

describe.skipIf(!local)('Lote B R2 — Prova real no Emulador Firestore para os 9 jogos', () => {
  it('executa salvamento, deduplicação entre instâncias, aprovação versionada e partida real nos 9 jogos no Firestore Emulator', async () => {
    const { initializeApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    app = initializeApp({ projectId: 'demo-rotina-multijogo-r2' }, `emu-9j-${Date.now()}`);
    const db = getFirestore(app);
    const store = new FirestoreStore(db);

    const professor = { tipo: 'professor', uid: 'prof-emu-1' };
    const loginAl1 = sha256('aluno-emu-1');
    const loginAl2 = sha256('aluno-emu-2');
    const atorAl1 = { tipo: 'aluno', loginKey: loginAl1 };

    await db.doc(`professores/${professor.uid}/turmas/data`).set({
      turmas: [
        {
          id: 'turma-1',
          nome: '1º A',
          arquivada: false,
          alunos: [
            { id: 'al-1', nome: 'Ana' },
            { id: 'al-2', nome: 'Bruno' },
          ],
        },
      ],
    });
    await db.doc(`alunoLogin/${loginAl1}/vinculos/${professor.uid}`).set({
      professorUid: professor.uid,
      turmaId: 'turma-1',
      alunoId: 'al-1',
      revogado: false,
    });
    await db.doc(`alunoLogin/${loginAl2}/vinculos/${professor.uid}`).set({
      professorUid: professor.uid,
      turmaId: 'turma-1',
      alunoId: 'al-2',
      revogado: false,
    });

    let seqId = 0;
    let seqCod = 0;
    let clock = 1_000_000;
    const gerarId = () => `id_emu_${++seqId}`;
    const gerarCodigo = () => `EMU9J${++seqCod}`;
    const agora = () => (clock += 100);

    const aulaSvc = new AulaGamificadaService({
      store,
      agora,
      gerarId,
      gerarCodigo,
    });

    // 1. Salva questão com 4 alternativas e imagem no Firestore Emulator real
    const { questao } = await aulaSvc.salvarQuestao(professor, {
      requestId: 'emu-save-1',
      questao: {
        tipo: 'multipla_escolha',
        dificuldade: 'medio',
        disciplina: 'Biologia',
        anoEscolar: '1º ano EM',
        conteudo: 'Citologia',
        enunciado: 'Qual organela produz ATP na respiração celular?',
        imagem: { url: 'https://exemplo.edu/mitocondria.png', alt: 'Diagrama da mitocôndria' },
        alternativas: [
          { id: 'A', texto: 'Mitocôndria' },
          { id: 'B', texto: 'Ribossomo' },
          { id: 'C', texto: 'Lisossomo' },
          { id: 'D', texto: 'Peroxissomo' },
        ],
        respostaCorreta: 'A',
        explicacao: 'A mitocôndria realiza a fosforilação oxidativa.',
      },
    });

    // Verifica persistência real no Emulator, tamanho e não-duplicação de imagem nas variantes
    const docPersistido = (await db.doc(`aulaGamificadaDocentes/${professor.uid}/questoes/${questao.id}`).get()).data();
    const bytesDoc = Buffer.byteLength(JSON.stringify(docPersistido), 'utf8');
    expect(bytesDoc).toBeLessThan(15_000);
    expect(docPersistido.imagem?.url).toBe('https://exemplo.edu/mitocondria.png');

    // 2. Duas instâncias distintas de AdaptacaoVariantesService no MESMO FirestoreStore real -> 1 única chamada IA
    const ia = {
      gerarVariantesAgrupadas: vi.fn(async () => ({
        pares: {
          enunciado: 'Associe a organela à função.',
          pares: [
            { esquerda: 'Mitocôndria', direita: 'Produção de ATP' },
            { esquerda: 'Ribossomo', direita: 'Síntese proteica' },
            { esquerda: 'Lisossomo', direita: 'Digestão celular' },
          ],
          explicacao: 'Relação estrutura-função.',
        },
        ordenacao: {
          enunciado: 'Ordene os níveis biológicos.',
          criterioOrdenacao: 'Complexidade estrutural crescente',
          itens: [
            { texto: 'Organela', ordem: 1 },
            { texto: 'Célula', ordem: 2 },
            { texto: 'Tecido', ordem: 3 },
            { texto: 'Órgão', ordem: 4 },
          ],
          explicacao: 'Dos componentes internos aos órgãos.',
        },
      })),
    };

    const inst1 = new AdaptacaoVariantesService({ store, ia, agora, gerarId });
    const inst2 = new AdaptacaoVariantesService({ store, ia, agora, gerarId });
    const [res1, res2] = await Promise.all([
      inst1.prepararVariantes(professor, {
        questaoId: questao.id,
        formatos: ['pares', 'ordenacao'],
        configIA: { apiKey: 'chave-emu-nao-persistir' },
        requestId: 'req-emu-conc-1',
      }),
      inst2.prepararVariantes(professor, {
        questaoId: questao.id,
        formatos: ['pares', 'ordenacao'],
        configIA: { apiKey: 'chave-emu-nao-persistir' },
        requestId: 'req-emu-conc-1',
      }),
    ]);
    expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);
    const aposIA = (res1?.questao?.variantes?.pares?.dados ? res1 : res2).questao;
    expect(JSON.stringify(aposIA)).not.toContain('chave-emu-nao-persistir');

    // Divergência de payload com o mesmo requestId gera 409
    await expect(
      inst1.prepararVariantes(professor, {
        questaoId: questao.id,
        formatos: ['pares'],
        configIA: { apiKey: 'chave-emu-nao-persistir' },
        requestId: 'req-emu-conc-1',
      })
    ).rejects.toMatchObject({ status: 409 });

    // 3. Revisa a origem e exige versaoVariante na aprovação (sem versoesVariantes -> 409)
    const revOrig = await aulaSvc.revisarQuestao(professor, questao.id, {
      expectedRevision: aposIA.revision,
      requestId: 'emu-rev-orig',
    });
    await expect(
      inst1.aprovarVariantes(professor, questao.id, {
        formatos: ['pares', 'ordenacao'],
        expectedRevision: revOrig.questao.revision,
        requestId: 'emu-aprov-sem-ver',
      })
    ).rejects.toMatchObject({ status: 409 });

    const aprov = await inst1.aprovarVariantes(professor, questao.id, {
      formatos: ['pares', 'ordenacao'],
      versoesVariantes: {
        pares: revOrig.questao.variantes.pares.versaoVariante,
        ordenacao: revOrig.questao.variantes.ordenacao.versaoVariante,
      },
      expectedRevision: revOrig.questao.revision,
      requestId: 'emu-aprov-ok',
    });
    expect(aprov.questao.variantes.pares.aprovada).toBe(true);
    expect(aprov.questao.variantes.ordenacao.aprovada).toBe(true);

    // 4. Fluxo completo no Emulator para TODOS os 9 jogos
    const modalidades = [
      'quiz',
      'memoria',
      'associacao',
      'ordenacao',
      'equipes',
      'herois',
      'tabuleiro',
      'natacao',
      'acerte_perde',
    ];

    for (const modalidade of modalidades) {
      const { sala } = await aulaSvc.criarSala(professor, {
        titulo: `Emu ${modalidade}`,
        modalidade,
        turmaIds: ['turma-1'],
        questaoIds: [questao.id],
        tempoSegundos: 60,
        requestId: `emu_sala_${modalidade}`,
      });

      const ini = await aulaSvc.comandar(professor, sala.codigo, {
        acao: 'iniciar',
        rodada: 1,
        expectedRevision: sala.revision,
        requestId: `emu_ini_${modalidade}`,
      });

      await aulaSvc.entrar(atorAl1, sala.codigo, { requestId: `emu_ent_${modalidade}` });
      const estadoAl = (await aulaSvc.estado(atorAl1, sala.codigo)).estado;
      const qPublica = estadoAl.rodada.questao;
      expect(qPublica).toBeTruthy();
      expect(estadoAl.rodada.gabarito).toBeUndefined();
      expect(qPublica.respostaCorreta).toBeUndefined();

      if (modalidade === 'memoria') {
        const paresOrig = aprov.questao.variantes.pares.dados.pares;
        let step = 0;
        for (const par of paresOrig) {
          await aulaSvc.responder(atorAl1, sala.codigo, {
            rodada: 1,
            requestId: `emu_mem_${modalidade}_${++step}`,
            resposta: { virarId: par.esquerda.id },
          });
          await aulaSvc.responder(atorAl1, sala.codigo, {
            rodada: 1,
            requestId: `emu_mem_${modalidade}_${++step}`,
            resposta: { virarId: par.direita.id },
          });
        }
      } else {
        let resposta;
        if (['quiz', 'equipes', 'herois', 'tabuleiro', 'natacao', 'acerte_perde'].includes(modalidade)) {
          expect(qPublica.alternativas).toHaveLength(4);
          const altCorreta = qPublica.alternativas.find((a) => a.texto === 'Mitocôndria');
          resposta = { alternativaId: altCorreta.id };
        } else if (modalidade === 'associacao') {
          const paresOrig = aprov.questao.variantes.pares.dados.pares;
          resposta = {
            pares: paresOrig.map((p) => ({
              esquerdaId: p.esquerda.id,
              direitaId: p.direita.id,
            })),
          };
        } else {
          resposta = {
            ordem: aprov.questao.variantes.ordenacao.dados.respostaCorreta,
          };
        }

        const rec = await aulaSvc.responder(atorAl1, sala.codigo, {
          rodada: 1,
          requestId: `emu_resp_${modalidade}`,
          resposta,
        });
        expect(rec).toBeTruthy();
      }

      const enc = await aulaSvc.comandar(professor, sala.codigo, {
        acao: 'encerrar_rodada',
        rodada: 1,
        expectedRevision: ini.estado.sala.revision,
        requestId: `emu_enc_${modalidade}`,
      });
      const rev = await aulaSvc.comandar(professor, sala.codigo, {
        acao: 'revelar',
        rodada: 1,
        expectedRevision: enc.estado.sala.revision,
        requestId: `emu_rev_${modalidade}`,
      });
      expect(rev.estado.rodada.gabarito).toBeDefined();
      const rnk = await aulaSvc.comandar(professor, sala.codigo, {
        acao: 'ranking',
        rodada: 1,
        expectedRevision: rev.estado.sala.revision,
        requestId: `emu_rnk_${modalidade}`,
      });
      const placar = rnk.estado.ranking?.[0]?.pontos ?? 0;
      expect(placar).toBeGreaterThan(0);
    }
  }, 30_000);
});
