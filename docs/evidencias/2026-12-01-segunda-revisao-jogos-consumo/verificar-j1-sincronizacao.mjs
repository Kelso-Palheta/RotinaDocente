import {AulaGamificadaService} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js';
import {LoteBStore} from '/Users/kelsopalheta/Developer/RotinaDocente/tests/helpers/loteBStore.js';
let id=0; const store=new LoteBStore(),p={tipo:'professor',uid:'p'};
const svc=new AulaGamificadaService({store,agora:()=>1000,gerarCodigo:()=>`REV${++id}AAA`,gerarId:()=>`id${++id}`});
store.docs.set('professores/p/turmas/data',{turmas:[{id:'t1',anoLetivo:2026,alunos:[{id:'a1',nome:'A'}],bimestres:{1:{atividades:[],notas:{}}}}]});
for(const q of ['q1','q2'])store.docs.set(`aulaGamificadaDocentes/p/questoes/${q}`,{id:q,status:'revisada',revision:1,disciplina:'Ciências',anoEscolar:'1º ano',conteudo:'Ecologia',tipo:'multipla_escolha',dificuldade:'medio',enunciado:'Questão?',alternativas:[{id:'A',texto:'Sim'},{id:'B',texto:'Não'}],respostaCorreta:'A',explicacao:'Ok'});
const cfg={titulo:'Sala',modalidade:'quiz',turmaIds:['t1'],questaoIds:['q1'],tempoSegundos:60,finalidade:'avaliativa',avaliacao:{tituloAtividade:'Prova',disciplina:'Ciências',bimestre:1,anoLetivo:'2026',valorMaximo:10,colunaPorTurma:{t1:{atvId:'NOTA_ORIGINAL',nomeColuna:'Avaliação anterior'}}}};
const r=await svc.criarSala(p,{...cfg,requestId:'c1'});const codigo=r.sala.codigo;
await svc.store.set(`aulaGamificadaSalas/${codigo}`,{...r.sala,fase:'encerrada'});
const novo=await svc.editarSala(p,codigo,{...cfg,questaoIds:['q2'],expectedRevision:1,requestId:'nova',confirmarNovaVersao:true});
console.log(JSON.stringify({caso:'nova_versao_herda_coluna',modo:novo.modoEdicao,original:codigo,nova:novo.sala.codigo,coluna:novo.sala.avaliacao.colunaPorTurma}));
const rev=await svc.criarSala(p,{...cfg,finalidade:'revisao',requestId:'rev'});
try {await svc.editarSala(p,rev.sala.codigo,{...cfg,avaliacao:{tituloAtividade:'Prova',disciplina:'Ciências',conteudo:''},expectedRevision:1,requestId:'ui'});}catch(e){console.log(JSON.stringify({caso:'payload_real_ui_revisao_avaliativa',status:e.status,message:e.message}));}
const live=await svc.criarSala(p,{...cfg,requestId:'live'});
const rem=await svc.editarSala(p,live.sala.codigo,{...cfg,modoAplicacao:'remota',prazoEmMs:2000,expectedRevision:1,requestId:'to_remote'});
try{const aoVivo=await svc.editarSala(p,live.sala.codigo,{...cfg,modoAplicacao:'ao_vivo',expectedRevision:rem.sala.revision,requestId:'to_live'});console.log(JSON.stringify({caso:'ao_vivo_remota_ao_vivo',modo:aoVivo.modoEdicao}));}catch(e){console.log(JSON.stringify({caso:'ao_vivo_remota_ao_vivo',status:e.status,code:e.code,message:e.message}));}
const dia=store.docs.get('professores/p/turmas/data');
dia.turmas[0].bimestres[1]={atividades:[{id:'NOTA_ORIGINAL',nome:'Avaliação anterior',max:10}],notas:{a1:{NOTA_ORIGINAL:7}}};
await store.set('professores/p/turmas/data',dia);
const nc=novo.sala.codigo;
await svc.store.transaction(async tx=>{const s=await tx.get(`aulaGamificadaSalas/${nc}`);const part=await tx.get(`aulaGamificadaSalas/${nc}/participantes/t1:a1`);tx.set(`aulaGamificadaSalas/${nc}`,{...s,fase:'encerrada'});tx.set(`aulaGamificadaSalas/${nc}/participantes/t1:a1`,{...part,entrouEmMs:1000});tx.set(`aulaGamificadaSalas/${nc}/respostas/1_t1:a1`,{rodada:1,participanteId:'t1:a1',resposta:{alternativaId:'A'},acertou:true,pontos:100});tx.set(`aulaGamificadaSalas/${nc}/avaliacao/estado`,{finalizada:true});});
const prev=await svc.sincronizarDiario(p,nc,{dryRun:true,expectedRevision:1,requestId:'prev_nova'});
console.log(JSON.stringify({caso:'previa_nova_aplicacao_alvo_coluna_anterior',novaSala:nc,previa:prev.previa}));
const sincronizacao=await svc.sincronizarDiario(p,nc,{expectedRevision:1,requestId:'sync_nova_propria'});
const diarioFinal=await store.get('professores/p/turmas/data');
console.log(JSON.stringify({caso:'sincronizacao_real_sintetica_nova_versao',sincronizacao,notas:diarioFinal.turmas[0].bimestres[1].notas.a1}));
