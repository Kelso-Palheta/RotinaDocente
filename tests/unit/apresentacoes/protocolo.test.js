import {it,expect,vi} from 'vitest';
import {GeminiGratisGateway} from '@/infraestrutura/apresentacoes/GeminiGratisGateway';
import {MODELO_TEXTO_GRATUITO} from '@/dominio/apresentacoes/modelo';
it('usa JSON Schema padrão no contrato REST atual, sem ferramentas de cobrança',async()=>{
 const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'{}'}]}}]})));
 await new GeminiGratisGateway({fetch}).gerar('Tema pedagógico',{provider:'gemini',apiKey:'teste',model:MODELO_TEXTO_GRATUITO});
 const body=JSON.parse(fetch.mock.calls[0][1].body);
 expect(body.generationConfig.responseJsonSchema.type).toBe('object');
 expect(body.generationConfig.responseJsonSchema.properties.slides.items.type).toBe('object');
 expect(body.generationConfig.responseSchema).toBeUndefined();expect(body.tools).toBeUndefined();
});
