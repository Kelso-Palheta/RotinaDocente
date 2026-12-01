import { it, expect } from 'vitest';
import { RegistroAcessoAlunoService } from '@/aplicacao/alunos/RegistroAcessoAlunoService';
it('lista apenas identidade do próprio roster e ignora caminhos/UIDs/contextos forjados', async () => {
 const leituras=[];
 const docs=new Map([['professores/p/turmas/data',{turmas:[{id:'t',alunos:[{id:'a',nome:'Ana Exemplo',dataNascimento:'1503'}]}]}],['alunoLogin/own',{nome:'Ana Exemplo',login:'ana1503'}],['alunoLogin/foreign',{nome:'Nome Privado',login:'privado'}]]);
 docs.set('alunoLogin/own/vinculos/p',{professorUid:'p',turmaId:'t',alunoId:'a'});
 const service=new RegistroAcessoAlunoService({transaction:async fn=>fn({get:async path=>{leituras.push(path);return docs.get(path)||null;}}),listarVinculos:async()=>[
 {path:'alunoLogin/own/vinculos/p',data:{professorUid:'p',turmaId:'t',alunoId:'a'}},
 {path:'alunoLogin/foreign/vinculos/outra',data:{professorUid:'p',turmaId:'t',alunoId:'a'}},
 {path:'alunoLogin/foreign/vinculos/p',data:{professorUid:'p',turmaId:'alheia',alunoId:'a'}},
 ]});
 expect(await service.listar('p',{turmaId:'t'})).toEqual({logins:[{alunoId:'a',turmaId:'t',nome:'Ana Exemplo',login:'ana1503'}]});
 expect(leituras).not.toContain('alunoLogin/foreign');
});
