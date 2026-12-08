/** Execução isolada e sem credenciais reais: FIRESTORE_EMULATOR_HOST=127.0.0.1:PORT node --test este-arquivo. */
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^(127\.0\.0\.1|localhost):\d+$/.test(host))throw Error('Teste exige emulador local explícito.');
const project=process.env.GCLOUD_PROJECT||'demo-rotina-cofre';
if(!project.startsWith('demo-'))throw Error('Projeto sintético demo obrigatório.');
const base=`http://${host}/v1/projects/${project}/databases/(default)/documents`;
const doc=createHash('sha256').update('firebase:prof-cofre').digest('hex');
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const token=uid=>`${b64({alg:'none',typ:'JWT'})}.${b64({iss:`https://securetoken.google.com/${project}`,aud:project,sub:uid,user_id:uid,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{sign_in_provider:'custom'}})}.`;
const request=(path,uid,method='GET',body)=>fetch(base+path,{method,headers:{'Content-Type':'application/json',...(uid?{Authorization:`Bearer ${uid==='owner'?'owner':token(uid)}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
const registro={fields:{owner:{stringValue:'firebase:prof-cofre'},ciphertext:{stringValue:'somente-envelope-sintetico'}}};
before(async()=>{const r=await request(`/ai_credential_vault/${doc}`,'owner','PATCH',registro);assert.equal(r.status,200,await r.text());});
test('SDK não lê, enumera, cria, altera ou apaga cofre, nem dono autenticado',async()=>{
 for(const uid of [null,'prof-cofre','outro-professor','aluno-sintetico']){
  for(const [path,method,body] of [[`/ai_credential_vault/${doc}`,'GET'],['/ai_credential_vault','GET'],['/ai_credential_vault/nova','PATCH',registro],[`/ai_credential_vault/${doc}`,'PATCH',registro],[`/ai_credential_vault/${doc}`,'DELETE']]){
   const r=await request(path,uid,method,body);assert.equal(r.status,403,`${uid||'anonimo'} ${method} ${path}: ${await r.text()}`);
  }
 }
});
test('somente Admin pode consultar registro e subcoleções também são privadas',async()=>{
 assert.equal((await request(`/ai_credential_vault/${doc}`,'owner')).status,200);
 const path=`/ai_credential_vault/${doc}/historico/sintetico`;
 assert.equal((await request(path,'owner','PATCH',registro)).status,200);
 assert.equal((await request(path,'prof-cofre')).status,403);
});
