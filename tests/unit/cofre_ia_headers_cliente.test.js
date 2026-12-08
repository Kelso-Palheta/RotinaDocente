import {it,expect,vi,beforeEach,afterEach} from 'vitest';
const m=vi.hoisted(()=>({uid:'A',token:vi.fn(async()=> 'token-sintetico')}));
vi.mock('@/lib/firebase',()=>({auth:{get currentUser(){return {uid:m.uid,getIdToken:m.token};}}}));
vi.mock('@/lib/api-client',()=>({api:{getTokens:()=>({})}}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=>`firebase:${m.uid}`,obterDetalhesSessaoIA:()=>({tipo:'firebase',uid:m.uid,conta:`firebase:${m.uid}`})}));
import {getClientAIHeaders,hasUserAIKey,obterHeadersAutenticadosIA} from '../../frontend/src/utils/aiHeaders';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
import {AIConfigContaRepository} from '../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
const d={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
let repo;
beforeEach(()=>{m.uid='A';m.token.mockReset().mockResolvedValue('token-sintetico');const mapa=new Map();vi.stubGlobal('sessionStorage',{getItem:k=>mapa.get(k)||null,setItem:(k,v)=>mapa.set(k,v),removeItem:k=>mapa.delete(k)});repo=new AIConfigContaRepository();repo.salvarLocal(AIConfig.fromJSON(d),'firebase:A');});
afterEach(()=>vi.unstubAllGlobals());
it('headers e gate reconhecem cofre sem inventar chave do professor',async()=>{
 expect(hasUserAIKey()).toBe(true);expect(getClientAIHeaders()['x-user-ai-vault-version']).toBe(d.version);
 const h=await obterHeadersAutenticadosIA();expect(h.authorization).toBe('Bearer token-sintetico');expect(h['x-user-ai-vault-version']).toBe(d.version);expect(h).not.toHaveProperty('x-user-ai-key');
});
it('troca de versão enquanto aguarda token rejeita pedido',async()=>{
 let fim;m.token.mockReturnValue(new Promise(r=>fim=r));const p=obterHeadersAutenticadosIA();repo.salvarLocal(AIConfig.fromJSON({...d,version:'fb872109-a1ba-4544-9653-ac9ce8a4a940'}),'firebase:A');fim('token-sintetico');await expect(p).rejects.toThrow(/mudou/);
});
