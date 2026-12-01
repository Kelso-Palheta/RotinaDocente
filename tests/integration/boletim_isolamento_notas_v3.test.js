import { it, expect, vi } from 'vitest';
vi.mock('@/lib/aluno/session', () => ({ getSessionFromRequest: () => ({ loginKey: 'lk', nome: 'Ana' }) }));
vi.mock('@/lib/firebase-admin', () => ({ getAdminDb: () => ({
  doc: path => ({ get: async () => path.includes('/vinculos/')
    ? { exists: true, data: () => ({ professorUid: 'p', turmaId: 't', alunoId: 'a' }) }
    : path.startsWith('notasAluno/')
      ? { exists: true, data: () => ({ nome: 'Ana', bimestres: { 1: { atividades: [{ id: 'x', nome: 'Teste' }], config: { max: 10 }, notas: { a: { x: 0 }, colega: { x: 8, feedback: 'privado' } } } }, recuperacao: { rec1: 0 } }) }
      : { exists: false } }),
  collection: () => ({ where() { return this; }, get: async () => ({ docs: [] }) }),
}) }));
import { GET } from '@/app/api/aluno/boletim/route';
it('boletim remove notas de colegas de documentos legados e preserva zero e configuração', async () => {
 const r = await GET(new Request('http://localhost/api/aluno/boletim?professorUid=p&turmaId=t&alunoId=a'));
 const { notas } = await r.json();
 expect(r.status).toBe(200);
 expect(notas.bimestres['1'].notas).toEqual({ a: { x: 0 } });
 expect(notas.bimestres['1'].atividades).toEqual([{ id: 'x', nome: 'Teste' }]);
 expect(notas.bimestres['1'].config).toEqual({ max: 10 });
 expect(notas.recuperacao).toEqual({ rec1: 0 });
 expect(JSON.stringify(notas)).not.toContain('colega');
 expect(JSON.stringify(notas)).not.toContain('privado');
});
