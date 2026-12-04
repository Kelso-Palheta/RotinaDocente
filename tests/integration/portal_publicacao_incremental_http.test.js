import { afterEach, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => ({ publicar: vi.fn() }));
vi.mock(
  '../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js',
  () => ({ getAuth: () => ({ verifyIdToken: async () => ({ uid: 'p' }) }) }),
);
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('@/infraestrutura/diario/publicacaoServidor', () => ({
  criarPublicacaoServidor: () => ({ publicar: h.publicar }),
}));
import { POST } from '@/app/api/publicar-notas/route';
afterEach(() => vi.clearAllMocks());
it('modo alteradas deriva UID autenticado, preserva escopo e informa no-op sem chamar ramo legado', async () => {
  h.publicar.mockResolvedValueOnce({
    total: 0,
    semAlteracao: 1,
    erros: 0,
    resultados: [{ status: 'sem_alteracao' }],
  });
  const res = await POST(
    new Request('http://localhost/api/publicar-notas', {
      method: 'POST',
      headers: {
        authorization: 'Bearer teste',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        userId: 'p',
        modo: 'alteradas',
        turmaId: 't',
        turmas: [{ id: 't', alunos: [] }],
        periodo: '1',
      }),
    }),
  );
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ total: 0, semAlteracao: 1 });
  expect(h.publicar).toHaveBeenCalledWith(
    'p',
    expect.objectContaining({ turmaId: 't', periodo: '1' }),
  );
  expect(res.headers.get('cache-control')).toBe('private, no-store');
});
it('modo desconhecido não recai silenciosamente em publicação legada', async () => {
  const res = await POST(
    new Request('http://localhost/api/publicar-notas', {
      method: 'POST',
      headers: { authorization: 'Bearer teste' },
      body: JSON.stringify({ userId: 'p', modo: 'invalido', turmas: [] }),
    }),
  );
  expect(res.status).toBe(400);
  expect(h.publicar).not.toHaveBeenCalled();
});
