import { getAdminDb } from '@/lib/firebase-admin';
import { PublicacaoNotasService } from '@/aplicacao/diario/PublicacaoNotasService';

export function criarPublicacaoServidor(db = getAdminDb({ modulo: 'diario' })) {
  return new PublicacaoNotasService({
    store: {
      transaction: (fn) =>
        db.runTransaction(async (tx) => {
          const cache = new Map();
          return fn({
            get: async (path) => {
              if (!cache.has(path))
                cache.set(
                  path,
                  tx
                    .get(db.doc(path))
                    .then((s) => (s.exists ? s.data() : null)),
                );
              return cache.get(path);
            },
            set: (path, data) => tx.set(db.doc(path), data),
          });
        }),
    },
  });
}
