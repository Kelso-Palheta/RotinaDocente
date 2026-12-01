import {it,expect,vi} from 'vitest';
vi.mock('@/utils/aiHeaders',()=>({getClientAIHeaders:()=>({}),obterHeadersAutenticadosIA:async()=>({authorization:'Bearer verificado','x-user-ai-auth-provider':'firebase','x-user-ai-key':'segredo-ficticio'})}));
import {extractTextFromImageVision} from '@/utils/atividades/visionExtractor';
it('headers BYOK explícitos não dispensam autenticação do OCR',async()=>{
 const original=globalThis.fetch;
 const fetch=vi.fn(async()=>Response.json({text:'Texto transcrito'}));globalThis.fetch=fetch;
 try {
  await extractTextFromImageVision('aW1hZ2Vt',{headers:{'x-user-ai-key':'segredo-ficticio'}});
  expect(fetch.mock.calls[0][1].headers.authorization).toBe('Bearer verificado');
 }finally{globalThis.fetch=original;}
});
