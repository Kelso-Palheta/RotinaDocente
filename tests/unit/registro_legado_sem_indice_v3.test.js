import {it,expect,vi} from 'vitest';
import {RegistroAcessoAlunoService} from '@/aplicacao/alunos/RegistroAcessoAlunoService';
import {gerarLoginKey} from '@/utils/diario/loginAluno';
it('recupera login DDMM de vínculo próprio legado sem índice, a partir do roster ISO atual',async()=>{
 const key=await gerarLoginKey('ana1503'),set=vi.fn();
 const docs=new Map([['professores/p/turmas/data',{turmas:[{id:'t',alunos:[{id:'a',nome:'Ana Exemplo',dataNascimento:'2008-03-15'}]}]}],[`alunoLogin/${key}/vinculos/p`,{professorUid:'p',turmaId:'t'}],[`alunoLogin/${key}`,{nome:'Ana Exemplo',login:'ana1503'}]]);
 const service=new RegistroAcessoAlunoService({transaction:async fn=>fn({get:async p=>docs.get(p),set}),listarVinculos:async()=>[]});
 expect(await service.listar('p',{turmaId:'t'})).toEqual({logins:[{alunoId:'a',turmaId:'t',nome:'Ana Exemplo',login:'ana1503'}]});
 expect(set).not.toHaveBeenCalled();
});
