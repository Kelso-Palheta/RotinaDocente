import {describe,it,expect,afterAll} from 'vitest';
import {createRequire} from 'node:module';
import {FirestoreStore} from '@/infraestrutura/aula-gamificada/FirestoreStore';
import {AulaGamificadaService} from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import {cenarioLoteB} from '../helpers/loteBCenario';
const host=process.env.FIRESTORE_EMULATOR_HOST;
const local=!!host&&/^(127\.0\.0\.1|localhost):\d+$/.test(host);
if(host&&!local)throw Error('Teste permitido apenas em emulador local explícito.');
const require=createRequire(new URL('../../frontend/package.json',import.meta.url));
let app;
afterAll(async()=>{if(app)await require('firebase-admin/app').deleteApp(app);});
describe.skipIf(!local)('Lote B — contrato real do Firebase Admin em emulador',()=>{
 it('bootstrap, snapshot readOnly e respostas concorrentes preservam dois alunos',async()=>{
  const {initializeApp}=require('firebase-admin/app'),{getFirestore}=require('firebase-admin/firestore');
  app=initializeApp({projectId:'demo-rotina-lote-b'},'lote-b-'+Date.now());const db=getFirestore(app),c=cenarioLoteB();const batch=db.batch();for(const[p,d]of c.store.docs)batch.set(db.doc(p),d);await batch.commit();
  const store=new FirestoreStore(db),s=new AulaGamificadaService({store,agora:()=>1000});await s.estado(c.professor,'LTB001');
  await Promise.all(c.alunos.map((a,i)=>s.responder(a,'LTB001',{rodada:1,requestId:`resp${i}`,resposta:{alternativaId:'B'}})));
  const d=await s.estado(c.professor,'LTB001');expect(d.estado.respondentes).toHaveLength(2);expect((await store.get('aulaGamificadaSalas/LTB001')).revision).toBe(1);expect((await store.get('aulaGamificadaSalas/LTB001')).versaoLeitura).toBe(3);
  const before=(await store.get('aulaGamificadaSalas/LTB001')).versaoLeitura;await s.responder(c.alunos[0],'LTB001',{rodada:1,requestId:'resp0',resposta:{alternativaId:'B'}});expect((await store.get('aulaGamificadaSalas/LTB001')).versaoLeitura).toBe(before);
 },20000);
 it('regras negam acesso direto às três projeções, inclusive para professor proprietário',async()=>{
  const b64=v=>Buffer.from(JSON.stringify(v)).toString('base64url'),project='demo-rotina-lote-b';
  const jwt=uid=>`${b64({alg:'none',typ:'JWT'})}.${b64({aud:project,iss:`https://securetoken.google.com/${project}`,sub:uid,user_id:uid,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{sign_in_provider:'custom'}})}.`;
  for(const papel of ['publica','docente','agregados'])for(const uid of ['prof','aluno','outro']){const r=await fetch(`http://${host}/v1/projects/${project}/databases/(default)/documents/aulaGamificadaSalas/LTB001/projecoes/${papel}`,{headers:{Authorization:`Bearer ${jwt(uid)}`}});expect(r.status).toBe(403);}
 });
});
it.skipIf(!local)('contenda real do SDK com30 respostas simultâneas não perde atualização',async()=>{
 const {getFirestore}=require('firebase-admin/firestore'),db=getFirestore(app),c=cenarioLoteB(30),batch=db.batch(),codigo='CTN030';
 for(const[p,d]of c.store.docs)batch.set(db.doc(p.replace('LTB001',codigo)),d.codigo?{...d,codigo}:d);await batch.commit();
 const store=new FirestoreStore(db),service=new AulaGamificadaService({store,agora:()=>1000});await service.estado(c.professor,codigo);let tentativas=0;const transacao=store.transaction.bind(store);store.transaction=fn=>transacao(tx=>{tentativas++;return fn(tx);});
 const inicio=Date.now(),latencias=[];const rs=await Promise.allSettled(c.alunos.map(async(a,i)=>{const t=Date.now();await service.responder(a,codigo,{rodada:1,requestId:`concorrente${i}`,resposta:{alternativaId:'B'}});latencias.push(Date.now()-t);}));
 expect(rs.filter(r=>r.status==='rejected')).toEqual([]);const estado=(await service.estado(c.professor,codigo)).estado;expect(estado.respondentes).toHaveLength(30);expect((await store.get(`aulaGamificadaSalas/${codigo}`)).versaoLeitura).toBe(31);latencias.sort((a,b)=>a-b);console.info('CONTENCAO_SDK_LOTE_B='+JSON.stringify({alunos:30,tentativas,duracaoMs:Date.now()-inicio,p95Ms:latencias[Math.floor(latencias.length*.95)]}));
},60000);
