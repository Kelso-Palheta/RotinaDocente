import { it, expect } from 'vitest';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
it('CF-10/13: segunda página alcança todas as atribuições além das primeiras21', async () => {
  const registros = Array.from({ length: 30 }, (_, i) => {
    const aplicacaoId = `ap-${i + 1}`;
    const publicadoEmMs = 30 - i;
    const cursor = Buffer.from(JSON.stringify({ publicadoEmMs, aplicacaoId })).toString('base64url');
    return { aplicacaoId, publicadoEmMs, cursor, destId: 'dest', enviadoEmMs: 1 };
  });
  const store = {
    listarVinculosAluno: async () => [{ professorUid: 'prof', turmaId: 'turma', alunoId: 'aluno' }],
    lerTurmasDocente: async () => [{ id: 'turma', alunos: [{ id: 'aluno' }] }],
    // Contrato atual do FirestoreStore: ordenação estável e fronteira exclusiva por origem.
    // O serviço decodifica cursor externo v2 antes de consultar este store.
    listarDestinatariosPorAluno: async (_, { limite, cursor }) => {
      const fronteira = cursor ? JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) : null;
      return registros.filter((r) => !fronteira || r.publicadoEmMs < fronteira.publicadoEmMs ||
        (r.publicadoEmMs === fronteira.publicadoEmMs && r.aplicacaoId < fronteira.aplicacaoId))
        .slice(0, limite);
    },
    doc: p => p,
    ler: async p => ({ id: p.split('/').pop(), estado: 'aberta', prazoEmMs: Date.now()+100000, versaoId: 'v' }),
  };
  const service = new RespostasAlunoService({ store });
  const ator = { tipo: 'aluno', loginKey: 'a'.repeat(64) };
  const primeira = await service.listarCards(ator, { limite: 20 });
  const segunda = await service.listarCards(ator, { limite: 20, cursor: primeira.proximoCursor });
  expect(primeira.formularios).toHaveLength(20);
  expect(segunda.formularios).toHaveLength(10);
});
