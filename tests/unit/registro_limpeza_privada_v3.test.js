import {it,expect} from 'vitest';
import {RegistroAcessoAlunoService} from '@/aplicacao/alunos/RegistroAcessoAlunoService';
it('limpeza só remove vínculo próprio comprovadamente órfão; preserva ativo, desconhecido e identidade',async()=>{
 const docs=new Map([['professores/p/turmas/data',{turmas:[{id:'t',alunos:[{id:'a'}]}]}],['alunoLogin/ativo/vinculos/p',{professorUid:'p',turmaId:'t',alunoId:'a'}],['alunoLogin/orfao/vinculos/p',{professorUid:'p',turmaId:'removida',alunoId:'b'}],['alunoLogin/legado/vinculos/p',{professorUid:'p',turmaId:'t'}]]);
 const removidos=[];
 const service=new RegistroAcessoAlunoService({transaction:async fn=>fn({get:async p=>docs.get(p),delete:p=>{if(p.startsWith('alunoLogin/'))removidos.push(p);}}),listarVinculos:async()=>[...docs].filter(([p])=>p.includes('/vinculos/')).map(([path,data])=>({path,data}))});
 expect(await service.limpar('p')).toEqual({removidos:1});expect(removidos).toEqual(['alunoLogin/orfao/vinculos/p']);
});
