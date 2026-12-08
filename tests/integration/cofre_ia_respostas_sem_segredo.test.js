import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({resolver:vi.fn(),raw:vi.fn()}));
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:m.resolver}));
vi.mock('@/lib/ai-provider-central',()=>({extractUserAIConfigFromHeaders:()=>null,callAIRaw:m.raw}));
vi.mock('@/infraestrutura/ai/acessoDocenteIA',()=>({autenticarDocenteIA:async()=>({autenticado:true,usuario:{}}),respostaJsonPrivadaIA:(b,status=200)=>Response.json(b,{status})}));
import {POST} from '../../frontend/src/app/api/maritaca/route';
import {criarHandlerApresentacoes} from '../../frontend/src/infraestrutura/apresentacoes/http';
const chave='segredo-sintetico-"-barra\\';
const cfg={provider:'gemini',apiKey:chave,model:'teste'};
const req=()=>new Request('https://rotinadocente.com.br/api/test',{method:'POST',headers:{origin:'https://rotinadocente.com.br','x-user-ai-vault-version':'8c8bb848-a4fb-4f31-8013-4f4db05e21b0'},body:JSON.stringify({messages:[{role:'user',content:'sintético'}]})});
beforeEach(()=>{vi.clearAllMocks();m.resolver.mockResolvedValue(cfg);});
it('proxy elimina chave de valores e nomes de propriedades de uma resposta inesperada',async()=>{
 m.raw.mockResolvedValue({ok:true,status:200,data:{eco:chave,[chave]:'valor',choices:[]}});const r=await POST(req());const body=await r.json();expect(body.eco).toBe('[redigido]');expect(Object.keys(body)).not.toContain(chave);
});
it('estúdio não devolve segredo se gateway produzir conteúdo que o contenha',async()=>{
 const r=await criarHandlerApresentacoes({autenticar:async()=>({tipo:'professor',uid:'A'}),service:{gerar:async()=>({slides:[{texto:chave}]})}})(req());
 expect((await r.json()).apresentacao.slides[0].texto).toBe('[redigido]');
});
