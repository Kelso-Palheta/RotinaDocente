import { FirestoreRevisaoStore } from '@/infraestrutura/revisao/FirestoreStore';

/**
 * Firestore store specialized for Aula Gamificada read projections.
 * Extends the legacy revision store with a read‑only transaction helper.
 */
export class FirestoreLeituraStore extends FirestoreRevisaoStore {
  /**
   * Execute a read‑only transaction.
   * @param {function({get: function(string): Promise<any>, list: function(string,Array): Promise<any>}): Promise<any>} fn
   *   Callback receiving read helpers. It must not perform writes.
   * @returns {Promise<any>} Result of the callback.
   */
  async readTransaction(fn) {
    // Firestore SDK supports read‑only transactions via the options argument.
    // This wrapper mirrors the `transaction` method but enforces read‑only.
    return this.db.runTransaction(async transaction => {
      const ler = async referencia => transaction.get(referencia);
      return fn({
        get: async path => {
          const snapshot = await ler(this.db.doc(path));
          return snapshot.exists ? snapshot.data() : null;
        },
        list: async (path, filtros = []) => {
          // Apply filters similarly to the legacy `consulta` logic.
          const consulta = filtros.reduce((query, filtro) => {
            if (!Array.isArray(filtro) || filtro.length !== 3) {
              throw new TypeError('Filtro inválido para list em readTransaction');
            }
            return query.where(...filtro);
          }, this.db.collection(path));
          const snapshot = await ler(consulta);
          return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
        },
      });
    }, { readOnly: true });
  }
}

export default FirestoreLeituraStore;
