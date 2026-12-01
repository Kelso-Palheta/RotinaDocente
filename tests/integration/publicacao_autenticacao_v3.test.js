import { it, expect, vi, afterEach } from 'vitest';
const auth = vi.hoisted(() => ({ verificar: vi.fn() }));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({ getAuth: () => ({ verifyIdToken: auth.verificar }) }));
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('@/infraestrutura/alunos/registroServidor', () => ({
  criarRegistroAcessoServidor: () => ({
    registrar: async () => ({ nome: 'Ana Exemplo', login: 'ana1503', loginKey: 'a'.repeat(64) }),
  }),
}));
import { POST } from '@/app/api/publicar-notas/route';
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
const request = (token = 'valido', userId = 'p') => new Request('http://localhost/api/publicar-notas', { method: 'POST', headers: token ? { authorization: `Bearer ${token}` } : {}, body: JSON.stringify({ userId, turmas: [{ id: 't', alunos: [] }] }) });
it.each(['expirado', 'revogado', 'falso'])('rejeita token %s sem acessar Firestore', async token => {
 auth.verificar.mockRejectedValueOnce(new Error('credencial privada'));
 const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
 const r = await POST(request(token));
 expect(r.status).toBe(401); expect(fetchMock).not.toHaveBeenCalled();
 expect(await r.text()).not.toContain('credencial privada');
 expect(auth.verificar).toHaveBeenCalledWith(token, true);
});
it('rejeita UID forjado no corpo antes de acessar Firestore', async () => {
 auth.verificar.mockResolvedValueOnce({ uid: 'professor-real' });
 const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
 const r = await POST(request()); expect(r.status).toBe(403); expect(fetchMock).not.toHaveBeenCalled();
});
it('ausência de Bearer não tenta verificar nem acessar Firestore', async () => {
 const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
 expect((await POST(request(null))).status).toBe(401);
 expect(auth.verificar).not.toHaveBeenCalled(); expect(fetchMock).not.toHaveBeenCalled();
});
it('aceita somente o UID verificado e mantém resposta individual da publicação', async () => {
 auth.verificar.mockResolvedValueOnce({ uid: 'p' });
 const fetchMock = vi.fn(async (_url, options) => options?.method === 'PATCH' ? { ok: true, json: async () => ({}) } : { status: 404 });
 vi.stubGlobal('fetch', fetchMock);
 const r = await POST(new Request('http://localhost/api/publicar-notas', { method: 'POST', headers: { authorization: 'Bearer valido' }, body: JSON.stringify({ userId: 'p', turmas: [{ id: 't', nome: 'Turma', alunos: [{ id: 'a', nome: 'Ana Exemplo', dataNascimento: '1503' }], bimestres: { 1: { atividades: [], notas: { a: { simulado: 0 }, colega: { simulado: 9 } } } } }] }) }));
 expect(r.status).toBe(200); expect(await r.json()).toMatchObject({ total: 1, erros: 0 });
 const chamada = fetchMock.mock.calls.find(([url]) => url.includes('notasAluno/'));
 const fields = JSON.parse(chamada[1].body).fields;
 expect(fields.bimestres.mapValue.fields['1'].mapValue.fields.notas.mapValue.fields).toEqual({ a: { mapValue: { fields: { simulado: { doubleValue: 0 } } } } });
});
