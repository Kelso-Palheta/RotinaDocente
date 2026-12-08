import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({resolver:vi.fn()}));
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:m.resolver}));
vi.mock('@/lib/ai-provider-central',()=>({extractUserAIConfigFromHeaders:()=>null}));
import {criarHandlerAulaGamificada} from '../../frontend/src/infraestrutura/aula-gamificada/httpServidor';
import {criarHandlerAssistencia} from '../../frontend/src/infraestrutura/assistencia-ia/http';
const cfg={provider:'gemini',apiKey:'chave-sintetica-nunca-retornar',model:'teste'};
const ator={tipo:'professor',uid:'A'};
const request=(method='POST')=>new Request('https://rotinadocente.com.br/api/test',{method,headers:{origin:'https://rotinadocente.com.br','x-user-ai-vault-version':'8c8bb848-a4fb-4f31-8013-4f4db05e21b0'},...(method==='POST'?{body:'{}'}:{})});
beforeEach(()=>{vi.clearAllMocks();m.resolver.mockResolvedValue(cfg);});
it('jogos usam cofre e eliminam segredo de resposta mesmo se serviço o devolver por erro',async()=>{
 const gerar=vi.fn(async(_,__,config)=>({resultado:'ok',eco:config?.apiKey}));
 const r=await criarHandlerAulaGamificada({autenticar:async()=>ator,service:{gerar}})(request(),{params:Promise.resolve({partes:['gerar']})});
 expect(r.status).toBe(200);expect(gerar).toHaveBeenCalledWith(ator,{},cfg);expect(await r.text()).not.toContain(cfg.apiKey);
});
it('operações sem IA não consultam cofre mesmo com marcador no pedido',async()=>{
 const catalogo=vi.fn(async()=>[]);const r=await criarHandlerAulaGamificada({autenticar:async()=>ator,service:{catalogo}})(request('GET'),{params:{partes:['catalogo']}});
 expect(r.status).toBe(200);expect(m.resolver).not.toHaveBeenCalled();
});
it('cofre não habilita assistência bloqueada pela revisão IA-03',async()=>{
 const sugerir=vi.fn();expect((await criarHandlerAssistencia({autenticar:async()=>ator,service:{sugerir}})(request())).status).toBe(503);expect(m.resolver).not.toHaveBeenCalled();expect(sugerir).not.toHaveBeenCalled();
});
it('assistência explicitamente habilitada em teste usa cofre sem expor chave',async()=>{
 const sugerir=vi.fn(async(_,__,config)=>({texto:config?.apiKey}));
 const r=await criarHandlerAssistencia({autenticar:async()=>ator,service:{sugerir},habilitado:true})(request());
 expect(r.status).toBe(200);expect(sugerir).toHaveBeenCalledWith(ator,{},cfg,expect.any(Object));expect(await r.text()).not.toContain(cfg.apiKey);
});
