import {it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {FirestoreFormulariosStore} from '@/infraestrutura/formularios/FirestoreStore';
import {AplicacoesService} from '@/aplicacao/formularios/AplicacoesService';
import {criarModeloJogosEstudantes} from '@/dominio/formularios/modelosJogosEscolares';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(host&&!/^(127\.0\.0\.1|localhost):\d+$/.test(host))throw Error('Somente emulador local.');
const require=createRequire(new URL('../../frontend/package.json',import.meta.url));
it.skipIf(!host)('configurações concorrentes e replay usam transação real preservando respostas',async()=>{
 const {initializeApp,deleteApp}=require('firebase-admin/app'),{getFirestore}=require('firebase-admin/firestore');
 const app=initializeApp({projectId:'demo-rotina-nota'},`nota-${Date.now()}`),db=getFirestore(app);
 try{
 const ap={id:'ap-nota',ownerUid:'prof-nota',formId:'f-nota',versaoId:'v',revisao:1,estado:'encerrada'};
 await db.doc('aplicacoesFormularios/ap-nota').set(ap);
 await db.doc('formulariosPedagogicos/f-nota/versoes/v').set(criarModeloJogosEstudantes());
 const resposta={versaoId:'v',respostas:{b_engajamento:5,b_empenho:5,b_combinados:5,b_organizacao:5,b_equipe:5,b_respeito:5,b_esportivo:5}};
 await db.doc('aplicacoesFormularios/ap-nota/respostas/d').set(resposta);
 const service=new AplicacoesService({store:new FirestoreFormulariosStore({db})}),ator={tipo:'professor',uid:'prof-nota'};
 const body={expectedRevision:1,valorMaximo:2,requestId:'config-nota'};
 const resultados=await Promise.all([service.configurarCalculoNota(ator,ap.id,body),service.configurarCalculoNota(ator,ap.id,body)]);
 expect(resultados.filter(r=>!r.replay)).toHaveLength(1);
 const antes=(await db.doc('aplicacoesFormularios/ap-nota').get()).updateTime;
 await service.configurarCalculoNota(ator,ap.id,body);
 expect((await db.doc('aplicacoesFormularios/ap-nota').get()).updateTime.isEqual(antes)).toBe(true);
 const concorrentes=await Promise.allSettled([2,5].map((max,i)=>service.configurarCalculoNota(ator,ap.id,{expectedRevision:2,valorMaximo:max,requestId:`alterar-${i}`})));
 expect(concorrentes.filter(r=>r.status==='fulfilled')).toHaveLength(1);
 expect(concorrentes.find(r=>r.status==='rejected').reason.status).toBe(409);
 expect((await db.doc('aplicacoesFormularios/ap-nota/respostas/d').get()).data()).toEqual(resposta);
 expect((await db.collection('aplicacoesFormularios/ap-nota/operacoes').get()).size).toBe(2);
 }finally{await deleteApp(app);}
},30000);
