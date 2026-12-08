import {it,expect,vi} from 'vitest';
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=>null,obterVersaoSessaoIA:()=>1,obterDetalhesSessaoIA:()=>null}));
import {AIConfigService} from '../../frontend/src/aplicacao/ai/AIConfigService';
it('nem consulta controle do cofre sem conta explícita autenticada',async()=>{
 const cofre=vi.fn(async()=>({config:null}));await expect(new AIConfigService({},{cofre}).consultarChaveSalva(null)).rejects.toThrow();expect(cofre).not.toHaveBeenCalled();
});
