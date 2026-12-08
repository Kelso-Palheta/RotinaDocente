import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({conta:'firebase:A',epoch:1}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=>m.conta,obterVersaoSessaoIA:()=>m.epoch,obterDetalhesSessaoIA:()=>({tipo:'firebase',conta:m.conta,uid:'A'})}));
import {AIConfigService} from '../../frontend/src/aplicacao/ai/AIConfigService';
const d={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
beforeEach(()=>{m.conta='firebase:A';m.epoch=1;});
function caso(){let config=null;const repo={carregarLocal:()=>config,salvarLocal:c=>{config=c;},limparLocal:()=>{config=null;}};const cofre=vi.fn(async(_,body)=>body.operacao==='consultar'?{config:null}:body.operacao==='salvar'?{config:d}:{config:null});return {repo,cofre,svc:new AIConfigService(repo,{cofre}),get config(){return config;}};}
it('persiste somente após consentimento e mantém apenas descriptor após salvar',async()=>{
 const a=caso();const c=await a.svc.salvarConfiguracao('firebase:A',{provider:'gemini',apiKey:'chave-sintetica',model:'modelo',manterConectada:true});
 expect(a.cofre).toHaveBeenCalledWith('firebase:A',expect.objectContaining({operacao:'salvar',versaoEsperada:null,apiKey:'chave-sintetica'}));expect(c.mode).toBe('cofre');expect(a.config.apiKey).toBeUndefined();
});
it('modo temporário preserva contrato anterior e não consulta cofre',async()=>{
 const a=caso();expect((await a.svc.salvarConfiguracao('firebase:A',{apiKey:'sintetica'})).apiKey).toBe('sintetica');expect(a.cofre).not.toHaveBeenCalled();
});
it('esquecer remove por versão; erro preserva descriptor para repetir',async()=>{
 const a=caso();await a.svc.salvarConfiguracao('firebase:A',{apiKey:'sintetica',manterConectada:true});
 a.cofre.mockRejectedValueOnce(Error('indisponível'));await expect(a.svc.removerConfiguracao('firebase:A')).rejects.toThrow();expect(a.config.mode).toBe('cofre');
 await a.svc.removerConfiguracao('firebase:A');expect(a.cofre).toHaveBeenLastCalledWith('firebase:A',{operacao:'esquecer',versaoEsperada:d.version});expect(a.config).toBeNull();
});
it('resposta tardia após logout ou troca de conta não restaura conexão local',async()=>{
 const a=caso();let fim;a.cofre.mockResolvedValueOnce({config:null}).mockImplementationOnce(()=>new Promise(r=>fim=r));
 const p=a.svc.salvarConfiguracao('firebase:A',{apiKey:'sintetica',manterConectada:true});await Promise.resolve();m.epoch++;fim({config:d});await expect(p).rejects.toThrow();expect(a.config).toBeNull();
});
