import {it,expect,vi,afterEach} from 'vitest';
const m=vi.hoisted(()=>({conta:'firebase:A'}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=>m.conta,obterVersaoSessaoIA:()=>1,obterDetalhesSessaoIA:()=>({tipo:'firebase',conta:m.conta})}));
import {AIConfigService} from '../../frontend/src/aplicacao/ai/AIConfigService';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
import {AIConfigContaRepository} from '../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
const d={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
afterEach(()=>vi.unstubAllGlobals());
it('consulta e esquece cofre sem apagar ou invalidar conexão temporária ativa',async()=>{
 vi.stubGlobal('window',{localStorage:storage()});const repo=new AIConfigContaRepository({storage:storage()});repo.salvarLocal(new AIConfig({apiKey:'temporaria-sintetica'}),'firebase:A');
 const cofre=vi.fn(async(_,b)=>({config:b.operacao==='consultar'?d:null})),svc=new AIConfigService(repo,{cofre});
 expect((await svc.consultarChaveSalva('firebase:A')).version).toBe(d.version);expect(repo.carregarLocal('firebase:A').apiKey).toBe('temporaria-sintetica');
 await svc.esquecerChaveSalva('firebase:A',d.version);expect(cofre).toHaveBeenLastCalledWith('firebase:A',{operacao:'esquecer',versaoEsperada:d.version});expect(repo.carregarLocal('firebase:A').apiKey).toBe('temporaria-sintetica');
});
it('invalida apenas descriptor da versão excluída em outra aba e recusa restauração tardia',async()=>{
 vi.stubGlobal('window',{localStorage:storage()});const a=new AIConfigContaRepository({storage:storage()}),b=new AIConfigContaRepository({storage:storage()});a.salvarLocal(new AIConfig({apiKey:'temporaria-sintetica'}),'firebase:A');b.salvarLocal(AIConfig.fromJSON(d),'firebase:A');
 await new AIConfigService(a,{cofre:async()=>({config:null})}).esquecerChaveSalva('firebase:A',d.version);
 expect(a.carregarLocal('firebase:A').apiKey).toBe('temporaria-sintetica');expect(b.carregarLocal('firebase:A')).toBeNull();expect(()=>b.salvarLocal(AIConfig.fromJSON(d),'firebase:A')).toThrow();
});
