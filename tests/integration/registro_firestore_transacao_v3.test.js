import { it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { criarRegistroAcessoServidor } from '@/infraestrutura/alunos/registroServidor';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(host&&!/^(localhost|127\.0\.0\.1):\d+$/.test(host))throw new Error('Somente emulador local.');
const require=createRequire(new URL('../../frontend/package.json',import.meta.url));
it.skipIf(!host)('Firestore real: concorrência não sobrescreve identidade, nem mistura rosters; limpeza preserva aluno ativo',async()=>{
 const {initializeApp,deleteApp}=require('firebase-admin/app');const {getFirestore}=require('firebase-admin/firestore');
 const app=initializeApp({projectId:'demo-rotina-registro-transacao-v3'},'registro-v3-'+Date.now());const db=getFirestore(app);
 try{
  for(const [uid,nome]of [['p','Ana Exemplo'],['q','Ana Outra']])await db.doc(`professores/${uid}/turmas/data`).set({turmas:[{id:'t',alunos:[{id:'a',nome,dataNascimento:'1503'}]}]});
  const service=criarRegistroAcessoServidor(db);
  const resultados=await Promise.all(['p','q'].map(uid=>service.registrar(uid,{turmaId:'t',alunoId:'a'})));
  expect(new Set(resultados.map(r=>r.loginKey)).size).toBe(2);
  const identidades=await Promise.all(resultados.map(r=>db.doc(`alunoLogin/${r.loginKey}`).get()));
  expect(new Set(identidades.map(d=>d.data().nome))).toEqual(new Set(['Ana Exemplo','Ana Outra']));
  expect(await service.listar('p',{turmaId:'t'})).toEqual({logins:[{alunoId:'a',turmaId:'t',nome:'Ana Exemplo',login:resultados[0].login}]});
  const orfao='f'.repeat(64);
  await db.doc(`alunoLogin/${orfao}/vinculos/p`).set({professorUid:'p',turmaId:'removida',alunoId:'b'});
  await db.doc(`professores/p/acessosAluno/${orfao}`).set({professorUid:'p',turmaId:'removida',alunoId:'b'});
  expect(await service.limpar('p')).toEqual({removidos:1});
  expect((await db.doc(`alunoLogin/${resultados[0].loginKey}/vinculos/p`).get()).exists).toBe(true);
 }finally{await db.terminate();await deleteApp(app);}
},20000);
