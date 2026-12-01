/** Exclusivamente emulador local; nenhum dado de produção. */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^(127\.0\.0\.1|localhost):\d+$/.test(host))throw Error('Emulador local explícito obrigatório.');
const project='demo-rotina-seguranca-v3';
const root=`http://${host}/v1/projects/${project}/databases/(default)/documents`;
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const token=uid=>`${b64({alg:'none',typ:'JWT'})}.${b64({iss:`https://securetoken.google.com/${project}`,aud:project,sub:uid,user_id:uid,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{sign_in_provider:'custom'}})}.`;
const call=(path,uid,method='GET',body)=>fetch(root+path,{method,headers:{Authorization:`Bearer ${uid==='owner'?'owner':token(uid)}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
const write=(path)=>({update:{name:`projects/${project}/databases/(default)/documents/${path}`,fields:{nome:{stringValue:'Sintético'},nota:{integerValue:'0'}}}});
const commit=(uid,path)=>call(':commit',uid,'POST',{writes:[write(path)]});
before(async()=>{
 for(const p of ['notasAluno/p_t_a','professores/p/notasAluno/v2_proprio','professores/p_a/notasAluno/v2_outro']){
  const r=await commit('owner',p);assert.equal(r.status,200,await r.text());
 }
});
test('coleção global legada nega leitura, escrita, exclusão e consulta a qualquer professor',async()=>{
 for(const uid of ['p','p_a','outro']){
  assert.equal((await call('/notasAluno/p_t_a',uid)).status,403);
  assert.equal((await commit(uid,'notasAluno/p_t_a')).status,403);
  assert.equal((await call('/notasAluno/p_t_a',uid,'DELETE')).status,403);
  const q={structuredQuery:{from:[{collectionId:'notasAluno'}]}};
  assert.equal((await call(':runQuery',uid,'POST',q)).status,403);
 }
});
test('proprietário mantém leitura, criação, atualização, consulta e exclusão privadas',async()=>{
 assert.equal((await call('/professores/p/notasAluno/v2_proprio','p')).status,200);
 assert.equal((await commit('p','professores/p/notasAluno/v2_novo')).status,200);
 assert.equal((await commit('p','professores/p/notasAluno/v2_proprio')).status,200);
 const q={structuredQuery:{from:[{collectionId:'notasAluno'}]}};
 assert.equal((await call('/professores/p:runQuery','p','POST',q)).status,200);
 assert.equal((await call('/professores/p/notasAluno/v2_novo','p','DELETE')).status,200);
});
test('outro UID e prefixos semelhantes não permitem ler/listar/criar/alterar/excluir notas',async()=>{
 for(const uid of ['p_a','outro']){
  assert.equal((await call('/professores/p/notasAluno/v2_proprio',uid)).status,403);
  assert.equal((await commit(uid,'professores/p/notasAluno/v2_proprio')).status,403);
  assert.equal((await commit(uid,'professores/p/notasAluno/v2_intruso')).status,403);
  assert.equal((await call('/professores/p/notasAluno/v2_proprio',uid,'DELETE')).status,403);
  assert.equal((await call('/professores/p:runQuery',uid,'POST',{structuredQuery:{from:[{collectionId:'notasAluno'}]}})).status,403);
 }
 assert.equal((await call('/professores/p_a/notasAluno/v2_outro','p')).status,403);
});
