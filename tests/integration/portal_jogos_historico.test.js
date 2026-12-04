import {it, expect, vi} from 'vitest';
import {atividadesAluno} from '@/aplicacao/aula-gamificada/CicloAtividadesService';
it('expõe arquivamento sem alterar categorias, respostas, notas ou legado', async () => {
 const salas = [
  {codigo:'JG0001',arquivada:true}, {codigo:'JG0002',arquivada:true},
  {codigo:'JG0003',arquivada:true}, {codigo:'JG0004'}
 ].map(s => ({...s,professorId:'p',turmaIds:['t'],finalidade:'avaliativa',modoAplicacao:'remota',titulo:'Cores',criadoEmMs:1796319000000}));
 const persistidos = {respostas:{q1:'A'},notas:{aluno:8}};
 const antes = structuredClone(persistidos);
 const set = vi.fn();
 const service = {agora:()=>1796400000000, store:{set,
  list:async path => path.includes('vinculos') ? [{professorUid:'p',alunoId:'a',turmaId:'t'}] : salas,
  get:async path => path.endsWith('JG0003') ? {professorId:'p',turmaId:'t'} : null},
  autorizarAluno:async (_,sala) => ({participante:{alunoId:'a',turmaId:'t',entrouEmMs:1,...(sala.codigo==='JG0001'?{concluidaEmMs:2}:{})}})};
 const {atividades} = await atividadesAluno(service,{tipo:'aluno',loginKey:'sintetico'});
 expect(atividades.filter(a=>a.arquivada).map(a=>a.salaCodigo)).toEqual(['JG0001','JG0002','JG0003']);
 expect(atividades.map(a=>a.categoria)).toEqual(['realizadas','encerradas','realizadas','pendentes']);
 expect(atividades[0].criadoEmMs).toBe(1796319000000);
 expect(set).not.toHaveBeenCalled(); expect(persistidos).toEqual(antes);
});
