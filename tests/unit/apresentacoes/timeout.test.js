import {it,expect,vi} from 'vitest';
import {MODELO_TEXTO_GRATUITO} from '@/dominio/apresentacoes/modelo';
import {GeminiGratisGateway} from '@/infraestrutura/apresentacoes/GeminiGratisGateway';
const cfg={provider:'gemini',apiKey:'SEGREDO'};
it('padrão é Flash-Lite; nunca substitui escolha explícita de Flash 3.8',async()=>{
 expect(MODELO_TEXTO_GRATUITO).toBe('gemini-3.1-flash-lite');
 const fetch=vi.fn().mockImplementation(async()=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'{}'}]}}]}))),g=new GeminiGratisGateway({fetch});
 await g.gerar('Tema',cfg);await g.gerar('Tema',{...cfg,model:'gemini-3.8-flash'});
 expect(fetch.mock.calls[0][0]).toContain('/gemini-3.1-flash-lite:');expect(fetch.mock.calls[1][0]).toContain('/gemini-3.8-flash:');expect(fetch).toHaveBeenCalledTimes(2);
});
it('timeout informa limite de 90 s e preservação sem repetir',async()=>{const fetch=vi.fn().mockRejectedValue(new DOMException('SEGREDO','TimeoutError'));await expect(new GeminiGratisGateway({fetch}).gerar('Tema',cfg)).rejects.toMatchObject({status:503,message:expect.stringMatching(/90 segundos/)});expect(fetch).toHaveBeenCalledTimes(1);});
it('erro de rede não é anunciado como timeout e não vaza causa',async()=>{const fetch=vi.fn().mockRejectedValue(Object.assign(new TypeError('SEGREDO'),{cause:{code:'ENOTFOUND'}}));await expect(new GeminiGratisGateway({fetch}).gerar('Tema',cfg)).rejects.toMatchObject({status:503,message:expect.stringMatching(/conexão/)});expect(fetch).toHaveBeenCalledTimes(1);});
it('cancelamento distingue ação interrompida',async()=>{const c=new AbortController();c.abort();const fetch=vi.fn().mockRejectedValue(new DOMException('SEGREDO','AbortError'));try{await new GeminiGratisGateway({fetch}).gerar('Tema',cfg,{signal:c.signal});throw Error('Não falhou');}catch(e){expect(e.message).toContain('cancelado');expect(e.message).not.toContain('SEGREDO');}});
