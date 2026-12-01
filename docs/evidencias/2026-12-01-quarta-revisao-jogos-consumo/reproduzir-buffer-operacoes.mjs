import fs from 'node:fs';
import assert from 'node:assert/strict';
import { EstadoLeituraService } from '../../../frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js';
import { FirestoreRevisaoStore } from '../../../frontend/src/infraestrutura/revisao/FirestoreStore.js';
import { instrumentarFirestoreAdmin } from '../../../frontend/src/infraestrutura/consumo/firestoreAdmin.js';
import { criarTelemetriaServidor } from '../../../frontend/src/infraestrutura/consumo/telemetriaServidor.js';
import { executarComContextoConsumo, derivarIdentidadeAtor, obterContextoConsumo } from '../../../frontend/src/infraestrutura/consumo/contextoServidor.js';
const testSource=fs.readFileSync('tests/integration/consumo_r3_c1_gravacoes_diferidas.test.js','utf8');
const helper=testSource.slice(testSource.indexOf('function criarDbR3('),testSource.indexOf('function popularAluno('));
const criarDbR3=new Function('instrumentarFirestoreAdmin','FirestoreRevisaoStore','criarTelemetriaServidor','obterContextoConsumo',helper+'\nreturn criarDbR3;')(instrumentarFirestoreAdmin,FirestoreRevisaoStore,criarTelemetriaServidor,obterContextoConsumo);
const {docs,store,rawEvents}=criarDbR3();
const service=new EstadoLeituraService({store,agora:()=>5000});
const alunoA={...derivarIdentidadeAtor({tipo:'aluno',loginKey:'a'.repeat(64)}),responsavelUid:'prof_A'};
const alunoB={...derivarIdentidadeAtor({tipo:'aluno',loginKey:'b'.repeat(64)}),responsavelUid:'prof_B'};
const base='aulaGamificadaDocentes/prof_A/requisicoes/';
docs.set(base+'delete',{v:1});
await service.transaction(async tx=>{
 executarComContextoConsumo(alunoA,()=>{
  tx.set(base+'overwrite',{v:1});
  tx.create(base+'create',{v:'A'});
 });
 executarComContextoConsumo(alunoB,()=>{
  tx.set(base+'overwrite',{v:2});
  tx.delete(base+'delete');
 });
 tx.set(base+'neutro',{v:'neutro'});
});
const writes=rawEvents.filter(e=>e.gravacoes||e.exclusoes);
assert.equal(writes.length,4);
assert.equal(writes.filter(e=>e.atorUid===alunoA.atorUid&&e.responsavelUid==='prof_A'&&e.gravacoes===1).length,1);
assert.equal(writes.filter(e=>e.atorUid===alunoB.atorUid&&e.responsavelUid==='prof_B'&&e.gravacoes===1).length,1);
assert.equal(writes.filter(e=>e.atorUid===alunoB.atorUid&&e.responsavelUid==='prof_B'&&e.exclusoes===1).length,1);
assert.equal(writes.filter(e=>e.atorUid==='sistema_nao_atribuido'&&e.responsavelUid===null&&e.gravacoes===1).length,1);
assert.deepEqual(docs.get(base+'overwrite'),{v:2});
assert.deepEqual(docs.get(base+'create'),{v:'A'});
assert.equal(docs.has(base+'delete'),false);
assert.equal(JSON.stringify([...docs.values()]).includes('responsavelUid'),false);
console.log(JSON.stringify({caso:'overwrite_create_delete_identidades_distintas_neutro',status:'PASS',eventos:writes,documentos:[...docs.entries()]}));
