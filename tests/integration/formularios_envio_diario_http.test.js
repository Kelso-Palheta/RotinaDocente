import { it, expect, vi } from 'vitest';
import { criarHandlerEnvioDiario } from '@/infraestrutura/formularios/http';
it('prévia/confirmar usam origem e identidade canônica e DTO privado', async () => {
  const service = {
    previa: vi.fn(async (a) => ({ owner: a.uid })),
    confirmar: vi.fn(async () => ({ recibo: { id: 'r' } })),
    destinos: vi.fn(async () => ({ contexto: {} })),
  };
  const h = criarHandlerEnvioDiario({
    autenticar: async () => ({ tipo: 'professor', uid: 'real' }),
    service,
  });
  const req = (origin) =>
    new Request(
      'https://app.test/api/formularios/aplicacoes/ap/diario/previa',
      {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: '{}',
      },
    );
  expect((await h.previa(req('https://evil.test'), 'ap')).status).toBe(403);
  expect(service.previa).not.toHaveBeenCalled();
  const r = await h.previa(req('https://app.test'), 'ap');
  expect(r.headers.get('cache-control')).toBe('private, no-store');
  expect(await r.json()).toEqual({ owner: 'real' });
  expect(
    (
      await h.confirmar(
        new Request('https://app.test/x', { method: 'GET' }),
        'ap',
      )
    ).status,
  ).toBe(405);
});
it('sessão inválida não chama serviço', async () => {
  const service = { destinos: vi.fn() };
  const h = criarHandlerEnvioDiario({
    autenticar: async () => {
      throw Object.assign(Error('invalid'), { status: 401 });
    },
    service,
  });
  expect(
    (await h.destinos(new Request('https://app.test/x'), 'ap')).status,
  ).toBe(401);
  expect(service.destinos).not.toHaveBeenCalled();
});
