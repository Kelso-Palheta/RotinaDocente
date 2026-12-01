// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';
import { criarHandlerAulaGamificada } from '@/infraestrutura/aula-gamificada/httpServidor';
import { criarHandlerRevisaoAutonoma } from '@/infraestrutura/revisao-autonoma/httpServidor';
import { FirestoreRevisaoStore } from '@/infraestrutura/revisao/FirestoreStore';
import { instrumentarFirestoreAdmin } from '@/infraestrutura/consumo/firestoreAdmin';
import { criarTelemetriaServidor } from '@/infraestrutura/consumo/telemetriaServidor';
import { GoogleConsumoGateway } from '@/infraestrutura/consumo/GoogleConsumoGateway';
import {
  atualizarResponsavelConsumo,
  derivarIdentidadeAtor,
  executarComContextoConsumo,
  obterContextoConsumo,
} from '@/infraestrutura/consumo/contextoServidor';

function criarDbInstrumentado() {
  const docs = new Map();
  const copiar = (v) => (v == null ? null : structuredClone(v));
  const rawEvents = [];
  const enviados = [];
  let flushCb = null;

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
      const out = await fn(tx);
      for (const [op, path, data] of writes) {
        if (op === 'delete') docs.delete(path);
        else docs.set(path, data);
      }
      return out;
    },
  };

  const registrar = (ev) => {
    const ctx = ev.atorUid ? ev : obterContextoConsumo();
    rawEvents.push({ ...ev, atorUid: ctx.atorUid, tipoAtor: ctx.tipoAtor, responsavelUid: ctx.responsavelUid ?? null });
    telemetria.registrar(ev);
  };
  const db = instrumentarFirestoreAdmin(rawDb, { modulo: 'jogos', registrar });
  const store = new FirestoreRevisaoStore(db);

  return {
    docs,
    store,
    rawEvents,
    enviados,
    async flush() { if (flushCb) await flushCb(); },
  };
}

function popularAlunoDoisProfessores(docs, loginKey) {
  for (const prof of ['prof_A', 'prof_B']) {
    docs.set(`professores/${prof}/turmas/data`, {
      turmas: [{ id: `t_${prof}`, nome: `Turma ${prof}`, anoLetivo: 2026, alunos: [{ id: 'alu_1', nome: 'Ana' }], bimestres: { 1: { atividades: [], notas: {} } } }],
    });
    docs.set(`alunoLogin/${loginKey}/vinculos/${prof}`, {
      professorUid: prof,
      turmaId: `t_${prof}`,
      alunoId: 'alu_1',
      revogado: false,
    });
    docs.set(`aulaGamificadaDocentes/${prof}/questoes/q_${prof}`, {
      id: `q_${prof}`,
      professorId: prof,
      disciplina: prof === 'prof_A' ? 'História' : 'Geografia',
      anoEscolar: '1º ano',
      conteudo: `Conteúdo ${prof}`,
      dificuldade: 'facil',
      tipo: 'multipla_escolha',
      status: 'revisada',
      revisaoAutonomaLiberada: true,
      turmaIdsRevisaoAutonoma: [`t_${prof}`],
      revision: 1,
      enunciado: `Enunciado ${prof}?`,
      alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }],
      respostaCorreta: 'A',
      explicacao: 'Ok',
    });
  }
}

