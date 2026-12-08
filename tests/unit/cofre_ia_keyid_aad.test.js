import {it,expect} from 'vitest';
import {randomBytes,randomUUID} from 'node:crypto';
import {CofreIACrypto} from '../../frontend/src/infraestrutura/ai/cofre/CofreIACrypto';
it('keyId permanece autenticado mesmo quando duas versões têm material igual',()=>{
 const k=randomBytes(32).toString('base64'),c=new CofreIACrypto({env:{AI_VAULT_KEYS:JSON.stringify({v1:k,v2:k}),AI_VAULT_ACTIVE_KEY_ID:'v1'}}),m={schema:1,owner:'firebase:A',version:randomUUID(),provider:'gemini',model:'sintetico'},envelope=c.selar('segredo-sintetico',m);
 expect(()=>c.abrir({...envelope,keyId:'v2'},m)).toThrow('Cofre de IA temporariamente indisponível.');
});
