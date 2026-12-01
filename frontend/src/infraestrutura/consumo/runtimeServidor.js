import { getAdminApp } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { GoogleConsumoGateway } from './GoogleConsumoGateway';
import { ConsumoService } from '@/aplicacao/consumo/ConsumoService';
import { criarHandlerConsumo } from '@/apresentacao/consumo/http';
import { saudeConsumo } from './telemetriaServidor';
let service;
export function obterConsumo(filtros = {}) {
  if (!service) {
    const app = getAdminApp();
    service = new ConsumoService({
      gateway: new GoogleConsumoGateway({
        projectId: app.options.credential?.projectId || app.options.projectId || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        getAccessToken: () => app.options.credential.getAccessToken()
      }),
      saude: saudeConsumo
    });
  }
  return service.carregar(filtros);
}
export const handlerConsumo = criarHandlerConsumo({
  verificarToken: token => getAuth(getAdminApp()).verifyIdToken(token, true),
  service: {
    carregar: obterConsumo
  },
  adminUids: (process.env.CONSUMO_ADMIN_UIDS || '').split(',').map(s => s.trim()).filter(Boolean)
});
