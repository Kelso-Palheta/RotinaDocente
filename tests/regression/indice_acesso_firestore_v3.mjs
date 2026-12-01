import {test,before} from 'node:test';
import assert from 'node:assert/strict';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^(localhost|127\.0\.0\.1):\d+$/.test(host))throw Error('Emulador local obrigatório.');
const project='demo-rotina-seguranca-v3',root=`http://${host}/v1/projects/${project}/databases/(default)/documents`,b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const token=uid=>`${b64({alg:'none',typ:'JWT'})}.${b64({iss:`https://securetoken.google.com/${project}`,aud:project,sub:uid,user_id:uid,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{sign_in_provider:'custom'}})}.`;
const call=(path,uid,method='GET',body)=>fetch(root+path,{method,headers:{Authorization:`Bearer ${uid==='owner'?'owner':token(uid)}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
const write=(path,uid)=>call(':commit',uid,'POST',{writes:[{update:{name:`projects/${project}/databases/(default)/documents/${path}`,fields:{professorUid:{stringValue:'p'}}}}]});
before(async()=>assert.equal((await write('professores/p/acessosAluno/existente','owner')).status,200));
test('SDK não cria/altera/exclui índice do registro, inclusive no próprio UID e subcoleções',async()=>{
 assert.equal((await call('/professores/p/acessosAluno/existente','p')).status,200);
 assert.equal((await call('/professores/p/acessosAluno/existente','outro')).status,403);
 for(const path of ['professores/p/acessosAluno/existente','professores/p/acessosAluno/novo','professores/p/acessosAluno/existente/filhos/bypass'])assert.equal((await write(path,'p')).status,403);
 assert.equal((await call('/professores/p/acessosAluno/existente','p','DELETE')).status,403);
 assert.equal((await write('professores/p/acessosAluno/forjado','outro')).status,403);
});
