import {it,expect,vi} from 'vitest';
import {GeminiGratisGateway} from '@/infraestrutura/apresentacoes/GeminiGratisGateway';
import {SCHEMA_GEMINI} from '@/dominio/apresentacoes/modelo';
it('retira restrições combinatórias do transporte preservando domínio e campos tipados',async()=>{
 const fetch=vi.fn().mockResolvedValue(Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'{}'}]}}]}));
 await new GeminiGratisGateway({fetch}).gerar('Tema',{provider:'gemini',apiKey:'teste'});
 const schema=JSON.parse(fetch.mock.calls[0][1].body).generationConfig.responseJsonSchema;
 expect(JSON.stringify(schema)).not.toMatch(/minItems|maxItems|minimum|maximum/);
 expect(schema.properties.slides.items.properties.quiz.properties.correta.type).toBe('integer');
 expect(schema.properties.slides.items.properties.grafico.properties.valores.items.type).toBe('number');
 expect(SCHEMA_GEMINI.properties.slides.maxItems).toBe(12);
});
