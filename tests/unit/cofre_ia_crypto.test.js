import {describe,it,expect} from 'vitest';
import {randomBytes,randomUUID} from 'node:crypto';
import {CofreIACrypto} from '../../frontend/src/infraestrutura/ai/cofre/CofreIACrypto';
const segredo='chave-sintetica-exclusiva-123456';
const chave=()=>randomBytes(32).toString('base64');
const env=(keys={v1:chave()},active='v1')=>({AI_VAULT_KEYS:JSON.stringify(keys),AI_VAULT_ACTIVE_KEY_ID:active});
const meta=()=>({schema:1,owner:'firebase:A',version:randomUUID(),provider:'gemini',model:'gemini-modelo'});
describe('cofre IA AES-GCM',()=>{
 it('roundtrip com IVs únicos e envelope sem texto plano',()=>{const c=new CofreIACrypto({env:env()}),m=meta(),a=c.selar(segredo,m),b=c.selar(segredo,m);expect(c.abrir(a,m)).toBe(segredo);expect(a.iv).not.toBe(b.iv);expect(JSON.stringify(a)).not.toContain(segredo);expect(a.keyId).toBe('v1');});
 it.each(['owner','version','provider','model','schema'])('vincula AAD ao campo %s',campo=>{const c=new CofreIACrypto({env:env()}),m=meta(),a=c.selar(segredo,m);expect(()=>c.abrir(a,{...m,[campo]:'alterado'})).toThrow('Cofre de IA temporariamente indisponível.');});
 it.each(['ciphertext','tag','iv'])('nega adulteração em %s',campo=>{const c=new CofreIACrypto({env:env()}),m=meta(),a=c.selar(segredo,m);const bytes=Buffer.from(a[campo],'base64');bytes[0]^=1;expect(()=>c.abrir({...a,[campo]:bytes.toString('base64')},m)).toThrow();});
 it('rotação preserva leitura com keyId antigo e nova gravação usa ativa',()=>{const k1=chave(),k2=chave(),m=meta(),a=new CofreIACrypto({env:env({v1:k1})}).selar(segredo,m),c=new CofreIACrypto({env:env({v1:k1,v2:k2},'v2')});expect(c.abrir(a,m)).toBe(segredo);expect(c.selar(segredo,m).keyId).toBe('v2');expect(()=>new CofreIACrypto({env:env({v2:k2},'v2')}).abrir(a,m)).toThrow();});
 it.each([{},env({},'v1'),env({v1:'invalida'}),env({v1:Buffer.alloc(16).toString('base64')}),{AI_VAULT_KEYS:'{segredo',AI_VAULT_ACTIVE_KEY_ID:'v1'}])('configuração inválida falha sem fallback ou eco do segredo',dados=>{expect(()=>new CofreIACrypto({env:dados}).selar(segredo,meta())).toThrow('Cofre de IA temporariamente indisponível.');});
});
