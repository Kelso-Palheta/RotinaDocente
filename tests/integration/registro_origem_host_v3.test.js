import {it,expect,vi} from 'vitest';
import {criarHttpRegistro} from '@/infraestrutura/alunos/httpRegistro';
const req=(origin,host='127.0.0.1:3000')=>new Request('http://localhost:3000/api/alunos/acessos',{method:'POST',headers:{origin,host,authorization:'Bearer valido','content-type':'application/json'},body:JSON.stringify({acao:'resolver',turmaId:'t',alunoId:'a'})});
it('aceita origem do Host real quando Next usa hostname interno diferente',async()=>{
 const handler=criarHttpRegistro({autenticar:async()=>({tipo:'professor',uid:'p'}),obterRegistro:()=>({resolver:async()=>({login:'ana1503'})})});
 expect((await handler(req('http://127.0.0.1:3000'))).status).toBe(200);
});
it.each(['https://externo.example','null','http://localhost:3000'])('não aceita origem divergente %s do Host real',async origin=>{
 const autenticar=vi.fn();const handler=criarHttpRegistro({autenticar,obterRegistro:vi.fn()});
 expect((await handler(req(origin))).status).toBe(403);expect(autenticar).not.toHaveBeenCalled();
});
