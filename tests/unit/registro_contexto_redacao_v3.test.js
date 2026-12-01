import {it,expect} from 'vitest';
import {RegistroAcessoAlunoService} from '@/aplicacao/alunos/RegistroAcessoAlunoService';
import {gerarLoginKey} from '@/utils/diario/loginAluno';
it('modo redação preserva contexto mesmo se o cliente tentar desligar a proteção',async()=>{
 const key=await gerarLoginKey('ana1503'),writes=[];
 const docs=new Map([['professores/p/turmas/data',{turmas:[{id:'t',alunos:[{id:'a',nome:'Ana Exemplo',dataNascimento:'1503'}]}]}],[`alunoLogin/${key}`,{nome:'Ana Exemplo',login:'ana1503'}],[`alunoLogin/${key}/vinculos/p`,{professorUid:'p',turmaId:'outra',alunoId:'a'}]]);
 const service=new RegistroAcessoAlunoService({transaction:async fn=>fn({get:async p=>docs.get(p),set:(...args)=>writes.push(args)})});
 await expect(service.registrar('p',{turmaId:'t',alunoId:'a',modulo:'redacao',preservarContexto:false})).rejects.toMatchObject({status:409});expect(writes).toEqual([]);
});
