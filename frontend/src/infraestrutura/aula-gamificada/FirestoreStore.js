import { FirestoreRevisaoStore } from '@/infraestrutura/revisao/FirestoreStore';
/** Adaptador próprio: polling consistente sem locks de escrita. Store da Revisão preservado. */
export class FirestoreStore extends FirestoreRevisaoStore {
  readOnly(executar) {
    return this.db.runTransaction(async tx => executar({
      get: async path => {
        const s = await tx.get(this.db.doc(path));
        return s.exists ? s.data() : null;
      }
    }), {
      readOnly: true
    });
  }
}
