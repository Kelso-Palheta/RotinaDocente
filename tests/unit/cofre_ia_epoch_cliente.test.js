import {it,expect,vi,afterEach} from 'vitest';
const m=vi.hoisted(()=>({token:vi.fn()}));
vi.mock('@/lib/firebase',()=>({auth:{currentUser:{uid:'A',getIdToken:m.token}}}));
vi.mock('@/lib/api-client',()=>({api:{getTokens:()=>({})}}));
import {registrarContaFirebaseIA,encerrarContaIA,obterVersaoSessaoIA} from '../../frontend/src/infraestrutura/ai/sessaoClienteIA';
import {AIConfigContaRepository} from '../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
import {obterHeadersAutenticadosIA} from '../../frontend/src/utils/aiHeaders';
const d={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
afterEach(()=>{encerrarContaIA();vi.unstubAllGlobals();});
it('logout e login na mesma conta e mesma versão não liberam headers de uma operação anterior',async()=>{
 const mapa=new Map();vi.stubGlobal('sessionStorage',{getItem:k=>mapa.get(k)||null,setItem:(k,v)=>mapa.set(k,v),removeItem:k=>mapa.delete(k)});
 registrarContaFirebaseIA('A');const repo=new AIConfigContaRepository();repo.salvarLocal(AIConfig.fromJSON(d),'firebase:A');const epoch=obterVersaoSessaoIA();
 let fim;m.token.mockReturnValue(new Promise(r=>fim=r));const pedido=obterHeadersAutenticadosIA();encerrarContaIA();registrarContaFirebaseIA('A');repo.salvarLocal(AIConfig.fromJSON(d),'firebase:A');
 expect(obterVersaoSessaoIA()).toBeGreaterThan(epoch);fim('token-sintetico');await expect(pedido).rejects.toThrow(/conta docente mudou/);
});
