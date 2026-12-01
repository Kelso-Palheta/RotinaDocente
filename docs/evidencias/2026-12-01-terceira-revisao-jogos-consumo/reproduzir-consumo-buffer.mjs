import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { AulaGamificadaService } from '../../../frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js';
import { criarHandlerAulaGamificada } from '../../../frontend/src/infraestrutura/aula-gamificada/httpServidor.js';
import { FirestoreRevisaoStore } from '../../../frontend/src/infraestrutura/revisao/FirestoreStore.js';
import { instrumentarFirestoreAdmin } from '../../../frontend/src/infraestrutura/consumo/firestoreAdmin.js';
import { obterContextoConsumo } from '../../../frontend/src/infraestrutura/consumo/contextoServidor.js';
const root=process.cwd()+'/frontend/src/';
let src=fs.readFileSync(root+'infraestrutura/consumo/telemetriaServidor.js','utf8');
src=src.replace("import { after } from 'next/server';",'const after=()=>{};').replace("'@/dominio/consumo/metricas'",JSON.stringify(pathToFileURL(root+'dominio/consumo/metricas.js').href)).replace("'./contextoServidor'",JSON.stringify(pathToFileURL(root+'infraestrutura/consumo/contextoServidor.js').href));
const {criarTelemetriaServidor}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
// Reuse the new executor test's database/instrumentation fixture exactly, with no test/source edits.
const testSource=fs.readFileSync('tests/integration/consumo_r2_c1_c2.test.js','utf8');
const helperSource=testSource.slice(testSource.indexOf('function criarDbInstrumentado()'),testSource.indexOf("describe('R2-C1"));
const {criarDbInstrumentado,popularAlunoDoisProfessores}=new Function('instrumentarFirestoreAdmin','FirestoreRevisaoStore','criarTelemetriaServidor','obterContextoConsumo',helperSource+'\nreturn {criarDbInstrumentado,popularAlunoDoisProfessores};')(instrumentarFirestoreAdmin,FirestoreRevisaoStore,criarTelemetriaServidor,obterContextoConsumo);
const loginKey='f'.repeat(64);const {docs,store,rawEvents,enviados,flush}=criarDbInstrumentado();popularAlunoDoisProfessores(docs,loginKey);
const service=new AulaGamificadaService({store,agora:()=>5000,gerarCodigo:()=> 'CTXR01',gerarId:()=> 'id1'});
const {sala}=await service.criarSala({tipo:'professor',uid:'prof_A'},{titulo:'Prova remota',modalidade:'quiz',finalidade:'avaliativa',modoAplicacao:'remota',prazoEmMs:500000,turmaIds:['t_prof_A'],questaoIds:['q_prof_A'],tempoSegundos:60,avaliacao:{tituloAtividade:'Prova A',disciplina:'Historia',bimestre:1,anoLetivo:'2026',valorMaximo:10},requestId:'cr_sala'});
const handler=criarHandlerAulaGamificada({service,autenticar:async()=>({tipo:'aluno',loginKey})});
for(const [acao,body]of [['entrar',{}],['respostas',{rodada:1,resposta:{alternativaId:'A'},requestId:'resp1'}]]){
 const ini=rawEvents.length;
 const res=await handler(new Request(`http://localhost/api/aula-gamificada/salas/${sala.codigo}/${acao}`,{method:'POST',headers:{'content-type':'application/json',origin:'http://localhost','sec-fetch-site':'same-origin'},body:JSON.stringify(body)}),{params:Promise.resolve({partes:['salas',sala.codigo,acao]})});
 console.log(JSON.stringify({acao,status:res.status,retorno:await res.json(),eventos:rawEvents.slice(ini).map(e=>({leituras:e.leituras,gravacoes:e.gravacoes,responsavelUid:e.responsavelUid,tipoAtor:e.tipoAtor}))}));
}
await flush();console.log(JSON.stringify({caso:'telemetria_agregada',enviados}));
