import {createHash} from 'node:crypto';
import {getAdminDb} from '@/lib/firebase-admin';
import {erroCofre} from '@/dominio/ai/cofre/contrato';
export const COLECAO_COFRE_IA='ai_credential_vault';
export function ambienteCofreIA(env=process.env) {
  const ambiente=env.VERCEL_ENV||'development';
  if(!['production','preview','development'].includes(ambiente))throw erroCofre();
  return ambiente;
}
export const idDocumentoCofreIA=(conta,ambiente=ambienteCofreIA())=>createHash('sha256').update(JSON.stringify([ambiente,conta]),'utf8').digest('hex');
export class FirestoreCofreIAStore {
  constructor({db,env=process.env}={}) {this.db=db;this.env=env;}
  banco() {return this.db||getAdminDb({modulo:'cofre-ia'});}
  ref(conta) {return this.banco().collection(COLECAO_COFRE_IA).doc(idDocumentoCofreIA(conta,ambienteCofreIA(this.env)));}
  async ler(conta) {const s=await this.ref(conta).get();return s.exists?s.data():null;}
  async transacionar(conta,fn) {
    const db=this.banco(),ref=this.ref(conta);
    return db.runTransaction(async tx=>{const snap=await tx.get(ref);const {registro,resultado}=fn(snap.exists?snap.data():null);if(registro===null)tx.delete(ref);else tx.set(ref,registro);return resultado;});
  }
}
