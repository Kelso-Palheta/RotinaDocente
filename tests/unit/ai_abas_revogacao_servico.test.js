import {it,expect,vi,afterEach} from 'vitest';
import {AIConfigService} from '../../frontend/src/aplicacao/ai/AIConfigService';
afterEach(()=>vi.unstubAllGlobals());
const bloquear=()=>vi.stubGlobal('window',{localStorage:{getItem:()=> 'anterior',setItem(){throw Error();},removeItem(){throw Error();}}});
it('não afirma desconexão global se metadados não podem ser revogados',async()=>{
 bloquear();const repo={limparLocal:vi.fn()};
 await expect(new AIConfigService(repo).removerConfiguracao('firebase:A')).rejects.toThrow('Feche as outras abas');expect(repo.limparLocal).toHaveBeenCalledWith('firebase:A');
});
it('bloqueia nova configuração antes de salvar quando não consegue invalidar anterior',async()=>{
 bloquear();const repo={salvarLocal:vi.fn()};
 await expect(new AIConfigService(repo).salvarConfiguracao('firebase:A',{apiKey:'sintetica-nao-usavel'})).rejects.toThrow('Feche as outras abas');expect(repo.salvarLocal).not.toHaveBeenCalled();
});
