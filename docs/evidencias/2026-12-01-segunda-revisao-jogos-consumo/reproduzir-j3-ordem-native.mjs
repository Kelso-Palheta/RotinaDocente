import { AulaGamificadaService } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js';
import { LoteBStore } from '/Users/kelsopalheta/Developer/RotinaDocente/tests/helpers/loteBStore.js';
class StoreComOrdemFirestore extends LoteBStore {
 transaction(fn){return super.transaction(tx=>{let escreveu=false;const wrapper={...tx};for(const k of ['get','list']) wrapper[k]=async(...args)=>{if(escreveu)throw Error('Todas as leituras devem preceder as escritas da transação.');return tx[k](...args);};for(const k of ['set','create','delete'])wrapper[k]=(...args)=>{escreveu=true;return tx[k](...args);};return fn(wrapper);});}
}
let seq=0;const store=new StoreComOrdemFirestore(),p={tipo:'professor',uid:'p'},aluno={tipo:'aluno',loginKey:'a'.repeat(64)};
const svc=new AulaGamificadaService({store,agora:()=>1000,gerarCodigo:()=>`PRV${++seq}AAA`,gerarId:()=>`id${++seq}`});
store.docs.set('professores/p/turmas/data',{turmas:[{id:'t1',anoLetivo:2026,alunos:[{id:'a1',nome:'A'}],bimestres:{1:{atividades:[],notas:{}}}}]});
store.docs.set(`alunoLogin/${aluno.loginKey}/vinculos/p`,{professorUid:'p',turmaId:'t1',alunoId:'a1',revogado:false});
for(const q of ['q1','q2'])store.docs.set(`aulaGamificadaDocentes/p/questoes/${q}`,{id:q,status:'revisada',revision:1,disciplina:'Ciências',anoEscolar:'1º ano',conteudo:'Ecologia',tipo:'multipla_escolha',dificuldade:'medio',enunciado:'Questão?',alternativas:[{id:'A',texto:'Sim'},{id:'B',texto:'Não'}],respostaCorreta:'A',explicacao:'Ok'});
const cfg={titulo:'Sala',modalidade:'quiz',turmaIds:['t1'],questaoIds:['q1'],tempoSegundos:60,finalidade:'avaliativa',avaliacao:{tituloAtividade:'Prova',disciplina:'Ciências',bimestre:1,anoLetivo:'2026',valorMaximo:10}};
const {sala}=await svc.criarSala(p,{...cfg,requestId:'criar'});
const rem=await svc.editarSala(p,sala.codigo,{...cfg,modoAplicacao:'remota',prazoEmMs:2000,expectedRevision:1,requestId:'para_remota'});
const persistida=await store.get(`aulaGamificadaSalas/${sala.codigo}`);
console.log(JSON.stringify({caso:'apos_transicao_remota',codigo:sala.codigo,versaoLeituraPersistida:persistida.versaoLeitura,agregadosExistem:!!await store.get(`aulaGamificadaSalas/${sala.codigo}/projecoes/agregados`)}));
await svc.comandar(p,sala.codigo,{acao:'encerrar_sala',rodada:1,expectedRevision:rem.sala.revision,requestId:'encerrar_sem_entrada'});
const antes=JSON.stringify([...store.docs]);
try {await svc.editarSala(p,sala.codigo,{...cfg,questaoIds:['q2'],modoAplicacao:'ao_vivo',expectedRevision:rem.sala.revision + 1,confirmarNovaVersao:true,requestId:'nova_ao_vivo'});console.log(JSON.stringify({caso:'nova_versao_remota_para_ao_vivo',sucesso:true}));}
catch(e){console.log(JSON.stringify({caso:'nova_versao_remota_para_ao_vivo',sucesso:false,erro:e.message,rollbackIntegro:antes===JSON.stringify([...store.docs])}));}
