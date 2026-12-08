import {it,expect,vi} from 'vitest';
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:async()=>({provider:'gemini',apiKey:'segredo-sintetico-do-cofre',model:'teste'})}));
vi.mock('@/lib/ai-provider-central',()=>({extractUserAIConfigFromHeaders:()=>null}));
vi.mock('@/lib/redacao/ai-provider',()=>({extractTextOnly:async()=> 'eco segredo-sintetico-do-cofre'}));
vi.mock('@/infraestrutura/ai/acessoDocenteIA',()=>({autenticarDocenteIA:async()=>({autenticado:true,usuario:{}}),respostaJsonPrivadaIA:(b,status=200)=>Response.json(b,{status})}));
import {criarHandlerExtrair} from '../../frontend/src/infraestrutura/ai/handlerExtrairOCR';
it('OCR redige chave do cofre se provedor a ecoar no texto',async()=>{
 const r=await criarHandlerExtrair()(new Request('https://rotinadocente.com.br/api/extrair',{method:'POST',body:JSON.stringify({imageBase64:'sintetico',mediaType:'image/png'})}));
 expect(r.status).toBe(200);expect((await r.json()).text).toBe('eco [redigido]');
});
