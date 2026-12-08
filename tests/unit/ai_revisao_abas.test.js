import {it,expect,vi,afterEach} from 'vitest';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
import {AIConfigContaRepository} from '../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
import {revogarConexaoIA} from '../../frontend/src/infraestrutura/ai/revisaoAbasIA';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),clear:()=>m.clear(),m};};
afterEach(()=>vi.unstubAllGlobals());
it('revoga abas suspensas sem guardar segredo no localStorage, inclusive após limpar storage',()=>{
 const local=storage();vi.stubGlobal('window',{localStorage:local});
 const a=new AIConfigContaRepository({storage:storage()}),b=new AIConfigContaRepository({storage:storage()});
 const cfg=new AIConfig({apiKey:'segredo-sintetico-abcdef'});a.salvarLocal(cfg,'firebase:A');b.salvarLocal(cfg,'firebase:A');
 expect(JSON.stringify([...local.m])).not.toContain(cfg.apiKey);expect(b.carregarLocal('firebase:A')).not.toBeNull();
 revogarConexaoIA('firebase:A');expect(a.carregarLocal('firebase:A')).toBeNull();expect(b.carregarLocal('firebase:A')).toBeNull();
 a.salvarLocal(cfg,'firebase:A');local.clear();expect(a.carregarLocal('firebase:A')).toBeNull();
});
