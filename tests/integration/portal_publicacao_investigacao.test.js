import { afterEach, expect, it, vi } from 'vitest';
vi.mock(
  '../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js',
  () => ({ getAuth: () => ({ verifyIdToken: async () => ({ uid: 'p' }) }) }),
);
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('@/infraestrutura/alunos/registroServidor', () => ({
  criarRegistroAcessoServidor: () => ({
    registrar: async (_uid, { alunoId }) => ({ nome: `Pessoa ${alunoId}` }),
  }),
}));
import { POST } from '@/app/api/publicar-notas/route';
afterEach(() => vi.unstubAllGlobals());
const turma = (id) => ({
  id,
  nome: id,
  alunos: [
    { id: 'a', nome: 'Ana', dataNascimento: '1503' },
    { id: 'b', nome: 'Bia', dataNascimento: '1603' },
  ],
  bimestres: { 1: { atividades: [], notas: { a: { simulado: 5 } } } },
});
async function publicar(turmas, alvos = null) {
  const res = await POST(
    new Request('http://localhost/api/publicar-notas', {
      method: 'POST',
      headers: { Authorization: 'Bearer teste' },
      body: JSON.stringify({ userId: 'p', turmas, periodo: '1', alvos }),
    }),
  );
  expect(res.status).toBe(200);
  return res.json();
}
it('caracterização: duas publicações idênticas regravam todos os alunos da turma enviada, sem comparar dados publicados', async () => {
  const rede = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
  vi.stubGlobal('fetch', rede);
  const primeira = await publicar([turma('103')]);
  const segunda = await publicar([turma('103')]);
  expect(primeira.total).toBe(2);
  expect(segunda.total).toBe(2);
  expect(rede).toHaveBeenCalledTimes(4);
  expect(rede.mock.calls.every(([, op]) => op.method === 'PATCH')).toBe(true);
  const payloads = rede.mock.calls.map(([url, op]) => {
    const fields = JSON.parse(op.body).fields;
    delete fields.atualizadoEm;
    return { path: new URL(url).pathname, fields };
  });
  expect(payloads.slice(0, 2)).toEqual(payloads.slice(2));
  expect(primeira.resultados.map((r) => r.turmaId)).toEqual(['103', '103']);
});
it('caracterização: API respeita turmas recebidas e seleção explícita de alunos; lista com duas turmas publica ambas', async () => {
  const rede = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
  vi.stubGlobal('fetch', rede);
  const todas = await publicar([turma('103'), turma('104')]);
  expect(todas.total).toBe(4);
  expect(new Set(todas.resultados.map((r) => r.turmaId))).toEqual(
    new Set(['103', '104']),
  );
  rede.mockClear();
  const restrita = await publicar(
    [turma('103'), turma('104')],
    [{ turmaId: '103', alunoId: 'b' }],
  );
  expect(rede).toHaveBeenCalledTimes(1);
  expect(restrita.resultados).toMatchObject([{ turmaId: '103', alunoId: 'b' }]);
});
