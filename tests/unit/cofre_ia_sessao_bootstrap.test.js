import {it,expect,vi,beforeEach,afterEach} from 'vitest';
const m=vi.hoisted(()=>({auth:{currentUser:{uid:'A'}},chamar:vi.fn()}));
vi.mock('@/lib/firebase',()=>({auth:m.auth}));
vi.mock('@/lib/api-client',()=>({api:{getTokens:()=>({})}}));
vi.mock('@/infraestrutura/ai/transporteClienteCofre',()=>({executarOperacaoCofreIA:m.chamar}));
import {registrarContaFirebaseIA,encerrarContaIA} from '../../frontend/src/infraestrutura/ai/sessaoClienteIA';
import {AIConfigContaRepository} from '../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
const d={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
const armazenamento=()=>{const mapa=new Map();return {getItem:k=>mapa.get(k)||null,setItem:(k,v)=>mapa.set(k,v),removeItem:k=>mapa.delete(k)};};
beforeEach(()=>{vi.clearAllMocks();m.auth.currentUser={uid:'A'};vi.stubGlobal('sessionStorage',armazenamento());vi.stubGlobal('window',{localStorage:armazenamento(),addEventListener:vi.fn(),removeEventListener:vi.fn(),dispatchEvent:vi.fn()});m.chamar.mockResolvedValue({config:d});});
afterEach(()=>{encerrarContaIA();vi.unstubAllGlobals();});
it('restauração é opção explícita de registradores verificados; logout não exclui cofre',async()=>{
 registrarContaFirebaseIA('A');await Promise.resolve();expect(m.chamar).not.toHaveBeenCalled();
 registrarContaFirebaseIA('A',{restaurarCofre:true});await new Promise(r=>setTimeout(r,0));expect(m.chamar).toHaveBeenCalledWith('firebase:A',{operacao:'consultar'},expect.any(Object));
 expect(new AIConfigContaRepository().carregarLocal('firebase:A')?.mode).toBe('cofre');encerrarContaIA();expect(m.chamar).toHaveBeenCalledTimes(1);
});
