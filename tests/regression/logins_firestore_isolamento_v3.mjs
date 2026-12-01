/** Somente emulador local explícito; nenhuma credencial ou dado real. */
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^(127\.0\.0\.1|localhost):\d+$/.test(host))throw Error('Emulador local obrigatório.');
const project='demo-rotina-seguranca-v3',root=`http://${host}/v1/projects/${project}/databases/(default)/documents`;
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const token=uid=>`${b64({alg:'none',typ:'JWT'})}.${b64({iss:`https://securetoken.google.com/${project}`,aud:project,sub:uid,user_id:uid,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{sign_in_provider:'custom'}})}.`;
const call=(path,uid,method='GET',body)=>fetch(root+path,{method,headers:{Authorization:`Bearer ${uid==='owner'?'owner':token(uid)}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
const write=(uid,path,data)=>call(':commit',uid,'POST',{writes:[{update:{name:`projects/${project}/databases/(default)/documents/${path}`,fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{stringValue:v}]))}}]});
before(async()=>{
 for(const [path,data]of [['alunoLogin/lk',{nome:'Sintético',login:'sintetico'}],['alunoLogin/lk/vinculos/p',{professorUid:'p',turmaId:'t',alunoId:'a'}],['professores/outro/privado/x/vinculos/p',{segredo:'privado'}]]){
  const r=await write('owner',path,data);assert.equal(r.status,200,await r.text());
 }
});
test('identidade global não é lida/listada/criada/alterada/excluída por SDK, mesmo com vínculo',async()=>{
 for(const uid of ['p','outro']){
  assert.equal((await call('/alunoLogin/lk',uid)).status,403);
  assert.equal((await write(uid,'alunoLogin/lk',{nome:'Forjado'})).status,403);
  assert.equal((await write(uid,'alunoLogin/novo',{nome:'Forjado'})).status,403);
  assert.equal((await call('/alunoLogin/lk',uid,'DELETE')).status,403);
  assert.equal((await call(':runQuery',uid,'POST',{structuredQuery:{from:[{collectionId:'alunoLogin'}]}})).status,403);
 }
});
test('vínculo próprio pode ser lido/excluído; SDK não cria, altera ou assume vínculo alheio',async()=>{
 assert.equal((await call('/alunoLogin/lk/vinculos/p','p')).status,200);
 assert.equal((await call('/alunoLogin/lk/vinculos/p','outro')).status,403);
 assert.equal((await write('p','alunoLogin/lk/vinculos/p',{professorUid:'p',turmaId:'forjada',alunoId:'a'})).status,403);
 assert.equal((await write('p','alunoLogin/lk/vinculos/novo',{professorUid:'p'})).status,403);
 assert.equal((await call('/alunoLogin/lk/vinculos/p','outro','DELETE')).status,403);
 assert.equal((await call('/alunoLogin/lk/vinculos/p','p','DELETE')).status,200);
});
test('wildcard de collection-group não abre subcoleção privada de outro professor com mesmo ID',async()=>{
 assert.equal((await call('/professores/outro/privado/x/vinculos/p','p')).status,403);
 assert.equal((await call('/professores/outro/privado/x/vinculos/p','p','DELETE')).status,403);
});
