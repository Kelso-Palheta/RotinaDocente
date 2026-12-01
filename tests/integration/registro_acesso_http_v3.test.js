import { it, expect, vi, beforeEach } from 'vitest';
import { criarHttpRegistro } from '@/infraestrutura/alunos/httpRegistro';
let auth,servico,handler;
beforeEach(()=>{
 auth=vi.fn(async()=>({tipo:'professor',uid:'p'}));
 servico={resolver:vi.fn(async()=>({login:'ana1503',loginKey:'hash'})),registrar:vi.fn(async()=>({login:'ana1503',loginKey:'hash'})),listar:vi.fn(async()=>({logins:[]}))};
 handler=criarHttpRegistro({autenticar:auth,obterRegistro:()=>servico});
});
const req=(body={},headers={})=>new Request('http://localhost/api/alunos/acessos',{method:'POST',headers:{authorization:'Bearer valido',origin:'http://localhost','content-type':'application/json',...headers},body:JSON.stringify(body)});
it('usa UID verificado e ignora identidade/professor recebidos no corpo; resposta não armazena cache',async()=>{
 const r=await handler(req({acao:'resolver',turmaId:'t',alunoId:'a',userId:'vitima',nome:'Forjado'}));
 expect(r.status).toBe(200);expect(servico.resolver).toHaveBeenCalledWith('p',{turmaId:'t',alunoId:'a',modulo:undefined,loginKey:undefined,preservarContexto:false});
 expect(r.headers.get('cache-control')).toContain('no-store');
});
it('ausência de Bearer não aceita sessão de aluno nem chama serviço',async()=>{
 const r=await handler(req({acao:'resolver'},{authorization:''}));expect(r.status).toBe(401);expect(auth).not.toHaveBeenCalled();expect(servico.resolver).not.toHaveBeenCalled();
});
it('cookie de aluno ou autenticação inválida não confere acesso',async()=>{
 auth.mockResolvedValueOnce({tipo:'aluno',loginKey:'hash'});expect((await handler(req({acao:'resolver'}))).status).toBe(403);
 auth.mockRejectedValueOnce(Error('chave secreta'));const r=await handler(req({acao:'resolver'}));expect(r.status).toBe(401);expect(await r.text()).not.toContain('secreta');
});
it('origem externa é recusada antes de autenticação/I/O',async()=>{
 expect((await handler(req({acao:'resolver'},{origin:'https://externo.example'}))).status).toBe(403);expect(auth).not.toHaveBeenCalled();
});
it('ação desconhecida e payload grande são recusados sem chamar registro',async()=>{
 expect((await handler(req({acao:'apagarTudo'}))).status).toBe(400);
 expect((await handler(req({acao:'resolver',texto:'x'.repeat(20000)}))).status).toBe(413);expect(servico.resolver).not.toHaveBeenCalled();
});
it('falha interna não devolve dados ou mensagem do banco',async()=>{
 servico.registrar.mockRejectedValueOnce(Error('nome privado e segredo'));
 const r=await handler(req({acao:'registrar',turmaId:'t',alunoId:'a'}));expect(r.status).toBe(503);expect(await r.text()).not.toContain('segredo');
});
