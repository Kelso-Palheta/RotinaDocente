import { getAdminDb } from '@/lib/firebase-admin';
import { PublicacaoRecuperacaoService } from '@/aplicacao/diario/PublicacaoRecuperacaoService';

export function criarPublicacaoRecuperacaoServidor(db = getAdminDb({ modulo: 'diario' })) {
  return new PublicacaoRecuperacaoService({ store: {
    transaction: fn => db.runTransaction(async tx => {
      const cache = new Map();
      return fn({
        get: path => {
          if (!cache.has(path)) cache.set(path, tx.get(db.doc(path)).then(s => s.exists ? s.data() : null));
          return cache.get(path);
        },
        set: (path, dados) => tx.set(db.doc(path), dados),
      });
    }),
  } });
}
