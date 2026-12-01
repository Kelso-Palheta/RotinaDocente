import {it,expect,vi} from 'vitest';
import {GeminiGratisGateway} from '@/infraestrutura/apresentacoes/GeminiGratisGateway';
const config={provider:'gemini',apiKey:'SEGREDO',model:'gemini-3.1-flash-lite'};
it.each([
 ['Unknown name "responseJsonSchema" at generation_config','formato JSON'],
 ['temperature is not supported','temperatura'],
 ['The requested schema is too complex for serving','complexidade'],
 ['API key not valid. Please pass a valid API key.','chave'],
 ['User location is not supported for the API use.','região'],
])('traduz causa conhecida sem expor resposta bruta: %s',async(message,trecho)=>{
 const fetch=vi.fn().mockResolvedValue(Response.json({error:{code:400,message:message+' SEGREDO material privado',status:'INVALID_ARGUMENT'}},{status:400}));
 const erro=await new GeminiGratisGateway({fetch}).gerar('Tema',config).catch(e=>e);
 expect(erro.status).toBe(422);expect(erro.message).toContain(trecho);expect(erro.message).not.toMatch(/SEGREDO|material privado/);expect(fetch).toHaveBeenCalledTimes(1);
});
it('limita leitura de erro e não interpreta texto além do limite',async()=>{
 let cancelado=false;let n=0;
 const body=new ReadableStream({pull(c){n++;c.enqueue(new TextEncoder().encode('x'.repeat(17000)));},cancel(){cancelado=true;}});
 const fetch=vi.fn().mockResolvedValue(new Response(body,{status:400}));
 const erro=await new GeminiGratisGateway({fetch}).gerar('Tema',config).catch(e=>e);
 expect(erro.message).toContain('HTTP 400');expect(cancelado).toBe(true);expect(n).toBeLessThan(4);
});
