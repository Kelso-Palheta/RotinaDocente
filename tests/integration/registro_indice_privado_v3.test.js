import {it,expect,vi} from 'vitest';
import {criarRegistroAcessoServidor} from '@/infraestrutura/alunos/registroServidor';
it('501 documentos estrangeiros com UID forjado não entram na consulta/lista/limpeza da vítima',async()=>{
 const docs=new Map([['professores/vitima/turmas/data',{turmas:[{id:'t',alunos:[{id:'a',nome:'Ana Exemplo',dataNascimento:'1503'}]}]}]]);
 for(let n=0;n<501;n++)docs.set(`professores/atacante/colecao/x/vinculos/falso${n}`,{professorUid:'vitima'});
 const group=vi.fn(()=>{throw Error('Consulta global proibida.');});const colecoes=[];
 const snap=path=>({exists:docs.has(path),data:()=>docs.get(path)});
 const db={doc:path=>path,collectionGroup:group,collection:path=>{colecoes.push(path);return{where(){return this;},orderBy(){return this;},startAfter(){return this;},limit(){return this;},get:async()=>({docs:[...docs].filter(([p])=>p.startsWith(path+'/')&&p.slice(path.length+1).indexOf('/')===-1).map(([p,d])=>({id:p.split('/').at(-1),data:()=>d}))})};},runTransaction:async fn=>{
  const writes=[];const r=await fn({get:async p=>snap(p),set:(p,d)=>writes.push([p,d]),delete:p=>writes.push([p,null])});for(const[p,d]of writes)if(d)docs.set(p,d);else docs.delete(p);return r;
 }};
 const service=criarRegistroAcessoServidor(db);
 const acesso=await service.registrar('vitima',{turmaId:'t',alunoId:'a'});
 expect(docs.has(`professores/vitima/acessosAluno/${acesso.loginKey}`)).toBe(true);
 expect(await service.listar('vitima',{turmaId:'t'})).toEqual({logins:[{alunoId:'a',turmaId:'t',nome:'Ana Exemplo',login:'ana1503'}]});
 expect(await service.limpar('vitima')).toEqual({removidos:0});expect(group).not.toHaveBeenCalled();
 expect(colecoes.every(p=>p==='professores/vitima/acessosAluno')).toBe(true);
});
