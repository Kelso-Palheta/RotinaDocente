import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({resolver:vi.fn(),chamar:vi.fn()}));
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:m.resolver}));
vi.mock('@/lib/ai-provider-central',()=>({extractUserAIConfigFromHeaders:()=>null,callAIRaw:m.chamar}));
vi.mock('@/lib/redacao/ai-provider',()=>({extractTextOnly:m.chamar}));
vi.mock('@/infraestrutura/ai/acessoDocenteIA',()=>({autenticarDocenteIA:async()=>({autenticado:true,usuario:{tipo:'professor',uid:'A',conta:'firebase:A',provedorAuth:'firebase'}}),respostaJsonPrivadaIA:(b,status=200)=>Response.json(b,{status})}));
import {POST} from '../../frontend/src/app/api/maritaca/route';
import {criarHandlerExtrair} from '../../frontend/src/infraestrutura/ai/handlerExtrairOCR';
const request=()=>new Request('https://rotinadocente.com.br/api/test',{method:'POST',headers:{origin:'https://rotinadocente.com.br','x-user-ai-vault-version':'sintetica'},body:'{}'});
beforeEach(()=>vi.clearAllMocks());
it.each([['gateway',POST],['ocr',criarHandlerExtrair()]])('%s informa troca/exclusão concorrente sem expor causa do cofre',async(_,handler)=>{
 m.resolver.mockRejectedValue(Object.assign(Error('segredo-nao-publicavel'),{code:'AI_VAULT_CONFLICT',status:409,publica:true}));
 const r=await handler(request());expect(r.status).toBe(409);const t=await r.text();expect(t).not.toContain('segredo-nao-publicavel');expect(t).toContain('AI_VAULT_CONFLICT');expect(m.chamar).not.toHaveBeenCalled();
});
