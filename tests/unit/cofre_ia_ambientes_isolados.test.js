import {it,expect,vi} from 'vitest';
import {FirestoreCofreIAStore} from '../../frontend/src/infraestrutura/ai/cofre/FirestoreCofreIAStore';
function banco(){const m=new Map();return {collection:n=>({doc:id=>{const k=n+'/'+id;return {k,get:async()=>({exists:m.has(k),data:()=>m.get(k)})};}}),runTransaction:async f=>f({get:async r=>r.get(),set:(r,v)=>m.set(r.k,v),delete:r=>m.delete(r.k)})};}
it('mesma conta em prévia não lê nem substitui ou exclui credencial de produção',async()=>{
 const db=banco(),prod=new FirestoreCofreIAStore({db,env:{VERCEL_ENV:'production'}}),preview=new FirestoreCofreIAStore({db,env:{VERCEL_ENV:'preview'}});
 await prod.transacionar('firebase:A',()=>({registro:{valor:'cofre-producao'},resultado:null}));expect(await preview.ler('firebase:A')).toBeNull();
 await preview.transacionar('firebase:A',()=>({registro:{valor:'cofre-previa'},resultado:null}));expect(await prod.ler('firebase:A')).toEqual({valor:'cofre-producao'});
 await preview.transacionar('firebase:A',()=>({registro:null}));expect(await prod.ler('firebase:A')).toEqual({valor:'cofre-producao'});
});
it('ambiente local indefinido não usa produção; ambiente desconhecido falha fechado',()=>{
 const db=banco(),local=new FirestoreCofreIAStore({db,env:{}}),prod=new FirestoreCofreIAStore({db,env:{VERCEL_ENV:'production'}});
 expect(local.ref('firebase:A').k).not.toBe(prod.ref('firebase:A').k);expect(()=>new FirestoreCofreIAStore({db,env:{VERCEL_ENV:'invalido'}}).ref('firebase:A')).toThrow();
});
