import {describe,expect,it,vi} from 'vitest';
import {GeracaoAnualGateway} from '@/infraestrutura/aula-gamificada/GeracaoAnualGateway';
const config={provider:'gemini',apiKey:'segredo',model:'modelo-selecionado'};
const args={systemPrompt:'Planejar',prompt:'Solicitação sintética',userConfig:config};
const responder=(json,status=200)=>new Response(JSON.stringify(json),{status,headers:{'content-type':'application/json'}});
describe('IA anual — tentativa única e chave protegida',()=>{
  it('usa modelo escolhido, cabeçalho e JSON nativo sem trocar provedor',async()=>{
    const fetch=vi.fn(async()=>responder({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"bimestres":[]}'},{text:'não usar',thought:true}]}}]}));
    const gateway=new GeracaoAnualGateway({fetch});expect(await gateway.gerar(args)).toEqual({bimestres:[]});
    expect(fetch).toHaveBeenCalledOnce();const [url,init]=fetch.mock.calls[0];expect(url).toContain('modelo-selecionado:generateContent');expect(url).not.toContain('segredo');expect(init.headers['x-goog-api-key']).toBe('segredo');expect(JSON.parse(init.body).generationConfig.responseMimeType).toBe('application/json');
  });
  it.each([429,404,503,401])('interrompe HTTP %i sem fallback, repetição ou eco do segredo',async status=>{
    const fetch=vi.fn(async()=>responder({error:{message:'segredo — detalhe privado'}},status));
    const e=await new GeracaoAnualGateway({fetch}).gerar(args).catch(e=>e);
    expect(e).toBeInstanceOf(Error);expect(e.message).not.toContain('segredo');expect(fetch).toHaveBeenCalledOnce();
  });
  it('recusa truncamento/JSON incompleto sem tentativa extra',async()=>{
    const fetch=vi.fn(async()=>responder({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'{"bimestres":['}]}}]}));
    await expect(new GeracaoAnualGateway({fetch}).gerar(args)).rejects.toThrow();expect(fetch).toHaveBeenCalledOnce();
  });
  it('cancelamento preserva privacidade e não inicia outra requisição',async()=>{
    const c=new AbortController();c.abort();const fetch=vi.fn();
    await expect(new GeracaoAnualGateway({fetch}).gerar({...args,signal:c.signal})).rejects.toThrow();expect(fetch).not.toHaveBeenCalled();
  });
});
