import { getAdminDb } from '@/lib/firebase-admin';
import { RegistroAcessoAlunoService } from '@/aplicacao/alunos/RegistroAcessoAlunoService';
import { FieldPath } from 'firebase-admin/firestore';

export function criarRegistroAcessoServidor(db = getAdminDb({ modulo: 'acessos' })) {
  return new RegistroAcessoAlunoService({
    listarVinculos: async (uid, { turmaId, cursor } = {}) => {
      const path = `professores/${uid}/acessosAluno`;
      let query = db.collection(path);
      if (turmaId) query = query.where('turmaId', '==', turmaId);
      query = query.orderBy(FieldPath.documentId());
      if (cursor) query = query.startAfter(db.doc(`${path}/${cursor}`));
      const snap = await query.limit(201).get();
      const lote = snap.docs.slice(0, 200);
      return { vinculos: lote.filter(doc => /^[a-f0-9]{64}$/.test(doc.id)).map(doc => ({ path: `alunoLogin/${doc.id}/vinculos/${uid}`, data: doc.data() })), proximoCursor: snap.docs.length > 200 ? lote.at(-1).id : null };
    },
    transaction: fn => db.runTransaction(tx => fn({
      get: async path => {
        const snap = await tx.get(db.doc(path));
        return snap.exists ? snap.data() : null;
      },
      set: (path, data) => tx.set(db.doc(path), data),
      delete: path => tx.delete(db.doc(path)),
    })),
  });
}
