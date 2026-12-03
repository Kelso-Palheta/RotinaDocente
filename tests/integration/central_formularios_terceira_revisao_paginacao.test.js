import { it, expect } from 'vitest';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
it('paginação entre professores não salta ativa posterior ao lote de revogados do outro vínculo', async () => {
  const dA = destIdCanonico('prof-A', 't', 'al');
  const dB = destIdCanonico('prof-B', 't', 'al');
  const registros = [
    ...Array.from({ length: 21 }, (_, i) => ({ destId: dA, aplicacaoId: `rev-${i}`, publicadoEmMs: 1000-i, revogado: true })),
    { destId: dA, aplicacaoId: 'ativa-A', publicadoEmMs: 979, revogado: false },
    { destId: dB, aplicacaoId: 'ativa-B', publicadoEmMs: 100, revogado: false },
  ].map(r => ({ ...r, enviadoEmMs: null, cursor: Buffer.from(JSON.stringify({ publicadoEmMs: r.publicadoEmMs, aplicacaoId: r.aplicacaoId })).toString('base64url') }));
  const store = {
    listarVinculosAluno: async () => ['prof-A', 'prof-B'].map(professorUid => ({ professorUid, turmaId: 't', alunoId: 'al' })),
    lerTurmasDocente: async () => [{ id: 't', alunos: [{ id: 'al' }] }],
    listarDestinatariosPorAluno: async (ids, { limite, cursor }) => {
      const c = cursor ? JSON.parse(Buffer.from(cursor, 'base64url').toString()) : null;
      return registros.filter(r => ids.includes(r.destId) && (!c || r.publicadoEmMs < c.publicadoEmMs || (r.publicadoEmMs === c.publicadoEmMs && r.aplicacaoId < c.aplicacaoId))).slice(0, limite);
    },
    doc: p => p,
    ler: async p => p.includes('/rascunhos/') ? null : ({ id: p.split('/').pop(), ownerUid: p.endsWith('ativa-A') ? 'prof-A' : 'prof-B', estado: 'aberta', prazoEmMs: Date.now()+100000, titulo: p.split('/').pop() }),
  };
  const r = await new RespostasAlunoService({ store }).listarCards({ tipo: 'aluno', loginKey: 'a'.repeat(64) });
  expect(r.formularios.map(f => f.aplicacaoId).sort()).toEqual(['ativa-A', 'ativa-B']);
});
