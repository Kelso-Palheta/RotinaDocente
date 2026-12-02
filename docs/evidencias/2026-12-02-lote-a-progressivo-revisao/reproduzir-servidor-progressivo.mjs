import fs from 'node:fs';
import { RevisaoAutonomaService } from '../../../frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js';
import { criarHandlerRevisaoAutonoma } from '../../../frontend/src/infraestrutura/revisao-autonoma/httpServidor.js';
import { LoteBStore } from '../../../tests/helpers/loteBStore.js';
const ANA={tipo:'aluno',loginKey:'a'.repeat(64)};
const source=fs.readFileSync('tests/integration/revisao_autonoma_progressiva.test.js','utf8');
const helper=source.slice(source.indexOf('function criarAmbiente('),source.indexOf("describe('Revisão autônoma progressiva"));
const criarAmbiente=new Function('RevisaoAutonomaService','criarHandlerRevisaoAutonoma','LoteBStore','ANA',helper+'\nreturn criarAmbiente;')(RevisaoAutonomaService,criarHandlerRevisaoAutonoma,LoteBStore,ANA);
const {store,service,handler}=criarAmbiente({f:10,m:10,d:6});
const base={professorId:'p1',disciplina:'Ciências',anoEscolar:'8º ano',conteudo:'Ecologia'};
// Create/finish a genuine legacy schema1 session, preserving original API payload.
let old=(await service.criarSessao(ANA,{...base,dificuldade:'facil',quantidade:2,requestId:'legacy_original'})).sessao;
for(let i=0;i<2;i++){old=(await service.responder(ANA,old.id,{questaoId:old.questao.id,alternativaId:'B',expectedRevision:old.revision,requestId:'legacy_resp_'+i})).sessao;old=(await service.avancar(ANA,old.id,{expectedRevision:old.revision,requestId:'legacy_av_'+i})).sessao;}
const requestRepetir=new Request('http://localhost/api/revisao-autonoma/sessoes',{method:'POST',headers:{'content-type':'application/json',origin:'http://localhost'},body:JSON.stringify({...base,dificuldade:'facil',usarTodas:true,repetirSessaoId:old.id,requestId:'legacy_repetir_todas'})});
const respostaRepetir=await handler(requestRepetir);
const repetida=(await respostaRepetir.json()).sessao;
const retomarVazia=await handler(new Request(`http://localhost/api/revisao-autonoma/sessoes/${repetida.id}`));
console.log(JSON.stringify({caso:'repetir_schema1_usarTodas',httpStatus:respostaRepetir.status,retomarHttpStatus:retomarVazia.status,retomarResposta:await retomarVazia.json(),origemTotal:old.total,origemErros:old.erros,sessao:repetida,questoesSalvas:store.docs.get(`revisaoAutonomaAlunos/${ANA.loginKey}/sessoes/${repetida.id}`).questoes.length}));
// Real new V2 26-question snapshot: reach phase3 in order and open harder star before easier siblings.
let v2=(await service.criarSessao(ANA,{...base,estrategia:'progressiva',usarTodas:true,estrelasPorFase:3,novaTentativa:true,requestId:'v2_progressao'})).sessao;
for(let fase=0;fase<2;fase++){
 for(const ev of v2.eventos){v2=(await service.abrir(ANA,v2.id,{eventoId:ev.id,expectedRevision:v2.revision,requestId:`f${fase}_${ev.id}_abr`})).sessao;v2=(await service.responder(ANA,v2.id,{eventoId:ev.id,questaoId:v2.aberto.questao.id,alternativaId:'A',expectedRevision:v2.revision,requestId:`f${fase}_${ev.id}_resp`})).sessao;v2=(await service.confirmar(ANA,v2.id,{eventoId:ev.id,expectedRevision:v2.revision,requestId:`f${fase}_${ev.id}_conf`})).sessao;}
 v2=(await service.avancar(ANA,v2.id,{expectedRevision:v2.revision,requestId:`f${fase}_av`})).sessao;
}
const salvo=store.docs.get(`revisaoAutonomaAlunos/${ANA.loginKey}/sessoes/${v2.id}`);
const fasesAntes=salvo.fases[2].eventos.map(ev=>({id:ev.id,estado:ev.estado,nivel:salvo.questoes.find(q=>q.id===ev.questaoId).dificuldade}));
const evDificilPrimeiro=v2.eventos[2];
v2=(await service.abrir(ANA,v2.id,{eventoId:evDificilPrimeiro.id,expectedRevision:v2.revision,requestId:'abre_medio_antes_facil'})).sessao;
console.log(JSON.stringify({caso:'v2_progressao_intrafase',fase:3,eventosAntes:fasesAntes,aberto:{eventoId:v2.aberto.eventoId,questaoId:v2.aberto.questao.id,nivel:salvo.questoes.find(q=>q.id===v2.aberto.questao.id).dificuldade}}));
