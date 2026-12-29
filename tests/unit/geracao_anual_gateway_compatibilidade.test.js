import {afterEach,describe,expect,it,vi} from 'vitest';
import {GeracaoAnualGateway} from '@/infraestrutura/aula-gamificada/GeracaoAnualGateway';
const args=provider=>({systemPrompt:'Planejar',prompt:'Solicitação sem dados pessoais',userConfig:{provider,apiKey:'segredo',model:'modelo-escolhido'}});
afterEach(()=>vi.restoreAllMocks());
describe('Transporte anual — demais provedores e cancelamento em voo',()=>{
  it.each(['openai','maritaca','openrouter','anthropic'])('mantém o envelope e o modelo de %s sem trocar provedor',async provider=>{
    const json=provider==='anthropic'?{stop_reason:'end_turn',content:[{type:'text',text:'{"bimestres":[]}'}]}:{choices:[{finish_reason:'stop',message:{content:'{"bimestres":[]}'}}]};
    const fetch=vi.fn(async()=>new Response(JSON.stringify(json)));
    const entrada=args(provider);expect(await new GeracaoAnualGateway({fetch}).gerar(entrada)).toEqual({bimestres:[]});
    expect(fetch).toHaveBeenCalledOnce();const [url,init]=fetch.mock.calls[0];expect(url).not.toContain('segredo');expect(JSON.parse(init.body).model).toBe('modelo-escolhido');expect(entrada.userConfig).not.toHaveProperty('activeModel');
    if(provider==='anthropic'){expect(init.headers['x-api-key']).toBe('segredo');expect(JSON.parse(init.body).system).toBe('Planejar');}
    else {expect(init.headers.Authorization).toBe('Bearer segredo');expect(JSON.parse(init.body).response_format.type).toBe('json_object');}
  });
  it('cancela fetch em andamento sem expor a falha privada',async()=>{
    const c=new AbortController();let iniciou;const pronto=new Promise(r=>{iniciou=r;});
    const fetch=vi.fn((_url,{signal})=>new Promise((_resolve,reject)=>{signal.addEventListener('abort',()=>reject(Error('segredo')), {once:true});iniciou();}));
    const gerando=new GeracaoAnualGateway({fetch}).gerar({...args('gemini'),signal:c.signal});
    await pronto;c.abort();await expect(gerando).rejects.toThrow('Pedido cancelado');expect(fetch).toHaveBeenCalledOnce();
  });
  it('timeout conserva uma tentativa e informa que o material foi preservado',async()=>{
    const c=new AbortController();vi.spyOn(AbortSignal,'timeout').mockReturnValue(c.signal);
    let iniciou;const pronto=new Promise(r=>{iniciou=r;});
    const fetch=vi.fn((_url,{signal})=>new Promise((_resolve,reject)=>{signal.addEventListener('abort',()=>reject(Error('segredo')),{once:true});iniciou();}));
    const gerando=new GeracaoAnualGateway({fetch}).gerar(args('gemini'));await pronto;c.abort();
    await expect(gerando).rejects.toThrow('90 segundos');expect(AbortSignal.timeout).toHaveBeenCalledWith(90000);expect(fetch).toHaveBeenCalledOnce();
  });
  it('cancelamento durante leitura não reaproveita JSON parcial',async()=>{
    const c=new AbortController();let iniciou;const pronto=new Promise(r=>{iniciou=r;});
    const fetch=vi.fn(async()=>({ok:true,body:{getReader:()=>({read:()=>new Promise((_resolve,reject)=>{c.signal.addEventListener('abort',()=>reject(Error('segredo')),{once:true});iniciou();}),releaseLock:vi.fn()})}}));
    const gerando=new GeracaoAnualGateway({fetch}).gerar({...args('gemini'),signal:c.signal});await pronto;c.abort();
    await expect(gerando).rejects.toThrow('Pedido cancelado');expect(fetch).toHaveBeenCalledOnce();
  });
  it('resposta excessiva é cancelada sem retornar conteúdo',async()=>{
    const cancelar=vi.fn();const fetch=vi.fn(async()=>({ok:true,body:{getReader:()=>({read:async()=>({done:false,value:new Uint8Array(800001)}),cancel:cancelar,releaseLock:vi.fn()})}}));
    await expect(new GeracaoAnualGateway({fetch}).gerar(args('gemini'))).rejects.toThrow('limite');expect(cancelar).toHaveBeenCalledOnce();expect(fetch).toHaveBeenCalledOnce();
  });
});
