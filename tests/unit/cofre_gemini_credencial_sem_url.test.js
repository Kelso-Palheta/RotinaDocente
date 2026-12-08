import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({fetch:vi.fn()}));
vi.mock('@/infraestrutura/consumo/registroIA',()=>({fetchComConsumoIA:m.fetch}));
import {fetchAvailableGeminiModels,executeGeminiNativeCall} from '../../frontend/src/lib/ai-provider-central';
const chave='segredo-sintetico-cofre-123';
beforeEach(()=>{vi.clearAllMocks();m.fetch.mockResolvedValue({ok:true,status:200,json:async()=>({models:[],candidates:[{content:{parts:[{text:'ok'}]},finishReason:'STOP'}]})});});
it('descoberta de modelos envia credencial só em header',async()=>{
 await fetchAvailableGeminiModels(chave);const [url,options]=m.fetch.mock.calls[0];expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models');expect(options.headers['x-goog-api-key']).toBe(chave);
});
it('geração nativa não usa segredo na URL',async()=>{
 await executeGeminiNativeCall({apiKey:chave,initialModel:'gemini-teste',geminiContents:[]});const [url,options]=m.fetch.mock.calls[0];expect(url).not.toContain(chave);expect(new URL(url).searchParams.has('key')).toBe(false);expect(options.headers['x-goog-api-key']).toBe(chave);
});
