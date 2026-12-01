import {it,expect,vi} from 'vitest';
import {criarHandlerAssistencia} from '../../frontend/src/infraestrutura/assistencia-ia/http';
import {GeminiAssistenciaGateway} from '../../frontend/src/infraestrutura/assistencia-ia/GeminiAssistenciaGateway';
const req=(body={},origin='https://site.test')=>new Request('https://site.test/api/assistencia-ia',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
it('AU gate impede chamada real mesmo com pedido habilitar enviado pelo cliente',async()=>{
 const sugerir=vi.fn();const h=criarHandlerAssistencia({autenticar:async()=>({tipo:'professor',uid:'A'}),service:{sugerir}});
 const r=await h(req({habilitado:true}));expect(r.status).toBe(503);expect(await r.text()).toMatch(/termos/);expect(sugerir).not.toHaveBeenCalled();expect(r.headers.get('cache-control')).toBe('no-store');
});
it('AU autentica e rejeita aluno/origem inválida antes do serviço',async()=>{
 const sugerir=vi.fn(),autenticar=vi.fn(async()=>({tipo:'aluno',loginKey:'privado'}));const h=criarHandlerAssistencia({autenticar,service:{sugerir},habilitado:true});
 expect((await h(req())).status).toBe(403);expect((await h(req({},'https://outro.test'))).status).toBe(403);expect(autenticar).toHaveBeenCalledTimes(1);expect(sugerir).not.toHaveBeenCalled();
});
it('AU erros de sessão e corpo são limitados; nenhum erro externo vaza',async()=>{
 const h=criarHandlerAssistencia({autenticar:async()=>{throw Object.assign(Error('segredo'),{status:401});},service:{},habilitado:true});const r=await h(req());expect(r.status).toBe(401);expect(await r.text()).not.toMatch(/segredo/);
 const service={sugerir:vi.fn()};const h2=criarHandlerAssistencia({autenticar:async()=>({tipo:'professor',uid:'p'}),service,habilitado:true});expect((await h2(req({texto:'a'.repeat(25000)})))).toHaveProperty('status',413);expect(service.sugerir).not.toHaveBeenCalled();
});
it.each([400,429,503])('AU gateway uma tentativa, sem chave na URL, erro %s sanitizado',async status=>{
 const fetch=vi.fn(async()=>new Response(JSON.stringify({error:{message:'segredo'}}),{status}));const g=new GeminiAssistenciaGateway({fetch});
 await expect(g.gerar('recorte',{provider:'gemini',apiKey:'chave-teste',model:'gemini-3.1-flash-lite'})).rejects.toThrow();expect(fetch).toHaveBeenCalledTimes(1);expect(fetch.mock.calls[0][0]).not.toContain('chave-teste');expect(fetch.mock.calls[0][1].headers['x-goog-api-key']).toBe('chave-teste');
});
it('AU gateway usa schema pequeno e devolve apenas JSON completo',async()=>{
 const fetch=vi.fn(async()=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"texto":"Comparar duas obras"}'}]}}]})));
 expect(await new GeminiAssistenciaGateway({fetch}).gerar('recorte',{provider:'gemini',apiKey:'teste',model:'gemini-3.1-flash-lite'})).toEqual({texto:'Comparar duas obras'});
 const body=JSON.parse(fetch.mock.calls[0][1].body);expect(body.generationConfig.responseJsonSchema.properties.texto.type).toBe('string');
});
