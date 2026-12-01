// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { criarHandlerAulaGamificada } from '@/infraestrutura/aula-gamificada/httpServidor';
import { FirestoreRevisaoStore } from '@/infraestrutura/revisao/FirestoreStore';
import { instrumentarFirestoreAdmin } from '@/infraestrutura/consumo/firestoreAdmin';
import { criarTelemetriaServidor } from '@/infraestrutura/consumo/telemetriaServidor';
import {
  atualizarResponsavelConsumo,
  derivarIdentidadeAtor,
  executarComContextoConsumo,
  executarComResponsavelConsumo,
  obterContextoConsumo,
} from '@/infraestrutura/consumo/contextoServidor';

function criarDbR3({ tentativasAntesSucesso = 1, falharCommit = false } = {}) {
  const docs = new Map();
  const copiar = (v) => (v == null ? null : structuredClone(v));
  const rawEvents = [];
  const enviados = [];
  let flushCb = null;
  let tentativas = tentativasAntesSucesso;
  let deveFalharCommit = falharCommit;

  const telemetria = criarTelemetriaServidor({
    agendar: (fn) => { flushCb = fn; },
    enviarEventos: async (entries) => { enviados.push(...entries); },
    agora: () => new Date('2026-12-01T15:00:00.000Z'),
  });

  class DocRef {
    constructor(path) { this.path = path; }
    async get() {
      const val = docs.get(this.path);
      return val === undefined ? { exists: false, data: () => null } : { exists: true, data: () => copiar(val) };
    }
    async set(data) { docs.set(this.path, copiar(data)); }
    async create(data) { docs.set(this.path, copiar(data)); }
    async delete() { docs.delete(this.path); }
  }
  class QueryRef {
    constructor(path, filtros = []) { this.path = path; this.filtros = filtros; }
    where(c, op, x) { return new QueryRef(this.path, [...this.filtros, [c, op, x]]); }
    async get() {
      const p = this.path;
      const itens = [...docs.entries()]
        .filter(([k, v]) => k.startsWith(`${p}/`) && !k.slice(p.length + 1).includes('/') && this.filtros.every(([c, , x]) => v?.[c] === x))
        .map(([k, v]) => ({ id: k.slice(p.length + 1), data: () => copiar(v) }));
      return { docs: itens, size: itens.length };
    }
  }

  const rawDb = {
    doc: (p) => new DocRef(p),
    collection: (p) => new QueryRef(p),
    async runTransaction(fn) {
      let resultado;
      for (let i = 0; i < tentativas; i++) {
        const snapshot = new Map(docs);
        const writes = [];
        let escreveu = false;
        const tx = {
          async get(refOrQuery) {
            if (escreveu) throw new Error('Todas as leituras devem preceder as escritas da transação.');
            if (refOrQuery instanceof QueryRef) {
              const p = refOrQuery.path;
              const itens = [...snapshot.entries()]
                .filter(([k, v]) => k.startsWith(`${p}/`) && !k.slice(p.length + 1).includes('/') && refOrQuery.filtros.every(([c, , x]) => v?.[c] === x))
                .map(([k, v]) => ({ id: k.slice(p.length + 1), data: () => copiar(v) }));
              return { docs: itens, size: itens.length };
            }
            const val = snapshot.get(refOrQuery.path);
            return val === undefined ? { exists: false, data: () => null } : { exists: true, data: () => copiar(val) };
          },
          set(ref, data) { escreveu = true; writes.push(['set', ref.path, copiar(data)]); },
          create(ref, data) { escreveu = true; writes.push(['set', ref.path, copiar(data)]); },
          delete(ref) { escreveu = true; writes.push(['delete', ref.path, null]); },
        };
        resultado = await fn(tx);
        if (i + 1 === tentativas) {
          if (deveFalharCommit) throw new Error('COMMIT_ABORTED');
          for (const [op, path, data] of writes) {
            if (op === 'delete') docs.delete(path);
            else docs.set(path, data);
          }
        }
      }
      return resultado;
    },
  };

  const registrar = (ev) => {
    const ctx = ev.atorUid ? ev : obterContextoConsumo();
    rawEvents.push({ ...ev, atorUid: ctx.atorUid, tipoAtor: ctx.tipoAtor, responsavelUid: ctx.responsavelUid ?? null, origem: ctx.origem });
    telemetria.registrar(ev);
  };
  const db = instrumentarFirestoreAdmin(rawDb, { modulo: 'jogos', registrar });
  const store = new FirestoreRevisaoStore(db);

  return {
    docs,
    store,
    rawEvents,
    enviados,
    setRetry: (n) => { tentativas = n; },
    setFalharCommit: (v) => { deveFalharCommit = v; },
    async flush() { if (flushCb) await flushCb(); },
  };
}

