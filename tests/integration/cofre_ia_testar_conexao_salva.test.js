import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({resolver:vi.fn(),chamar:vi.fn()}));
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:m.resolver}));
vi.mock('@/lib/ai-provider-central',()=>({callAI:m.chamar}));
vi.mock('@/infraestrutura/ai/acessoDocenteIA',()=>({autenticarDocenteIA:async()=>({autenticado:true,usuario:{tipo:'professor',uid:'A',provedorAuth:'firebase',conta:'firebase:A'}}),respostaJsonPrivadaIA:(b,status=200)=>Response.json(b,{status})}));
import {POST} from '../../frontend/src/app/api/ai/test/route';
const cfg={provider:'gemini',apiKey:'sintetica-no-servidor-123',model:'modelo-sintetico'};
const req=(body,cofre=true)=>new Request('https://rotinadocente.com.br/api/ai/test',{method:'POST',headers:{origin:'https://rotinadocente.com.br',...(cofre?{'x-user-ai-vault-version':'8c8bb848-a4fb-4f31-8013-4f4db05e21b0'}:{})},body:JSON.stringify(body)});
beforeEach(()=>{vi.clearAllMocks();m.resolver.mockResolvedValue(cfg);m.chamar.mockResolvedValue('OK');});
it('testa conexão salva sem receber/devolver chave no navegador',async()=>{
 const r=await POST(req({usarCofre:true}));expect(r.status).toBe(200);expect(m.chamar).toHaveBeenCalledWith(expect.objectContaining({userConfig:cfg}));const j=await r.json();expect(j.provider).toBe('gemini');expect(JSON.stringify(j)).not.toContain(cfg.apiKey);
});
it('teste de chave nova conserva modo temporário sem ler cofre',async()=>{
 const r=await POST(req({provider:'openai',apiKey:'temporaria-sintetica',model:'modelo'},false));expect(r.status).toBe(200);expect(m.resolver).not.toHaveBeenCalled();
});
it('não mistura teste de chave digitada com marcador do cofre',async()=>{
 const r=await POST(req({provider:'openai',apiKey:'nova-sintetica'}));expect(r.status).toBe(400);expect(m.chamar).not.toHaveBeenCalled();
});
