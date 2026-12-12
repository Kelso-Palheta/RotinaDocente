import { Timestamp } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase-admin';
import { NovosEnviosService } from '@/aplicacao/envios/NovosEnviosService';
export function criarNovosEnvios(db = getAdminDb({
  modulo: 'atividades'
})) {
  return new NovosEnviosService({
    store: {
      get: async path => {
        const snap = await db.doc(path).get();
        return snap.exists ? snap.data() : null;
      },
      count: async (f, desde, corte) => {
        let query = db.collection(f.colecao);
        for (const filtro of f.filtros) query = query.where(...filtro);
        if (f.minimo !== undefined) query = query.where(f.campo, '>', f.minimo);
        if (desde !== null) query = query.where(f.campo, '>', f.timestamp ? Timestamp.fromMillis(desde) : desde);
        // First read keeps legacy deliveries without timestamps visible; ACK never
        // advances beyond the observed cutoff, so concurrent arrivals remain new.
        if (desde !== null || f.minimo !== undefined) query = query.where(f.campo, '<=', f.timestamp ? Timestamp.fromMillis(corte) : corte);
        return (await query.count().get()).data().count;
      },
      marcar: (path, corte) => db.runTransaction(async tx => {
        const ref = db.doc(path),
          s = await tx.get(ref);
        if (corte > (s.data()?.corte || 0)) tx.set(ref, {
          corte
        });
      })
    }
  });
}