function popularAluno(docs, loginKey, alunoId = 'alu_1', professores = ['prof_A', 'prof_B']) {
  for (const prof of professores) {
    docs.set(`professores/${prof}/turmas/data`, {
      turmas: [{ id: `t_${prof}`, nome: `Turma ${prof}`, anoLetivo: 2026, alunos: [{ id: alunoId, nome: 'Ana' }], bimestres: { 1: { atividades: [], notas: {} } } }],
    });
    docs.set(`alunoLogin/${loginKey}/vinculos/${prof}`, {
      professorUid: prof,
      turmaId: `t_${prof}`,
      alunoId,
      revogado: false,
    });
    for (const n of [1, 2]) {
      docs.set(`aulaGamificadaDocentes/${prof}/questoes/q_${prof}_${n}`, {
        id: `q_${prof}_${n}`,
        professorId: prof,
        disciplina: prof === 'prof_A' ? 'História' : 'Geografia',
        anoEscolar: '1º ano',
        conteudo: `Conteúdo ${prof}`,
        dificuldade: 'facil',
        tipo: 'multipla_escolha',
        status: 'revisada',
        revision: 1,
        enunciado: `Enunciado secreto ${prof} ${n}?`,
        alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }],
        respostaCorreta: 'A',
        explicacao: 'Ok',
      });
    }
  }
}

const jsonPost = (url, body, extraHeaders = {}) =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost', 'sec-fetch-site': 'same-origin', ...extraHeaders },
    body: JSON.stringify(body),
  });

