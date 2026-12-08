import {it,expect,vi} from 'vitest';
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=> 'firebase:A',obterVersaoSessaoIA:()=>1,obterDetalhesSessaoIA:()=>({tipo:'firebase',conta:'firebase:A'})}));
import {AIConfigService} from '../../frontend/src/aplicacao/ai/AIConfigService';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
const d={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
it('versão selecionada A nunca é substituída por B lida depois do clique',async()=>{
 const b=AIConfig.fromJSON({...d,version:'fb872109-a1ba-4544-9653-ac9ce8a4a940'}),cofre=vi.fn(),limparLocal=vi.fn();const svc=new AIConfigService({carregarLocal:()=>b,limparLocal},{cofre});
 await expect(svc.removerConfiguracao('firebase:A',{versaoEsperada:d.version})).rejects.toThrow(/conexão salva mudou/);expect(cofre).not.toHaveBeenCalled();expect(limparLocal).not.toHaveBeenCalled();
});
