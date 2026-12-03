import { it, expect } from 'vitest';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';

it('C-R5: atribuição ativa após21 destinatários revogados permanece alcançável', async () => {
  const registros = Array.from({ length: 22 }, (_, i) => ({
    aplicacaoId: `ap-${i + 1}`,
    destId: 'destino',
    revogado: i < 21,
    enviadoEmMs: null,
    publicadoEmMs: 1000 - i,
    cursor: Buffer.from(JSON.stringify({ publicadoEmMs: 1000 - i, aplicacaoId: `ap-${i + 1}` })).toString('base64url'),
  }));
  const store = {
    listarVinculosAluno: async () => [{ professorUid: 'prof', turmaId: 'turma', alunoId: 'aluno' }],
    lerTurmasDocente: async () => [{ id: 'turma', alunos: [{ id: 'aluno' }] }],
    // Contrato real do Store: limita resultados brutos, sem filtrar revogados na consulta.
    listarDestinatariosPorAluno: async (_, { limite, cursor }) => {
      const indice = cursor ? registros.findIndex(r => r.cursor === cursor) + 1 : 0;
      return registros.slice(indice, indice + limite);
    },
    doc: p => p,
    ler: async p => p.includes('/rascunhos/') ? null : ({ id: p.split('/').pop(), ownerUid: 'prof', estado: 'aberta', prazoEmMs: Date.now() + 100000, versaoId: 'v' }),
  };
  const service = new RespostasAlunoService({ store });
  const ator = { tipo: 'aluno', loginKey: 'a'.repeat(64) };
  const vistos = [];
  let cursor = null;
  for (let i = 0; i < 3; i++) {
    const pagina = await service.listarCards(ator, { limite: 20, cursor });
    vistos.push(...pagina.formularios);
    cursor = pagina.proximoCursor;
    if (!cursor) break;
  }
  expect(vistos.map(c => c.aplicacaoId)).toContain('ap-22');
});
