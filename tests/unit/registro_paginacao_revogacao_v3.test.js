import {it,expect} from 'vitest';
import {RegistroAcessoAlunoService} from '@/aplicacao/alunos/RegistroAcessoAlunoService';
function fixture(quantidade,ativo){
 const docs=new Map(),keys=Array.from({length:quantidade},(_,n)=>n.toString(16).padStart(64,'0'));
 const alunos=ativo?keys.map((_,n)=>({id:`a${n}`,nome:`Aluno${n} Exemplo`,dataNascimento:'1503'})):[];
 docs.set('professores/p/turmas/data',{turmas:ativo?[{id:'t',alunos}]:[]});
 keys.forEach((key,n)=>{docs.set(`alunoLogin/${key}`,{nome:`Aluno${n} Exemplo`,login:`aluno${n}1503`});docs.set(`alunoLogin/${key}/vinculos/p`,{professorUid:'p',turmaId:'t',alunoId:`a${n}`});});
 const service=new RegistroAcessoAlunoService({transaction:async fn=>fn({get:async p=>docs.get(p),delete:p=>docs.delete(p)}),listarVinculos:async(_uid,{cursor}={})=>{
  const pendentes=keys.filter(k=>(!cursor||k>cursor)&&docs.has(`alunoLogin/${k}/vinculos/p`));const lote=pendentes.slice(0,200);
  return{vinculos:lote.map(k=>({path:`alunoLogin/${k}/vinculos/p`,data:docs.get(`alunoLogin/${k}/vinculos/p`)})),proximoCursor:pendentes.length>200?lote.at(-1):null};
 }});return{service,docs,keys};
}
it('lista 600 acessos legítimos sem truncar nem bloquear a conta',async()=>{
 const {service}=fixture(600,true);expect((await service.listar('p',{turmaId:'t'})).logins).toHaveLength(600);
});
it('limpa 600 órfãos por páginas sem ficar presa no limite500 ou apagar identidade',async()=>{
 const {service,docs,keys}=fixture(600,false);let resultado,total=0,cursor;
 do{resultado=await service.limpar('p',{cursor});total+=resultado.removidos;cursor=resultado.cursor;}while(resultado.continuar);
 expect(total).toBe(600);expect(keys.every(k=>docs.has(`alunoLogin/${k}`))).toBe(true);expect(keys.some(k=>docs.has(`alunoLogin/${k}/vinculos/p`))).toBe(false);
});
it('revoga vínculo legado sem alunoId quando a turma deixou de existir no Diário',async()=>{
 const {service,docs,keys}=fixture(1,false);docs.set(`alunoLogin/${keys[0]}/vinculos/p`,{professorUid:'p',turmaId:'t'});
 expect(await service.limpar('p')).toEqual({removidos:1});expect(docs.has(`alunoLogin/${keys[0]}`)).toBe(true);
});
it('com turma ativa, revoga só candidato legado ausente do roster e preserva acesso ativo',async()=>{
 const {gerarLoginKey}=await import('@/utils/diario/loginAluno');const ativa=await gerarLoginKey('ana1503'),removida=await gerarLoginKey('bruna1603');
 const docs=new Map([['professores/p/turmas/data',{turmas:[{id:'t',alunos:[{id:'a',nome:'Ana Exemplo',dataNascimento:'1503'}]}]}],[`alunoLogin/${ativa}/vinculos/p`,{professorUid:'p',turmaId:'t'}],[`alunoLogin/${removida}/vinculos/p`,{professorUid:'p',turmaId:'t'}],[`alunoLogin/${ativa}`,{nome:'Ana Exemplo',login:'ana1503'}],[`alunoLogin/${removida}`,{nome:'Bruna Exemplo',login:'bruna1603'}]]);
 const service=new RegistroAcessoAlunoService({transaction:async fn=>fn({get:async p=>docs.get(p),delete:p=>docs.delete(p)}),listarVinculos:async()=>[]});
 expect(await service.limpar('p',{loginKeys:[ativa,removida]})).toEqual({removidos:1});
 expect(docs.has(`alunoLogin/${ativa}/vinculos/p`)).toBe(true);expect(docs.has(`alunoLogin/${removida}/vinculos/p`)).toBe(false);
});
