import {it,expect,vi} from 'vitest';
import {criarHandlerAulaGamificada} from '@/infraestrutura/aula-gamificada/httpServidor';
for(const [partes,metodo,acao,aluno] of [
 [['atividades','minhas'],'GET','atividadesAluno',true],
 [['salas','JG0001','avancar'],'POST','avancarRemoto',true],
 [['salas','JG0001','reiniciar'],'POST','reiniciarSala',false],
 [['salas','JG0001','arquivar'],'POST','arquivarSala',false],
]) {
 it(`encaminha ${acao} autenticado`,async()=>{const fn=vi.fn().mockResolvedValue({ok:true});const ator=aluno?{tipo:'aluno',loginKey:'a'}:{tipo:'professor',uid:'p'};const h=criarHandlerAulaGamificada({service:{[acao]:fn},autenticar:async()=>ator});const req=new Request('http://localhost/api/aula-gamificada/'+partes.join('/'),{method:metodo,headers:{origin:'http://localhost','content-type':'application/json'},...(metodo==='POST'?{body:JSON.stringify({confirmar:true})}:{})});const res=await h(req,{params:Promise.resolve({partes})});expect(res.status).toBe(200);expect(fn.mock.calls[0][0]).toEqual(ator);expect(res.headers.get('cache-control')).toContain('no-store');});
 if(!aluno)it(`aluno não executa ${acao}`,async()=>{const fn=vi.fn();const h=criarHandlerAulaGamificada({service:{[acao]:fn},autenticar:async()=>({tipo:'aluno'})});const res=await h(new Request('http://localhost/api/aula-gamificada/x',{method:'POST',headers:{origin:'http://localhost'},body:'{}'}),{params:Promise.resolve({partes})});expect(res.status).toBe(403);expect(fn).not.toHaveBeenCalled();});
}
