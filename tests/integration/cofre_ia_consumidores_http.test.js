import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({resolver:vi.fn(),chamar:vi.fn(),autenticar:vi.fn(),extrair:vi.fn()}));
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:m.resolver}));
vi.mock('@/lib/ai-provider-central',()=>({extractUserAIConfigFromHeaders:()=>null,callAIRaw:m.chamar}));
vi.mock('@/lib/redacao/ai-provider',()=>({extractTextOnly:m.extrair}));
vi.mock('@/infraestrutura/ai/acessoDocenteIA',()=>({autenticarDocenteIA:m.autenticar,respostaJsonPrivadaIA:(body,status=200)=>Response.json(body,{status})}));
import {POST} from '../../frontend/src/app/api/maritaca/route';
import {criarHandlerExtrair} from '../../frontend/src/infraestrutura/ai/handlerExtrairOCR';
import {criarHandlerApresentacoes} from '../../frontend/src/infraestrutura/apresentacoes/http';
const ator={tipo:'professor',uid:'A',conta:'firebase:A',provedorAuth:'firebase'};
const privada={provider:'gemini',apiKey:'segredo-sintetico-apenas-servidor',model:'modelo-teste'};
const req=body=>new Request('https://rotinadocente.com.br/api/teste',{method:'POST',headers:{origin:'https://rotinadocente.com.br',authorization:'Bearer sintetico','content-type':'application/json','x-user-ai-vault-version':'8c8bb848-a4fb-4f31-8013-4f4db05e21b0'},body:JSON.stringify(body)});
beforeEach(()=>{vi.clearAllMocks();m.autenticar.mockResolvedValue({autenticado:true,usuario:ator});m.resolver.mockResolvedValue(privada);m.chamar.mockResolvedValue({ok:true,status:200,data:{choices:[]}});m.extrair.mockResolvedValue('texto sintético');});
it('gateway usa credencial resolvida por conta sem chave enviada pelo navegador',async()=>{
 const r=await POST(req({messages:[{role:'user',content:'Conteúdo sintético'}]}));expect(r.status).toBe(200);
 expect(m.resolver).toHaveBeenCalledWith(expect.any(Request),null,ator);expect(m.chamar).toHaveBeenCalledWith(expect.any(Object),privada);expect(await r.text()).not.toContain(privada.apiKey);
});
it('OCR recebe credencial do cofre depois de autenticar, sem mudar revisão de arquivo',async()=>{
 const r=await criarHandlerExtrair()(req({imageBase64:'imagem-sintetica',mediaType:'image/png'}));expect(r.status).toBe(200);expect(m.extrair).toHaveBeenCalledWith('imagem-sintetica','image/png',privada);
});
it('estúdio resolve credencial no servidor e não a retorna ao cliente',async()=>{
 const gerar=vi.fn(async()=>({slides:[]}));const r=await criarHandlerApresentacoes({autenticar:async()=>ator,service:{gerar}})(req({tema:'sintético'}));
 expect(r.status).toBe(200);expect(gerar).toHaveBeenCalledWith(ator,expect.any(Object),privada,expect.any(Object));expect(await r.text()).not.toContain(privada.apiKey);
});
it('sem autenticação gateway não consulta cofre nem chama provedor',async()=>{
 m.autenticar.mockResolvedValue({autenticado:false,resposta:Response.json({}, {status:401})});expect((await POST(req({messages:[]}))).status).toBe(401);expect(m.resolver).not.toHaveBeenCalled();expect(m.chamar).not.toHaveBeenCalled();
});
