import { it, expect, vi, beforeEach } from 'vitest';
const f = vi.hoisted(() => ({ dados: {}, gravar: vi.fn() }));
vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('../../frontend/node_modules/firebase/firestore/dist/index.mjs', () => ({
 doc: (_db, ...partes) => partes.join('/'),
 setDoc: (ref, valor, opcoes) => {
   f.gravar(ref, valor, opcoes);
   // Firestore: mergeFields no mapa substitui o campo; merge:true preserva folhas antigas.
   if (opcoes.mergeFields?.includes('bimestres')) f.dados = { ...f.dados, ...valor };
   else if (opcoes.mergeFields?.some(campo => campo.startsWith('bimestres.'))) {
     for (const campo of opcoes.mergeFields) {
       const [raiz, periodo] = campo.split('.');
       if (periodo) f.dados[raiz] = { ...f.dados[raiz], [periodo]: valor[raiz][periodo] };
       else f.dados[raiz] = valor[raiz];
     }
   }
   else f.dados = { ...f.dados, ...valor, bimestres: { ...f.dados.bimestres, ...Object.fromEntries(Object.entries(valor.bimestres).map(([p, b]) => [p, { ...b, notas: { ...f.dados.bimestres?.[p]?.notas, ...b.notas } }])) } };
 },
 writeBatch: () => ({ set: (ref, valor, opcoes) => {
   f.gravar(ref, valor, opcoes);
   if (opcoes.mergeFields?.includes('bimestres')) f.dados = { ...f.dados, ...valor };
   else f.dados = { ...f.dados, ...valor, bimestres: { 1: { notas: { ...f.dados.bimestres?.[1]?.notas, ...valor.bimestres?.[1]?.notas } } } };
 }, commit: async () => {} }),
 serverTimestamp: () => 'agora', collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(), deleteDoc: vi.fn(), runTransaction: vi.fn(),
}));
import { syncSingleNotasAluno, syncNotasAluno } from '@/lib/firebase-atividades';
beforeEach(() => { f.gravar.mockClear(); f.dados = { nome: 'Ana', outroCampo: 'preservado', bimestres: { 1: { notas: { a: { x: 1 }, colega: { x: 8 } } } } }; });
it.each(['individual', 'turma'])('sincronização %s substitui mapa legado sem manter colegas', async modo => {
 const bimestres = { 1: { atividades: [], notas: { a: { x: 0 }, colega: { x: 9 } } } };
 if (modo === 'individual') await syncSingleNotasAluno('p', 't', 'a', bimestres);
 else await syncNotasAluno('p', 't', { alunos: [{ id: 'a', nome: 'Ana' }], bimestres });
 expect(f.dados.bimestres[1].notas).toEqual({ a: { x: 0 } });
 expect(f.dados.outroCampo).toBe('preservado');
});
