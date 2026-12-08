import {it,expect} from 'vitest';
import {normalizarCredencialCofre} from '../../frontend/src/dominio/ai/cofre/contrato';
it('não permite publicar segredo em metadado do modelo',()=>{
 const segredo='segredo-sintetico-no-modelo';expect(()=>normalizarCredencialCofre({provider:'gemini',apiKey:segredo,model:segredo})).toThrow(expect.objectContaining({code:'AI_VAULT_INVALID'}));
});
it('credencial e modelo legítimos permanecem independentes',()=>{
 expect(normalizarCredencialCofre({provider:'gemini',apiKey:'segredo-sintetico-independente',model:'modelo-sintetico'}).model).toBe('modelo-sintetico');
});
