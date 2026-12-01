// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { criarHandlerConsumo } from '@/apresentacao/consumo/http';

describe('Consumo por usuário — handler HTTP e controle de acesso', () => {
  it('permite UID em adminUids mesmo com email_verified=false, bloqueia demais e suporta ?verificar=1', async () => {
    const service = { carregar: vi.fn(async (f) => ({ ok: true, f })) };
    const handler = criarHandlerConsumo({
      verificarToken: async (tok) =>
        tok === 'owner_unverified'
          ? { uid: 'uid_owner', email: 'kelsopalhetadev@gmail.com', email_verified: false }
          : { uid: 'prof_comum', email: 'prof@escola.br', email_verified: true },
      service,
      adminUids: ['uid_owner'],
    });

    const checkOwner = await handler(new Request('https://app.local/api/admin/consumo?verificar=1', {
      headers: { Authorization: 'Bearer owner_unverified' },
    }));
    expect(checkOwner.status).toBe(200);
    expect(await checkOwner.json()).toEqual({ autorizado: true });
    expect(service.carregar).not.toHaveBeenCalled();

    const checkProf = await handler(new Request('https://app.local/api/admin/consumo?verificar=1', {
      headers: { Authorization: 'Bearer prof_comum' },
    }));
    expect(checkProf.status).toBe(403);

    const dataOwner = await handler(new Request('https://app.local/api/admin/consumo?uid=alu_1&modulo=jogos', {
      headers: { Authorization: 'Bearer owner_unverified' },
    }));
    expect(dataOwner.status).toBe(200);
    expect(dataOwner.headers.get('cache-control')).toBe('private, no-store');
    expect(service.carregar).toHaveBeenCalledWith({ uid: 'alu_1', modulo: 'jogos', dataInicio: '', dataFim: '' });
  });
});
