import {it,expect,vi} from 'vitest';
const m=vi.hoisted(()=>({fetch:vi.fn()}));
const key='segredo-sintetico-servidor-imagem';
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:async()=>({provider:'gemini',apiKey:'segredo-sintetico-servidor-imagem',model:'teste'})}));
vi.mock('@/lib/ai-provider-central',()=>({extractUserAIConfigFromHeaders:()=>null}));
vi.mock('@/infraestrutura/consumo/registroIA',()=>({fetchComConsumoIA:m.fetch}));
vi.mock('@/infraestrutura/ai/acessoDocenteIA',()=>({autenticarDocenteIA:async()=>({autenticado:true,usuario:{}}),respostaJsonPrivadaIA:(b,status=200)=>Response.json(b,{status})}));
import {POST} from '../../frontend/src/app/api/adaptacoes/imagem/route';
it('geração de imagem usa header e não expõe chave de cofre em URL',async()=>{
 m.fetch.mockResolvedValue({ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{inlineData:{data:'c2ludGV0aWNv',mimeType:'image/png'}}]}}]})});
 const r=await POST(new Request('https://rotinadocente.com.br/api/adaptacoes/imagem',{method:'POST',body:JSON.stringify({prompt:'Ilustre um círculo para conteúdo sintético.'})}));
 expect(r.status).toBe(200);expect(m.fetch).toHaveBeenCalled();for(const [url,options] of m.fetch.mock.calls){expect(url).not.toContain(key);expect(options.headers['x-goog-api-key']).toBe(key);}
});
