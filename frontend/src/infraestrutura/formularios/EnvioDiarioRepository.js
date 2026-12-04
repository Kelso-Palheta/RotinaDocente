/** Repositório Admin: nenhuma operação usa SDK cliente ou credencial compartilhada. */
export class EnvioDiarioRepository {
  constructor({ db }) {
    this.db = db;
  }
  async get(path, tx = null) {
    const ref = this.db.doc(path),
      snap = tx ? await tx.get(ref) : await ref.get();
    return snap.exists ? snap.data() : null;
  }
  set(path, data, tx = null) {
    if (tx) {
      tx.set(this.db.doc(path), data);
      return;
    }
    return this.db.doc(path).set(data);
  }
  async list(
    path,
    {
      limite = 400,
      aplicacaoId = null,
      cursor = null,
      professorId = null,
      campos = null,
    } = {},
    tx = null,
  ) {
    let query = this.db.collection(path);
    if (campos) query = query.select(...campos);
    if (professorId) query = query.where('professorId', '==', professorId);
    if (aplicacaoId) query = query.where('aplicacaoId', '==', aplicacaoId);
    if (cursor) {
      const ref = this.db.doc(`${path}/${cursor}`);
      const snap = tx ? await tx.get(ref) : await ref.get();
      if (
        !snap.exists ||
        (aplicacaoId && snap.data().aplicacaoId !== aplicacaoId)
      )
        return [];
      query = query.startAfter(snap);
    }
    const final = query.orderBy('__name__').limit(limite);
    const snap = tx ? await tx.get(final) : await final.get();
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  }
  transaction(fn) {
    return this.db.runTransaction(fn);
  }
}
