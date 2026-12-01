import {describe,it,expect,vi} from 'vitest';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
import {AIConfigContaRepository} from '../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
const config=()=>new AIConfig({provider:'gemini',apiKey:'segredo-apenas-teste',model:'gemini-3.1-flash-lite'});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m};};
describe('AU-07 BYOK ativo por sessão e conta',()=>{
 it('não lê chave global; não compartilha chave entre contas ou sessão anônima',()=>{
  const s=storage();s.setItem('rotina_docente_user_ai_config',JSON.stringify(config().toJSON()));
  const r=new AIConfigContaRepository({storage:s});expect(r.carregarLocal('A')).toBeNull();expect(()=>r.salvarLocal(config())).toThrow();
  r.salvarLocal(config(),'A');expect(r.carregarLocal('A').apiKey).toBe('segredo-apenas-teste');expect(r.carregarLocal('B')).toBeNull();expect(r.carregarLocal()).toBeNull();
 });
 it('desconectar uma conta preserva outra, sem sincronizar segredo remoto',async()=>{
  const s=storage(),r=new AIConfigContaRepository({storage:s});r.salvarLocal(config(),'A');r.salvarLocal(config(),'B');r.limparLocal('A');expect(r.carregarLocal('A')).toBeNull();expect(r.carregarLocal('B')).not.toBeNull();expect(await r.carregarFirestore('A')).toBeNull();
 });
 it('armazenamento indisponível falha com mensagem fixa sem expor chave',()=>{
  const r=new AIConfigContaRepository({storage:{getItem:()=>{throw Error('segredo');},setItem:()=>{throw Error('segredo');}}});expect(r.carregarLocal('A')).toBeNull();expect(()=>r.salvarLocal(config(),'A')).toThrow('Não foi possível guardar a chave nesta sessão.');
 });
 it('obtenção do serviço exige conta e não consulta repositório legado',async()=>{
  const {AIConfigService}=await import('../../frontend/src/aplicacao/ai/AIConfigService');
  const r={carregarLocal:vi.fn(()=>config()),carregarFirestore:vi.fn()};const svc=new AIConfigService(r);
  expect(await svc.obterConfiguracao()).toBeNull();expect(r.carregarLocal).not.toHaveBeenCalled();await svc.obterConfiguracao('A');expect(r.carregarLocal).toHaveBeenCalledWith('A');expect(r.carregarFirestore).not.toHaveBeenCalled();
 });
});