describe('R3-C1: preservação do responsável autorizado nas gravações diferidas', () => {
  it('ao vivo: entrar (5 gravações) e responder (6 gravações) atribuem 100% ao responsável, preservam pré-auth neutra e não sujam documentos', async () => {
    const loginKey = 'f'.repeat(64);
    const { docs, store, rawEvents, enviados, flush } = criarDbR3();
    popularAluno(docs, loginKey);
    let seq = 0;
    const svc = new AulaGamificadaService({ store, agora: () => 5000, gerarCodigo: () => `VIVO0${++seq}`, gerarId: () => `id_${++seq}` });

    const { sala } = await svc.criarSala({ tipo: 'professor', uid: 'prof_A' }, {
      titulo: 'Sala Ao Vivo',
      modalidade: 'quiz',
      turmaIds: ['t_prof_A'],
      questaoIds: ['q_prof_A_1'],
      tempoSegundos: 60,
      finalidade: 'revisao',
      requestId: 'cr_vivo',
    });
    await svc.comandar({ tipo: 'professor', uid: 'prof_A' }, sala.codigo, { acao: 'iniciar', rodada: 1, expectedRevision: 1, requestId: 'ini_vivo' });

    const handler = criarHandlerAulaGamificada({ service: svc, autenticar: async () => ({ tipo: 'aluno', loginKey }) });
    rawEvents.length = 0;

    // 1. Entrar ao vivo -> 5 gravações (participante, sala, 3 projeções) todas com prof_A
    const resEntrar = await handler(
      jsonPost(`http://localhost/api/aula-gamificada/salas/${sala.codigo}/entrar`, { requestId: 'ent_1' }),
      { params: Promise.resolve({ partes: ['salas', sala.codigo, 'entrar'] }) },
    );
    expect(resEntrar.status).toBe(200);
    const gravEntrar = rawEvents.filter((e) => e.gravacoes);
    expect(gravEntrar).toHaveLength(5);
    expect(gravEntrar.every((e) => e.tipoAtor === 'aluno' && /^alu_[a-f0-9]{20}$/.test(e.atorUid) && e.responsavelUid === 'prof_A')).toBe(true);

    // 2. Responder ao vivo -> pré-auth neutra (null) + todas as 6 gravações sob prof_A
    rawEvents.length = 0;
    const resResp = await handler(
      jsonPost(`http://localhost/api/aula-gamificada/salas/${sala.codigo}/respostas`, { rodada: 1, resposta: { alternativaId: 'A' }, requestId: 'resp_1' }),
      { params: Promise.resolve({ partes: ['salas', sala.codigo, 'respostas'] }) },
    );
    expect(resResp.status).toBe(200);
    const leiturasPre = rawEvents.filter((e) => e.leituras && e.responsavelUid === null);
    const gravResp = rawEvents.filter((e) => e.gravacoes);
    expect(leiturasPre.length).toBeGreaterThan(0);
    expect(gravResp).toHaveLength(6);
    expect(gravResp.every((e) => e.tipoAtor === 'aluno' && /^alu_[a-f0-9]{20}$/.test(e.atorUid) && e.responsavelUid === 'prof_A')).toBe(true);

    // Nenhum documento acadêmico salvo contém metadado de observabilidade
    const serialDocs = JSON.stringify([...docs.entries()]);
    expect(serialDocs).not.toContain('atorUid');
    expect(serialDocs).not.toContain('responsavelUid');
    expect(serialDocs).not.toContain('sessao_aluno');

    // Telemetria enviada não tem gravações órfãs de aluno nem vaza PII/caminhos/textos
    await flush();
    const orfaosAlunoGrav = enviados.filter((e) => e.tipoAtor === 'aluno' && !e.responsavelUid && (e.gravacoes || 0) > 0);
    expect(orfaosAlunoGrav).toEqual([]);
    const serialTelemetry = JSON.stringify(enviados);
    expect(serialTelemetry).not.toContain(loginKey);
    expect(serialTelemetry).not.toContain('alunoLogin');
    expect(serialTelemetry).not.toContain('aulaGamificadaSalas');
    expect(serialTelemetry).not.toContain('Enunciado secreto');
  });

  it('remoto: entrar (1), responder (2) e avancar (2) atribuem 100% das gravações e idempotência gera 0 gravações extras', async () => {
    const loginKey = 'e'.repeat(64);
    const { docs, store, rawEvents } = criarDbR3();
    popularAluno(docs, loginKey);
    let seq = 0;
    const svc = new AulaGamificadaService({ store, agora: () => 5000, gerarCodigo: () => `REM00${++seq}`, gerarId: () => `id_${++seq}` });

    const { sala } = await svc.criarSala({ tipo: 'professor', uid: 'prof_A' }, {
      titulo: 'Sala Remota',
      modalidade: 'quiz',
      modoAplicacao: 'remota',
      prazoEmMs: 500_000,
      turmaIds: ['t_prof_A'],
      questaoIds: ['q_prof_A_1', 'q_prof_A_2'],
      tempoSegundos: 60,
      finalidade: 'avaliativa',
      avaliacao: { tituloAtividade: 'Prova Remota', disciplina: 'História', bimestre: 1, anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'cr_rem',
    });

    const handler = criarHandlerAulaGamificada({ service: svc, autenticar: async () => ({ tipo: 'aluno', loginKey }) });

    const passos = [
      ['entrar', { requestId: 'rem_ent' }, 1, null],
      ['respostas', { rodada: 1, resposta: { alternativaId: 'A' }, requestId: 'rem_r1' }, 2, true],
      ['avancar', { rodada: 1, requestId: 'rem_av1' }, 2, true],
    ];
    for (const [acao, body, expectedWrites, testarReplay] of passos) {
      rawEvents.length = 0;
      const res = await handler(
        jsonPost(`http://localhost/api/aula-gamificada/salas/${sala.codigo}/${acao}`, body),
        { params: Promise.resolve({ partes: ['salas', sala.codigo, acao] }) },
      );
      expect(res.status).toBe(200);
      const gravs = rawEvents.filter((e) => e.gravacoes);
      expect(gravs).toHaveLength(expectedWrites);
      expect(gravs.every((e) => e.tipoAtor === 'aluno' && e.responsavelUid === 'prof_A')).toBe(true);
      expect(rawEvents.some((e) => e.leituras && e.responsavelUid === null)).toBe(true);

      if (testarReplay) {
        rawEvents.length = 0;
        const replay = await handler(
          jsonPost(`http://localhost/api/aula-gamificada/salas/${sala.codigo}/${acao}`, body),
          { params: Promise.resolve({ partes: ['salas', sala.codigo, acao] }) },
        );
        expect(replay.status).toBe(200);
        expect(rawEvents.filter((e) => e.gravacoes || e.exclusoes)).toHaveLength(0);
      }
    }
  });

  it('dois professores e requisições concorrentes isolam gravações entre prof_A e prof_B, preservando callback tardio', async () => {
    const loginA = 'a'.repeat(64);
    const loginB = 'b'.repeat(64);
    const { docs, store, rawEvents } = criarDbR3();
    popularAluno(docs, loginA, 'alu_1', ['prof_A', 'prof_B']);
    popularAluno(docs, loginB, 'alu_1', ['prof_A', 'prof_B']);
    let seq = 0;
    const svc = new AulaGamificadaService({ store, agora: () => 5000, gerarCodigo: () => `CNC00${++seq}`, gerarId: () => `id_${++seq}` });

    const { sala: salaA } = await svc.criarSala({ tipo: 'professor', uid: 'prof_A' }, {
      titulo: 'Sala A', modalidade: 'quiz', turmaIds: ['t_prof_A'], questaoIds: ['q_prof_A_1'], tempoSegundos: 60, finalidade: 'revisao', requestId: 'c_a',
    });
    const { sala: salaB } = await svc.criarSala({ tipo: 'professor', uid: 'prof_B' }, {
      titulo: 'Sala B', modalidade: 'quiz', turmaIds: ['t_prof_B'], questaoIds: ['q_prof_B_1'], tempoSegundos: 60, finalidade: 'revisao', requestId: 'c_b',
    });
    await svc.comandar({ tipo: 'professor', uid: 'prof_A' }, salaA.codigo, { acao: 'iniciar', rodada: 1, expectedRevision: 1, requestId: 'i_a' });
    await svc.comandar({ tipo: 'professor', uid: 'prof_B' }, salaB.codigo, { acao: 'iniciar', rodada: 1, expectedRevision: 1, requestId: 'i_b' });

    const handler = criarHandlerAulaGamificada({
      service: svc,
      autenticar: async (req) => ({ tipo: 'aluno', loginKey: req.headers.get('x-aluno') || loginA }),
    });

    // Mesmo aluno entrando e respondendo concorrentemente em salas de prof_A e prof_B
    rawEvents.length = 0;
    const [rEntA, rEntB] = await Promise.all([
      handler(jsonPost(`http://localhost/api/aula-gamificada/salas/${salaA.codigo}/entrar`, {}, { 'x-aluno': loginA }), { params: Promise.resolve({ partes: ['salas', salaA.codigo, 'entrar'] }) }),
      handler(jsonPost(`http://localhost/api/aula-gamificada/salas/${salaB.codigo}/entrar`, {}, { 'x-aluno': loginA }), { params: Promise.resolve({ partes: ['salas', salaB.codigo, 'entrar'] }) }),
    ]);
    expect(rEntA.status).toBe(200);
    expect(rEntB.status).toBe(200);
    const gravsEntrar = rawEvents.filter((e) => e.gravacoes);
    expect(gravsEntrar.filter((e) => e.responsavelUid === 'prof_A')).toHaveLength(5);
    expect(gravsEntrar.filter((e) => e.responsavelUid === 'prof_B')).toHaveLength(5);
    expect(gravsEntrar.every((e) => e.responsavelUid === 'prof_A' || e.responsavelUid === 'prof_B')).toBe(true);

    // Dois alunos distintos respondendo concorrentemente em prof_A e prof_B
    rawEvents.length = 0;
    const atorAHash = derivarIdentidadeAtor({ tipo: 'aluno', loginKey: loginA }).atorUid;
    const atorBHash = derivarIdentidadeAtor({ tipo: 'aluno', loginKey: loginB }).atorUid;
    const [rRespA, rRespB] = await Promise.all([
      handler(jsonPost(`http://localhost/api/aula-gamificada/salas/${salaA.codigo}/respostas`, { rodada: 1, resposta: { alternativaId: 'A' }, requestId: 'ca1' }, { 'x-aluno': loginA }), { params: Promise.resolve({ partes: ['salas', salaA.codigo, 'respostas'] }) }),
      handler(jsonPost(`http://localhost/api/aula-gamificada/salas/${salaB.codigo}/respostas`, { rodada: 1, resposta: { alternativaId: 'A' }, requestId: 'cb1' }, { 'x-aluno': loginB }), { params: Promise.resolve({ partes: ['salas', salaB.codigo, 'respostas'] }) }),
    ]);
    expect(rRespA.status).toBe(200);
    expect(rRespB.status).toBe(200);
    const gravsResp = rawEvents.filter((e) => e.gravacoes);
    expect(gravsResp.filter((e) => e.atorUid === atorAHash && e.responsavelUid === 'prof_A')).toHaveLength(6);
    expect(gravsResp.filter((e) => e.atorUid === atorBHash && e.responsavelUid === 'prof_B')).toHaveLength(6);
    expect(gravsResp).toHaveLength(12);

    // Callback tardio criado sob prof_A preserva prof_A mesmo após atualização para prof_B
    let liberar;
    const gate = new Promise((resolve) => { liberar = resolve; });
    const ctxCb = await executarComContextoConsumo(derivarIdentidadeAtor({ tipo: 'aluno', loginKey: loginA }), async () => {
      atualizarResponsavelConsumo('prof_A');
      const tardio = gate.then(() => obterContextoConsumo());
      atualizarResponsavelConsumo('prof_B');
      liberar();
      return tardio;
    });
    expect(ctxCb.responsavelUid).toBe('prof_A');
  });

  it('buffer preserva overwrite, create, delete, multi-sala, retry (só commit vencedor), falha de commit (0 gravações) e não infere responsável sem contexto', async () => {
    const loginKey = 'c'.repeat(64);
    const { docs, store, rawEvents, setRetry, setFalharCommit } = criarDbR3({ tentativasAntesSucesso: 2 });
    popularAluno(docs, loginKey);
    let seq = 0;
    const svc = new AulaGamificadaService({ store, agora: () => 5000, gerarCodigo: () => `BUF00${++seq}`, gerarId: () => `id_${++seq}` });

    const { sala: salaA } = await svc.criarSala({ tipo: 'professor', uid: 'prof_A' }, {
      titulo: 'Buf A', modalidade: 'quiz', turmaIds: ['t_prof_A'], questaoIds: ['q_prof_A_1'], tempoSegundos: 60, finalidade: 'revisao', requestId: 'ba',
    });
    const { sala: salaB } = await svc.criarSala({ tipo: 'professor', uid: 'prof_B' }, {
      titulo: 'Buf B', modalidade: 'quiz', turmaIds: ['t_prof_B'], questaoIds: ['q_prof_B_1'], tempoSegundos: 60, finalidade: 'revisao', requestId: 'bb',
    });

    // 1. Retry em entrar (2 tentativas) -> emite gravações somente no commit vencedor
    rawEvents.length = 0;
    const ator = { tipo: 'aluno', loginKey };
    await executarComContextoConsumo(derivarIdentidadeAtor(ator), () => svc.entrar(ator, salaA.codigo, { requestId: 'ret1' }));
    const gravRetry = rawEvents.filter((e) => e.gravacoes);
    expect(gravRetry).toHaveLength(5);
    expect(gravRetry.every((e) => e.responsavelUid === 'prof_A')).toBe(true);

    // 2. Falha de commit -> 0 gravações emitidas
    setRetry(1);
    setFalharCommit(true);
    rawEvents.length = 0;
    await expect(
      executarComContextoConsumo(derivarIdentidadeAtor(ator), () =>
        svc.leitura.transaction(async (tx) => {
          await tx.get(`aulaGamificadaSalas/${salaB.codigo}`);
          await executarComResponsavelConsumo('prof_B', async () => {
            tx.set(`aulaGamificadaSalas/${salaB.codigo}/participantes/t_prof_B:alu_1`, {
              ...(await store.get(`aulaGamificadaSalas/${salaB.codigo}/participantes/t_prof_B:alu_1`)),
              entrouEmMs: 6000,
            });
          });
        }),
      ),
    ).rejects.toThrow('COMMIT_ABORTED');
    expect(rawEvents.filter((e) => e.gravacoes || e.exclusoes)).toHaveLength(0);

    // 3. Overwrite no buffer, create, delete e multi-sala preservam o contexto de cada operação
    setFalharCommit(false);
    rawEvents.length = 0;
    await executarComContextoConsumo(derivarIdentidadeAtor(ator), () =>
      svc.leitura.transaction(async (tx) => {
        const sA = await tx.get(`aulaGamificadaSalas/${salaA.codigo}`);
        const sB = await tx.get(`aulaGamificadaSalas/${salaB.codigo}`);
        expect(sA && sB).toBeTruthy();

        await executarComResponsavelConsumo('prof_A', async () => {
          tx.set(`aulaGamificadaSalas/${salaA.codigo}/participantes/t_prof_A:alu_1`, {
            ...(await tx.get(`aulaGamificadaSalas/${salaA.codigo}/participantes/t_prof_A:alu_1`)),
            entrouEmMs: 7000,
          });
          tx.create(`aulaGamificadaSalas/${salaA.codigo}/participantes/extra_1`, {
            id: 'extra_1', turmaId: 't_prof_A', alunoId: 'extra', nomeExibicao: 'Extra', pontos: 0, entrouEmMs: 7000,
          });
        });

        // Overwrite sob prof_B em salaB e delete sob prof_A
        await executarComResponsavelConsumo('prof_A', async () => {
          tx.delete(`aulaGamificadaSalas/${salaA.codigo}/participantes/extra_1`);
        });
        await executarComResponsavelConsumo('prof_B', async () => {
          tx.set(`aulaGamificadaSalas/${salaB.codigo}/participantes/t_prof_B:alu_1`, {
            ...(await tx.get(`aulaGamificadaSalas/${salaB.codigo}/participantes/t_prof_B:alu_1`)),
            entrouEmMs: 7001,
          });
        });
      }),
    );

    const escritaMulti = rawEvents.filter((e) => e.gravacoes || e.exclusoes);
    // Sala A (1 set + 1 delete participante + sala + 3 projeções) = 6 ops sob prof_A
    // Sala B (1 set participante + sala + 3 projeções) = 5 ops sob prof_B
    expect(escritaMulti.filter((e) => e.responsavelUid === 'prof_A')).toHaveLength(6);
    expect(escritaMulti.filter((e) => e.responsavelUid === 'prof_B')).toHaveLength(5);
    expect(escritaMulti.some((e) => e.exclusoes === 1 && e.responsavelUid === 'prof_A')).toBe(true);

    // 4. Transação com aluno sem contexto autorizado permanece explicitamente neutra (nunca infere de sala.professorId)
    rawEvents.length = 0;
    await executarComContextoConsumo(derivarIdentidadeAtor(ator), () =>
      svc.leitura.transaction(async (tx) => {
        const sA = await tx.get(`aulaGamificadaSalas/${salaA.codigo}`);
        tx.set(`aulaGamificadaSalas/${salaA.codigo}`, { ...sA, updatedTest: true });
      }),
    );
    const semProf = rawEvents.filter((e) => e.gravacoes);
    expect(semProf.length).toBeGreaterThan(0);
    expect(semProf.every((e) => e.tipoAtor === 'aluno' && e.responsavelUid === null)).toBe(true);
  });
});
