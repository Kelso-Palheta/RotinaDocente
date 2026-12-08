import {it,expect} from 'vitest';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
import {comporHeadersOCRSeguro} from '../../frontend/src/infraestrutura/ai/comporHeadersOCR';
const descriptor={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo-sintetico',maskedKey:'sk-...1234',updatedAt:'2026-12-08T12:00:00Z'};
it('representação pública é válida sem chave e ignora campos secretos inesperados',()=>{
 const config=AIConfig.fromJSON({...descriptor,apiKey:'nao-aceitar-esta-chave'});
 expect(config.isValid()).toBe(true);expect(config.apiKey).toBeUndefined();expect(config.getMaskedKey()).toBe(descriptor.maskedKey);expect(config.toJSON()).toEqual(descriptor);
});
it('descriptor inválido não vira conexão temporária por fallback',()=>{
 expect(AIConfig.fromJSON({...descriptor,version:'invalida',apiKey:'segredo-nao-importar'})).toBeNull();
});
it('OCR explícito com versão exige autenticação e mantém somente marcador da conta atual',async()=>{
 const h={'x-user-ai-vault-version':descriptor.version,'x-user-ai-provider':'gemini','x-user-ai-model':'modelo-sintetico'};
 const result=await comporHeadersOCRSeguro(h,{obterAutenticados:async()=>({...h,authorization:'Bearer sintetico','x-user-ai-auth-provider':'firebase'})});
 expect(result).toEqual({...h,authorization:'Bearer sintetico','x-user-ai-auth-provider':'firebase'});expect(result).not.toHaveProperty('x-user-ai-key');
});
it('OCR rejeita mistura e versão de outra conexão; headers vazios continuam locais',async()=>{
 const auth=async()=>({'x-user-ai-vault-version':descriptor.version,authorization:'Bearer sintetico','x-user-ai-auth-provider':'firebase'});
 await expect(comporHeadersOCRSeguro({'x-user-ai-vault-version':descriptor.version,'x-user-ai-key':'segredo'},{obterAutenticados:auth})).rejects.toThrow();
 await expect(comporHeadersOCRSeguro({'x-user-ai-vault-version':'outra-versao'},{obterAutenticados:auth})).rejects.toThrow();
 expect(await comporHeadersOCRSeguro({},{obterAutenticados:()=>{throw Error('não chamar');}})).toEqual({});
});
