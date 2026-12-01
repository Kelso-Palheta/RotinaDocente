import {it,expect} from 'vitest';
import {RegistroAcessoAlunoService} from '@/aplicacao/alunos/RegistroAcessoAlunoService';
it('lista login legado de vínculo próprio sem alunoId somente com nome único no roster privado',async()=>{
 const docs=new Map([['professores/p/turmas/data',{turmas:[{id:'t',alunos:[{id:'a',nome:'Ana Exemplo'}]}]}],['alunoLogin/legado',{nome:'Ana Exemplo',login:'anaexemplo1503'}]]);
 docs.set('alunoLogin/legado/vinculos/p',{professorUid:'p',turmaId:'t'});
 const service=new RegistroAcessoAlunoService({transaction:async fn=>fn({get:async p=>docs.get(p)}),listarVinculos:async()=>[{path:'alunoLogin/legado/vinculos/p',data:{professorUid:'p',turmaId:'t'}}]});
 expect(await service.listar('p',{turmaId:'t'})).toEqual({logins:[{alunoId:'a',turmaId:'t',nome:'Ana Exemplo',login:'anaexemplo1503'}]});
});