describe('R2-C1 e R2-C2: subescopos imutáveis multi-professor e janela inclusiva de 7 dias', () => {
  it('R2-C1: handler RevisaoAutonoma isola prof_A e prof_B em catálogo/histórico/criação sem vazar PII nem caminhos', async () => {
    const loginKey = 'f'.repeat(64);
    const { docs, store, rawEvents, enviados, flush } = criarDbInstrumentado();
    popularAlunoDoisProfessores(docs, loginKey);

    let seq = 0;
    const revService = new RevisaoAutonomaService({ store, agora: () => 5000, gerarId: () => `ses_${++seq}` });
    const handler = criarHandlerRevisaoAutonoma({
      service: revService,
      autenticar: async () => ({ tipo: 'aluno', loginKey }),
    });

    const resCat = await handler(new Request('http://localhost/api/revisao-autonoma/catalogo'));
    expect(resCat.status).toBe(200);
    const bodyCat = await resCat.json();
    expect(bodyCat.conteudos).toHaveLength(2);
    await flush();

    // Deve haver eventos explícitos sem responsável (pré-autorização) e separados por prof_A e prof_B, nunca prof_B com dado de prof_A
    const eventosProfA = enviados.find((e) => e.responsavelUid === 'prof_A');
    const eventosProfB = enviados.find((e) => e.responsavelUid === 'prof_B');
    const eventosNeutros = enviados.find((e) => !e.responsavelUid);
    expect(eventosProfA).toBeTruthy();
    expect(eventosProfB).toBeTruthy();
    expect(eventosNeutros).toBeTruthy();
    expect(eventosProfA.atorUid).toMatch(/^alu_[a-f0-9]{20}$/);
    expect(eventosProfB.atorUid).toBe(eventosProfA.atorUid);

    // Nenhum caminho Firestore ou loginKey deve sair nos eventos reais enviados ao Cloud Logging
    const serializado = JSON.stringify(enviados);
    expect(serializado).not.toContain(loginKey);
    expect(serializado).not.toContain('alunoLogin');
    expect(serializado).not.toContain('aulaGamificadaDocentes');
    expect(serializado).not.toContain('professores/');

    // POST /sessoes com professorId não autorizado no body rejeita 403 e não atribui ao UID injetado
    const antesSpy = rawEvents.length;
    const resSpoof = await handler(new Request('http://localhost/api/revisao-autonoma/sessoes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        professorId: 'prof_INVASOR',
        disciplina: 'História',
        conteudo: 'Conteúdo prof_A',
        dificuldade: 'facil',
        quantidade: 1,
        requestId: 'req_spoof',
      }),
    }));
    expect(resSpoof.status).toBe(403);
    const depoisSpoof = rawEvents.slice(antesSpy);
    expect(depoisSpoof.some((e) => e.responsavelUid === 'prof_INVASOR')).toBe(false);

    // POST /sessoes autorizado atribui leituras pós-auth e escritas transacionais ao prof_B
    const antesCria = rawEvents.length;
    const resCriaB = await handler(new Request('http://localhost/api/revisao-autonoma/sessoes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        professorId: 'prof_B',
        disciplina: 'Geografia',
        anoEscolar: '1º ano',
        conteudo: 'Conteúdo prof_B',
        dificuldade: 'facil',
        quantidade: 1,
        requestId: 'req_cria_b',
      }),
    }));
    expect(resCriaB.status).toBe(200);
    const eventosCriaB = rawEvents.slice(antesCria);
    expect(eventosCriaB.some((e) => e.responsavelUid === 'prof_A')).toBe(false);
    expect(eventosCriaB.some((e) => e.responsavelUid === 'prof_B' && (e.gravacoes || 0) > 0)).toBe(true);

    // GET /historico com dois vínculos não contamina próximo professor
    const antesHist = rawEvents.length;
    const resHist = await handler(new Request('http://localhost/api/revisao-autonoma/historico'));
    expect(resHist.status).toBe(200);
    const eventosHist = rawEvents.slice(antesHist);
    expect(eventosHist.some((e) => e.responsavelUid === 'prof_A')).toBe(false);
    expect(eventosHist.some((e) => e.responsavelUid === 'prof_B')).toBe(false);
  });

  it('R2-C1: handler AulaGamificada isola minhasAvaliacoes e atividadesAluno entre prof_A e prof_B e requisições concorrentes', async () => {
    const loginA = 'a'.repeat(64);
    const loginB = 'b'.repeat(64);
    const { docs, store, rawEvents } = criarDbInstrumentado();
    popularAlunoDoisProfessores(docs, loginA);
    popularAlunoDoisProfessores(docs, loginB);

    const agService = new AulaGamificadaService({ store, agora: () => 5000, gerarCodigo: () => 'SALAA1', gerarId: () => 'ag_id1' });
    await agService.criarSala({ tipo: 'professor', uid: 'prof_A' }, {
      titulo: 'Sala A',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      turmaIds: ['t_prof_A'],
      questaoIds: ['q_prof_A'],
      tempoSegundos: 60,
      avaliacao: { tituloAtividade: 'Prova A', disciplina: 'História', bimestre: 1, anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'cr_sala_a',
    });
    docs.set('aulaGamificadaPortal/alu_1/avaliacoes/SALAA1', {
      codigo: 'SALAA1',
      professorId: 'prof_A',
      turmaId: 't_prof_A',
      publicadaEmMs: 2000,
    });
    const handlerAg = criarHandlerAulaGamificada({
      service: agService,
      autenticar: async (req) => ({ tipo: 'aluno', loginKey: req.headers.get('x-aluno-key') || loginA }),
    });

    // Duas requisições HTTP concorrentes de alunos distintos em rotas reais
    const antesReq = rawEvents.length;
    const [r1, r2] = await Promise.all([
      handlerAg(new Request('http://localhost/api/aula-gamificada/avaliacoes/minhas', { headers: { 'x-aluno-key': loginA } }), { params: Promise.resolve({ partes: ['avaliacoes', 'minhas'] }) }),
      handlerAg(new Request('http://localhost/api/aula-gamificada/atividades/minhas', { headers: { 'x-aluno-key': loginB } }), { params: Promise.resolve({ partes: ['atividades', 'minhas'] }) }),
    ]);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    const bodyAval = await r1.json();
    const bodyAtiv = await r2.json();
    expect(bodyAval.avaliacoes).toHaveLength(1);
    expect(bodyAtiv.atividades).toHaveLength(1);
    const eventosConcorrentes = rawEvents.slice(antesReq);
    expect(eventosConcorrentes.some((e) => e.atorUid !== `alu_${'f'.repeat(20)}` && e.responsavelUid === 'prof_A')).toBe(true);

    // Callback tardio criado sob prof_A não passa a observar prof_B
    let liberar;
    const gate = new Promise((resolve) => { liberar = resolve; });
    const resultadoCallback = await executarComContextoConsumo(derivarIdentidadeAtor({ tipo: 'aluno', loginKey: loginA }), async () => {
      atualizarResponsavelConsumo('prof_A');
      const callbackA = gate.then(() => obterContextoConsumo());
      atualizarResponsavelConsumo('prof_B');
      liberar();
      return callbackA;
    });
    expect(resultadoCallback.responsavelUid).toBe('prof_A');
    expect(rawEvents.length).toBeGreaterThan(0);
  });

  it('R2-C2: aceita até 7 dias inclusivos, rejeita 8 dias (01/11-08/11) e extremos isolados >7 dias antes do fetch, preservando DST 23h/25h e Monitoring', async () => {
    const calls = [];
    const gw = new GoogleConsumoGateway({
      projectId: 'rotinadocente-test',
      getAccessToken: async () => 'tok',
      fetcher: async (url, req) => {
        calls.push({ url, body: req?.body ? JSON.parse(req.body) : null });
        if (url.includes('/timeSeries')) {
          return { ok: true, json: async () => ({ timeSeries: [{ points: [{ value: { int64Value: '42' }, interval: { endTime: '2026-12-01T15:00:00Z' } }] }] }) };
        }
        return { ok: true, json: async () => ({ entries: [] }) };
      },
      agora: () => new Date('2026-12-01T15:00:00Z'),
    });

    // 7 dias inclusivos (01/11 a 07/11) -> aceita
    await gw.modulos(undefined, { dataInicio: '2026-11-01', dataFim: '2026-11-07' });
    expect(calls).toHaveLength(1);
    expect(calls[0].body.filter).toContain('2026-11-01T07:00:00.000Z');
    expect(calls[0].body.filter).toContain('2026-11-08T07:59:59.999Z');

    // 8 dias inclusivos (01/11 a 08/11) -> rejeita 422 ANTES de chamar fetcher
    const callsAntes = calls.length;
    await expect(gw.modulos(undefined, { dataInicio: '2026-11-01', dataFim: '2026-11-08' })).rejects.toMatchObject({ status: 422 });
    expect(calls).toHaveLength(callsAntes);

    // Extremo isolado dataInicio: '2026-11-25' até janela.dia='2026-12-01' = 7 dias inclusivos -> aceita
    await gw.modulos(undefined, { dataInicio: '2026-11-25' });
    expect(calls).toHaveLength(callsAntes + 1);

    // Extremo isolado dataInicio: '2026-11-24' até '2026-12-01' = 8 dias inclusivos -> rejeita 422 sem fetch
    await expect(gw.modulos(undefined, { dataInicio: '2026-11-24' })).rejects.toMatchObject({ status: 422 });
    expect(calls).toHaveLength(callsAntes + 1);

    // Extremo isolado dataFim: 1 dia -> aceita
    await gw.modulos(undefined, { dataFim: '2026-11-15' });
    expect(calls).toHaveLength(callsAntes + 2);

    // Dia DST de 23h (spring forward 2026-03-08 em America/Los_Angeles: 08:00Z .. 06:59:59.999Z do dia 09)
    await gw.modulos(undefined, { dataInicio: '2026-03-08', dataFim: '2026-03-08' });
    expect(calls.at(-1).body.filter).toContain('2026-03-08T08:00:00.000Z');
    expect(calls.at(-1).body.filter).toContain('2026-03-09T06:59:59.999Z');

    // Dia DST de 25h (fall back 2026-11-01: 07:00Z .. 07:59:59.999Z do dia 02)
    await gw.modulos(undefined, { dataInicio: '2026-11-01', dataFim: '2026-11-01' });
    expect(calls.at(-1).body.filter).toContain('2026-11-01T07:00:00.000Z');
    expect(calls.at(-1).body.filter).toContain('2026-11-02T07:59:59.999Z');

    // Totais de Monitoring globais seguem inalterados
    const leituras = await gw.metrica('leituras');
    expect(leituras).toMatchObject({ valor: 42, semAmostras: false, origem: 'google_monitoring' });
  });
});
