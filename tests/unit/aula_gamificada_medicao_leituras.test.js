import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';

function classificarCaminho(path) {
  if (path.startsWith('alunoLogin/') || path.includes('/turmas/data') || path.startsWith('users/') || /^professores\/[^/]+$/.test(path)) {
    return 'autorizacao';
  }
  if (/^aulaGamificadaSalas\/[^/]+\/projecoes\//.test(path)) return 'projecoes';
  if (/^aulaGamificadaSalas\/[^/]+\/respostas\/[^/]+$/.test(path)) return 'recibos';
  if (/^aulaGamificadaSalas\/[^/]+\/participantes\/[^/]+$/.test(path)) {
    return 'autorizacao';
  }
  if (/^aulaGamificadaSalas\/[^/]+$/.test(path)) {
    return 'sala';
  }
  if (/^aulaGamificadaSalas\/[^/]+\/conteudos\//.test(path)) {
    return 'conteudo';
  }
  if (/^aulaGamificadaSalas\/[^/]+\/participantes$/.test(path)) {
    return 'participantes';
  }
  if (/^aulaGamificadaSalas\/[^/]+\/respostas$/.test(path)) {
    return 'respostas';
  }
  return 'outros';
}

class StoreContadorFirestore {
  constructor() {
    this.docs = new Map();
    this.fila = Promise.resolve();
    this.zerarContagem();
  }

  zerarContagem() {
    this.leituras = {
      totalDocumentos: 0,
      chamadasGet: 0,
      chamadasList: 0,
      autenticacaoFirestore: 0,
      autorizacao: 0,
      sala: 0,
      conteudo: 0,
      participantes: 0,
      respostas: 0,
      outros: 0,
      projecoes: 0,
      recibos: 0,
      escritas: 0,
    };
  }

  registrarLeitura(categoria, documentos) {
    this.leituras.totalDocumentos += documentos;
    this.leituras[categoria] += documentos;
  }

  async get(path) {
    this.leituras.chamadasGet += 1;
    this.registrarLeitura(classificarCaminho(path), 1);
    return structuredClone(this.docs.get(path) ?? null);
  }

  listar(docs, path, filtros = []) {
    const prefixo = `${path}/`;
    return [...docs]
      .filter(
        ([p, d]) =>
          p.startsWith(prefixo) &&
          !p.slice(prefixo.length).includes('/') &&
          filtros.every(([campo, op, valor]) => op === '==' && d[campo] === valor),
      )
      .map(([p, d]) => ({ ...structuredClone(d), id: p.slice(prefixo.length) }));
  }

  async list(path, filtros = []) {
    this.leituras.chamadasList += 1;
    const itens = this.listar(this.docs, path, filtros);
    // Cobrança Firestore: mínimo 1 leitura mesmo em consulta vazia; N leituras para N documentos retornados.
    this.registrarLeitura(classificarCaminho(path), Math.max(1, itens.length));
    return itens;
  }

  async set(path, data) {
    this.leituras.escritas += 1;
    this.docs.set(path, structuredClone(data));
  }

  transaction(fn) {
    const job = this.fila.then(async () => {
      const docs = new Map(this.docs);
      const tx = {
        get: async (p) => {
          this.leituras.chamadasGet += 1;
          this.registrarLeitura(classificarCaminho(p), 1);
          return structuredClone(docs.get(p) ?? null);
        },
        list: async (p, f = []) => {
          this.leituras.chamadasList += 1;
          const itens = this.listar(docs, p, f);
          this.registrarLeitura(classificarCaminho(p), Math.max(1, itens.length));
          return itens;
        },
        set: (p, d) => { this.leituras.escritas += 1; docs.set(p, structuredClone(d)); },
        create: (p, d) => {
          if (docs.has(p)) throw Object.assign(new Error('Existe'), { status: 409 });
          this.leituras.escritas += 1;
          docs.set(p, structuredClone(d));
        },
        delete: (p) => docs.delete(p),
      };
      const resultado = await fn(tx);
      this.docs = docs;
      return resultado;
    });
    this.fila = job.catch(() => {});
    return job;
  }
}

async function montarCenario(totalAlunos, totalRodadas = 5) {
  const store = new StoreContadorFirestore();
  let seq = 0;
  let tempo = 1_000_000;
  const service = new AulaGamificadaService({
    store,
    agora: () => (tempo += 100),
    gerarId: () => `id_${++seq}`,
    gerarCodigo: () => 'MED2026A',
  });
  const docente = { tipo: 'professor', uid: 'prof-1' };
  const alunos = Array.from({ length: totalAlunos }, (_, i) => ({
    id: `al-${i + 1}`,
    nome: `Estudante ${i + 1}`,
    loginKey: String(i + 1).padStart(64, '0'),
  }));

  await store.set('professores/prof-1/turmas/data', {
    turmas: [
      {
        id: 't-1',
        nome: 'Turma Medição',
        alunos: alunos.map((a) => ({ id: a.id, nome: a.nome })),
      },
    ],
  });
  for (const a of alunos) {
    await store.set(`alunoLogin/${a.loginKey}/vinculos/prof-1`, {
      professorUid: 'prof-1',
      turmaId: 't-1',
      alunoId: a.id,
      revogado: false,
    });
  }

  const questaoIds = [];
  for (let r = 1; r <= totalRodadas; r += 1) {
    const q = await service.salvarQuestao(docente, {
      requestId: `q-${r}`,
      questao: {
        disciplina: 'Ciências',
        anoEscolar: '1º ano EM',
        conteudo: `Tema ${r}`,
        tipo: 'multipla_escolha',
        enunciado: `Pergunta ${r}`,
        alternativas: [
          { id: 'A', texto: 'Opção A' },
          { id: 'B', texto: 'Opção B' },
        ],
        respostaCorreta: 'B',
        dificuldade: 'facil',
        explicacao: 'Explicação',
        justificativaDificuldade: 'Adequada',
      },
    });
    await service.revisarQuestao(docente, q.questao.id, {
      expectedRevision: 1,
      requestId: `rev-${r}`,
    });
    questaoIds.push(q.questao.id);
  }

  const { sala } = await service.criarSala(docente, {
    titulo: `Sala ${totalAlunos}`,
    modalidade: 'quiz',
    turmaIds: ['t-1'],
    questaoIds,
    tempoSegundos: 60,
    requestId: 'criar-sala',
  });

  await service.comandar(docente, sala.codigo, {
    acao: 'iniciar',
    expectedRevision: 1,
    rodada: 1,
    requestId: 'cmd-iniciar',
  });

  return { store, service, docente, alunos, codigo: sala.codigo };
}

describe('Diagnóstico estrutural Lote B — medição de leituras por documento (sem alterar código produtivo)', () => {
  it('mede documentos lidos em cenários de 1, 15, 30 e 60 alunos e ao longo de 0, 1, 3 e 5 rodadas', async () => {
    const tamanhos = [1, 15, 30, 60];
    const relatorio = [];

    for (const totalAlunos of tamanhos) {
      const { store, service, docente, alunos, codigo } = await montarCenario(totalAlunos, 5);
      const preparacao = { ...store.leituras };

      // 1. Sala ociosa (0 respostas): POST /entrar do 1º aluno, GET /estado aluno e GET /estado docente
      store.zerarContagem();
      await service.entrar({ tipo: 'aluno', loginKey: alunos[0].loginKey }, codigo, { requestId: 'entrar-0' });
      const entrarOciosa = { ...store.leituras };

      store.zerarContagem();
      await service.estado({ tipo: 'aluno', loginKey: alunos[0].loginKey }, codigo);
      const estadoAlunoOciosa = { ...store.leituras };

      store.zerarContagem();
      await service.estado(docente, codigo);
      const estadoDocenteOciosa = { ...store.leituras };

      // 2. Simulação de rodadas acumuladas (1, 3, 5)
      for (let i = 1; i < totalAlunos; i += 1) {
        await service.entrar({ tipo: 'aluno', loginKey: alunos[i].loginKey }, codigo, { requestId: `entrar-init-${i}` });
      }
      const porRodada = {};
      for (let r = 1; r <= 5; r += 1) {
        let respostaMedicao = null;
        for (let i = 0; i < totalAlunos; i += 1) {
          if (i === totalAlunos - 1) store.zerarContagem();
          await service.responder(
            { tipo: 'aluno', loginKey: alunos[i].loginKey },
            codigo,
            { rodada: r, requestId: `resp-${r}-${i}`, resposta: { alternativaId: 'B' } },
          );
          if (i === totalAlunos - 1) {
            respostaMedicao = { ...store.leituras };
          }
        }

        if (r === 1 || r === 3 || r === 5) {
          store.zerarContagem();
          await service.estado({ tipo: 'aluno', loginKey: alunos[0].loginKey }, codigo);
          const estAluno = { ...store.leituras };

          store.zerarContagem();
          await service.estado(docente, codigo);
          const estDocente = { ...store.leituras };

          const leiturasCicloSala5s =
            estDocente.totalDocumentos + totalAlunos * estAluno.totalDocumentos;
          const leiturasMinuto5s = leiturasCicloSala5s * 12;
          const leiturasMinuto2500ms = leiturasCicloSala5s * 24;

          porRodada[`rodada_${r}`] = {
            estadoAluno: estAluno,
            estadoDocente: estDocente,
            ultimaResposta: respostaMedicao,
            leiturasPorCicloSala: leiturasCicloSala5s,
            leiturasPorMinuto_5000ms: leiturasMinuto5s,
            leiturasPorMinuto_2500ms: leiturasMinuto2500ms,
            minutosAte50k_5000ms: Number((50000 / leiturasMinuto5s).toFixed(2)),
            minutosAte50k_2500ms: Number((50000 / leiturasMinuto2500ms).toFixed(2)),
          };
        }

        if (r < 5) {
          let atual = (await service.estado(docente, codigo)).estado.sala;
          if (atual.fase === 'pergunta') {
            atual = (await service.comandar(docente, codigo, {
              acao: 'encerrar_rodada',
              expectedRevision: atual.revision,
              rodada: r,
              requestId: `enc-${r}`,
            })).estado.sala;
          }
          if (atual.fase === 'feedback' && !atual.revelado) {
            atual = (await service.comandar(docente, codigo, {
              acao: 'revelar',
              expectedRevision: atual.revision,
              rodada: r,
              requestId: `rev-${r}`,
            })).estado.sala;
          }
          if (atual.fase === 'feedback') {
            atual = (await service.comandar(docente, codigo, {
              acao: 'ranking',
              expectedRevision: atual.revision,
              rodada: r,
              requestId: `rnk-${r}`,
            })).estado.sala;
          }
          await service.comandar(docente, codigo, {
            acao: 'proxima',
            expectedRevision: atual.revision,
            rodada: r,
            requestId: `prx-${r}`,
          });
        }
      }

      relatorio.push({
        totalAlunos,
        preparacao,
        entrarOciosa,
        estadoAlunoOciosa,
        estadoDocenteOciosa,
        ...porRodada,
      });

      // Verificações estruturais quantitativas esperadas do estado atual:
      // 1) autorizacao de aluno lê 3 documentos no Firestore (vínculo, turmas, participante) + autenticar usa cookie HMAC (0 leituras Firestore)
      expect(estadoAlunoOciosa.autenticacaoFirestore).toBe(0);
      expect(estadoAlunoOciosa.autorizacao).toBe(3);
      expect(estadoAlunoOciosa.sala).toBe(1);
      expect(estadoAlunoOciosa.conteudo).toBe(0);
      expect(estadoAlunoOciosa.participantes).toBe(0);
      expect(estadoAlunoOciosa.respostas).toBe(0);
      expect(estadoAlunoOciosa.recibos).toBe(1); // Documento direcionado ausente conta uma leitura.
      expect(estadoAlunoOciosa.projecoes).toBe(1);

      // 2) sala preparada: custo constante, sem listagens integrais, incluindo autorização e documento ausente.
      expect(porRodada.rodada_5.estadoAluno.participantes).toBe(0);
      expect(porRodada.rodada_5.estadoAluno.respostas).toBe(0);
      expect(porRodada.rodada_5.estadoDocente.participantes).toBe(0);
      expect(porRodada.rodada_5.estadoDocente.respostas).toBe(0);
      expect(porRodada.rodada_5.estadoAluno.totalDocumentos).toBeLessThanOrEqual(8);
      expect(porRodada.rodada_5.estadoDocente.totalDocumentos).toBeLessThanOrEqual(3);
      expect(porRodada.rodada_5.estadoAluno.chamadasList).toBe(0);
      expect(porRodada.rodada_5.estadoDocente.chamadasList).toBe(0);
      expect(porRodada.rodada_5.estadoAluno.escritas).toBe(0);
      expect(preparacao.escritas).toBeGreaterThan(0);
    }

    console.info('MEDICAO_LEITURAS_LOTE_B=' + JSON.stringify(relatorio, null, 2));
    expect(relatorio).toHaveLength(4);
  });
});
