import {AulaGamificadaService} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js';
import {LoteBStore} from '/Users/kelsopalheta/Developer/RotinaDocente/tests/helpers/loteBStore.js';
import {normalizarEstadoSala} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/aula-gamificada/constantes.js';
let id=0;const store=new LoteBStore(),p={tipo:'professor',uid:'p'};const svc=new AulaGamificadaService({store,agora:()=>1000,gerarCodigo:()=>`REV${++id}AAA`,gerarId:()=>`id${++id}`});
store.docs.set('professores/p/turmas/data',{turmas:['t1','t2'].map((t,i)=>({id:t,anoLetivo:2026,alunos:[{id:'a'+i,nome:'Aluno'+i}],bimestres:{1:{atividades:[],notas:{}}}}))});
for(const q of ['q1','q2'])store.docs.set(`aulaGamificadaDocentes/p/questoes/${q}`,{id:q,status:'revisada',revision:1,disciplina:'Ciências',anoEscolar:'1º ano',conteudo:'Ecologia',tipo:'multipla_escolha',dificuldade:'medio',enunciado:'Questão?',alternativas:[{id:'A',texto:'Sim'},{id:'B',texto:'Não'}],respostaCorreta:'A',explicacao:'Ok'});
const cfg={titulo:'Sala',modalidade:'quiz',turmaIds:['t1'],questaoIds:['q1'],tempoSegundos:60,finalidade:'revisao'};
const avaliacao={tituloAtividade:'Prova',disciplina:'Ciências',bimestre:1,anoLetivo:'2026',valorMaximo:10};
const created=await svc.criarSala(p,{...cfg,requestId:'c1'}),codigo=created.sala.codigo;
const dto=normalizarEstadoSala((await svc.estado(p,codigo)).estado);let error;
try{await svc.editarSala(p,codigo,{...cfg,requestId:'dto',expectedRevision:dto.revision,turmaIds:dto.turmaIds||[],questaoIds:dto.questaoIds||[]});}catch(e){error={status:e.status,message:e.message};}
console.log(JSON.stringify({caso:'DTO real não alimenta editor',turmaIds:dto.turmaIds,questaoIds:dto.questaoIds,error}));
await svc.editarSala(p,codigo,{...cfg,requestId:'av',expectedRevision:1,finalidade:'avaliativa',avaliacao});
console.log(JSON.stringify({caso:'conversao avaliativa',salaFinalidade:(await store.get(`aulaGamificadaSalas/${codigo}`)).finalidade,atividadeExiste:!!await store.get(`atividades/ag_${codigo}_t1`)}));
const criada2=await svc.criarSala(p,{...cfg,turmaIds:['t1','t2'],requestId:'c2'});let remover;
try{await svc.editarSala(p,criada2.sala.codigo,{...cfg,expectedRevision:1,requestId:'remover'});remover='ok';}catch(e){remover={status:e.status,message:e.message};}
console.log(JSON.stringify({caso:'remover turma antes de inicio',resultado:remover}));
const cr3=await svc.criarSala(p,{...cfg,requestId:'c3'});let remote;
try{remote=await svc.editarSala(p,cr3.sala.codigo,{...cfg,expectedRevision:1,requestId:'passado',finalidade:'avaliativa',avaliacao,modoAplicacao:'remota',prazoEmMs:1});remote={salvou:true,prazo:remote.sala.prazoEmMs,agora:1000};}catch(e){remote={status:e.status,message:e.message};}
console.log(JSON.stringify({caso:'prazo passado em edicao remota',resultado:remote}));
