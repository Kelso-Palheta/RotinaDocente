import {it,expect,vi,afterEach} from 'vitest';
const mock=vi.hoisted(()=>({auth:{currentUser:{uid:'A'}},pontes:[],repo:{carregarLocal:vi.fn(()=>null),salvarLocal:vi.fn(),limparLocal:vi.fn()},revogar:vi.fn()}));
vi.mock('@/lib/firebase',()=>({auth:mock.auth}));
vi.mock('@/lib/api-client',()=>({api:{getTokens:()=>({})}}));
vi.mock('../../frontend/src/infraestrutura/ai/AIConfigContaRepository',()=>({AIConfigContaRepository:class {constructor(){return mock.repo;}}}));
vi.mock('../../frontend/src/infraestrutura/ai/revisaoAbasIA',()=>({revogarConexaoIA:mock.revogar}));
vi.mock('../../frontend/src/infraestrutura/ai/conexaoAbasIA',()=>({criarConexaoAbasIA:vi.fn(op=>{const p={op,recuperar:vi.fn(),encerrar:vi.fn()};mock.pontes.push(p);return p;})}));
import {registrarContaFirebaseIA,encerrarContaIA} from '../../frontend/src/infraestrutura/ai/sessaoClienteIA';
afterEach(()=>{encerrarContaIA();vi.unstubAllGlobals();mock.pontes.length=0;vi.clearAllMocks();});
it('inicia recuperação somente com principal autenticado e encerra ponte/revoga ao sair',()=>{
 const listeners=new Map();vi.stubGlobal('window',{addEventListener:(e,f)=>listeners.set(e,f),removeEventListener:(e)=>listeners.delete(e),dispatchEvent:vi.fn()});
 registrarContaFirebaseIA('A');expect(mock.pontes).toHaveLength(1);expect(mock.pontes[0].recuperar).toHaveBeenCalled();
 const p=mock.pontes[0];expect(p.op.obterConta()).toBe('firebase:A');encerrarContaIA();expect(p.encerrar).toHaveBeenCalled();expect(mock.revogar).toHaveBeenCalledWith('firebase:A');expect(listeners.size).toBe(0);
});
it('troca de conta revoga anterior e nova identidade não usa ponte antiga',()=>{
 vi.stubGlobal('window',{addEventListener:vi.fn(),removeEventListener:vi.fn(),dispatchEvent:vi.fn()});
 registrarContaFirebaseIA('A');const p=mock.pontes[0];mock.auth.currentUser={uid:'B'};registrarContaFirebaseIA('B');
 expect(mock.revogar).toHaveBeenCalledWith('firebase:A');expect(p.encerrar).toHaveBeenCalled();expect(mock.pontes.at(-1).op.conta).toBe('firebase:B');mock.auth.currentUser={uid:'A'};
});
