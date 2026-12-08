import {it,expect,vi} from 'vitest';
import fs from 'node:fs';
import {FirestoreCofreIAStore,idDocumentoCofreIA,COLECAO_COFRE_IA} from '../../frontend/src/infraestrutura/ai/cofre/FirestoreCofreIAStore';
it('coleção SDK explicitamente privada e sem ramo wildcard permissivo',()=>{
 const rules=fs.readFileSync(new URL('../../frontend/firestore.rules',import.meta.url),'utf8');
 expect(rules).toMatch(/match\s+\/ai_credential_vault\/\{[^}]+\}(?:\/\{[^}]+\})?\s*\{\s*allow read, write: if false;/);
});
it('hash distingue namespace e não expõe IDs no caminho',()=>{
 expect(COLECAO_COFRE_IA).toBe('ai_credential_vault');expect(idDocumentoCofreIA('firebase:42')).toMatch(/^[a-f0-9]{64}$/);expect(idDocumentoCofreIA('firebase:42')).not.toBe(idDocumentoCofreIA('django:42'));
});
it('store lê antes de escrever e transação de exclusão não deixa registro',async()=>{
 let data=null;const ordem=[],ref={get:async()=>({exists:!!data,data:()=>data})};const tx={get:async()=>{ordem.push('get');return {exists:!!data,data:()=>data};},set:(_ref,v)=>{ordem.push('set');data=v;},delete:()=>{ordem.push('delete');data=null;}};const doc=vi.fn(()=>ref),collection=vi.fn(()=>({doc})),db={collection,runTransaction:async fn=>fn(tx)};
 const store=new FirestoreCofreIAStore({db});expect(await store.ler('firebase:A')).toBeNull();
 await store.transacionar('firebase:A',atual=>{expect(atual).toBeNull();return {registro:{version:'sintetica'},resultado:'ok'};});expect(ordem).toEqual(['get','set']);expect(await store.ler('firebase:A')).toEqual({version:'sintetica'});
 await store.transacionar('firebase:A',()=>({registro:null,resultado:undefined}));expect(data).toBeNull();expect(collection).toHaveBeenCalledWith('ai_credential_vault');
});
