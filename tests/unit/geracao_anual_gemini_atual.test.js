import {describe,expect,it,vi} from 'vitest';
import {GeracaoAnualGateway} from '@/infraestrutura/aula-gamificada/GeracaoAnualGateway';
const args=model=>({systemPrompt:'Planejar',prompt:'Solicitação sintética',userConfig:{provider:'gemini',apiKey:'segredo',model}});
describe('Anual — compatibilidade com a conexão validada Gemini 3',()=>{
  it.each(['gemini-3.6-flash','models/gemini-3.6-flash','gemini-3.5-flash-lite'])('envia %s pela interface compatível sem fallback nem troca de modelo',async model=>{
    const fetch=vi.fn(async()=>new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:'{"bimestres":[]}'}}]})));
    expect(await new GeracaoAnualGateway({fetch}).gerar(args(model))).toEqual({bimestres:[]});
    expect(fetch).toHaveBeenCalledOnce();const [url,init]=fetch.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
    expect(init.headers.Authorization).toBe('Bearer segredo');expect(url).not.toContain('segredo');
    const body=JSON.parse(init.body);expect(body.model).toBe(model.replace(/^models\//,''));
    expect(body.response_format).toEqual({type:'json_object'});expect(body).not.toHaveProperty('temperature');
    expect(body.messages).toEqual([{role:'system',content:'Planejar'},{role:'user',content:'Solicitação sintética'}]);
  });
  it('mantém Gemini 2.5 nativo',async()=>{
    const fetch=vi.fn(async()=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"bimestres":[]}'}]}}]})));
    expect(await new GeracaoAnualGateway({fetch}).gerar(args('gemini-2.5-flash'))).toEqual({bimestres:[]});
    expect(fetch.mock.calls[0][0]).toContain('gemini-2.5-flash:generateContent');expect(fetch).toHaveBeenCalledOnce();
  });
  it('recusa truncamento compatível sem nova chamada',async()=>{
    const fetch=vi.fn(async()=>new Response(JSON.stringify({choices:[{finish_reason:'length',message:{content:'{"bimestres":['}}]})));
    await expect(new GeracaoAnualGateway({fetch}).gerar(args('gemini-3.6-flash'))).rejects.toThrow('não concluiu');expect(fetch).toHaveBeenCalledOnce();
  });
  it('informa HTTP 400 sem devolver detalhe privado nem tentar outra interface',async()=>{
    const fetch=vi.fn(async()=>new Response(JSON.stringify({error:{message:'segredo — detalhe privado'}}),{status:400}));
    const e=await new GeracaoAnualGateway({fetch}).gerar(args('gemini-3.6-flash')).catch(e=>e);
    expect(e.message).toContain('HTTP 400');expect(e.message).not.toMatch(/segredo|detalhe privado/);expect(fetch).toHaveBeenCalledOnce();
  });
  it('recusa caminho injetado em identificador Gemini 3 antes do envio',async()=>{
    const fetch=vi.fn();await expect(new GeracaoAnualGateway({fetch}).gerar(args('gemini-3.6-flash/../../outro'))).rejects.toThrow('Modelo Gemini inválido');expect(fetch).not.toHaveBeenCalled();
  });
});
