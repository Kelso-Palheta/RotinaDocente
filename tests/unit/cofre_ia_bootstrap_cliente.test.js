import {it,expect,vi} from 'vitest';
import {criarBootstrapCofreIA} from '../../frontend/src/infraestrutura/ai/bootstrapCofreIA';
const descriptor={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
function ambiente(){let atual=null,ativo=true,rev=null;const repo={carregarLocal:()=>atual,salvarLocal:c=>{atual=c;},limparLocal:()=>{atual=null;}};const chamada=vi.fn(async()=>({config:descriptor}));const mudou=vi.fn();const bootstrap=criarBootstrapCofreIA({repository:repo,consultar:chamada,ativa:()=>ativo,revisao:()=>rev,aoAtualizar:mudou,conta:'firebase:A'});return {bootstrap,repo,chamada,mudou,get config(){return atual;},trocar(){ativo=false;},revogar(){rev='nova';}};}
it('restaura apenas descriptor após nova sessão e compartilha consulta em voo',async()=>{
 const a=ambiente();await Promise.all([a.bootstrap.recuperar(),a.bootstrap.recuperar()]);expect(a.chamada).toHaveBeenCalledTimes(1);expect(a.config?.isValid()).toBe(true);expect(a.config?.apiKey).toBeUndefined();expect(a.mudou).toHaveBeenCalled();
});
it('preserva conexão temporária e descarta resposta após troca/logout/revogação',async()=>{
 const a=ambiente();a.repo.salvarLocal({isValid:()=>true,apiKey:'temporaria'});await a.bootstrap.recuperar();expect(a.chamada).not.toHaveBeenCalled();
 const b=ambiente();let resolver;b.chamada.mockReturnValue(new Promise(r=>resolver=r));const p=b.bootstrap.recuperar();b.trocar();resolver({config:descriptor});await p;expect(b.config).toBeNull();
 const c=ambiente();let fim;c.chamada.mockReturnValue(new Promise(r=>fim=r));const q=c.bootstrap.recuperar();c.revogar();fim({config:descriptor});await q;expect(c.config).toBeNull();
});
it('consulta sem conexão salva e falha remota não produzem credencial',async()=>{
 const a=ambiente();a.chamada.mockResolvedValue({config:null});await a.bootstrap.recuperar();expect(a.config).toBeNull();
 const b=ambiente();b.chamada.mockRejectedValue(Error('segredo'));await expect(b.bootstrap.recuperar()).resolves.toBeNull();expect(b.config).toBeNull();
});
