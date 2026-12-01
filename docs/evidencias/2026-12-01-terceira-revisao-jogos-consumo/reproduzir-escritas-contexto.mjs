import { AulaGamificadaService } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js';
import { criarHandlerAulaGamificada } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/aula-gamificada/httpServidor.js';
import { FirestoreRevisaoStore } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/revisao/FirestoreStore.js';
import { instrumentarFirestoreAdmin } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/consumo/firestoreAdmin.js';
import { criarTelemetriaServidor } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/consumo/telemetriaServidor.js';
import { obterContextoConsumo } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/consumo/contextoServidor.js';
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


const loginKey='f'.repeat(64),p={tipo:'professor',uid:'prof_A'};
const c=criarDbInstrumentado();popularAlunoDoisProfessores(c.docs,loginKey);
let seq=0;const svc=new AulaGamificadaService({store:c.store,agora:()=>1000,gerarCodigo:()=>`CTX${++seq}AAA`,gerarId:()=>`id${++seq}`});
const {sala}=await svc.criarSala(p,{titulo:'Sala',modalidade:'quiz',turmaIds:['t_prof_A'],questaoIds:['q_prof_A'],tempoSegundos:60,finalidade:'revisao',requestId:'criar'});
await svc.comandar(p,sala.codigo,{acao:'iniciar',rodada:1,expectedRevision:1,requestId:'iniciar'});
const handler=criarHandlerAulaGamificada({service:svc,autenticar:async()=>({tipo:'aluno',loginKey})});
for(const acao of ['entrar','respostas']){
 c.rawEvents.length=0;
 const req=new Request(`http://localhost/api/aula-gamificada/salas/${sala.codigo}/${acao}`,{method:'POST',headers:{origin:'http://localhost','content-type':'application/json'},body:JSON.stringify(acao==='entrar'?{requestId:'entrar'}:{rodada:1,resposta:{alternativaId:'A'},requestId:'responder'})});
 const res=await handler(req,{params:{partes:['salas',sala.codigo,acao]}});
 console.log(JSON.stringify({caso:acao,status:res.status,gravacoes:c.rawEvents.filter(e=>e.gravacoes),leiturasPorResponsavel:c.rawEvents.filter(e=>e.leituras).reduce((m,e)=>(m[e.responsavelUid??'null']=(m[e.responsavelUid??'null']||0)+e.leituras,m),{})}));
}
