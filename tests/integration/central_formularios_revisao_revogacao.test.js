import { it, expect } from 'vitest';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
it('CF-05: vínculo revogado bloqueia acesso mesmo com matrícula e destinatário ativos', async () => {
  const store = {
    lerVinculoAluno: async () => ({ professorUid: 'prof', turmaId: 'turma', alunoId: 'aluno', revogado: true }),
    lerTurmasDocente: async () => [{ id: 'turma', alunos: [{ id: 'aluno' }] }],
    doc: p => p,
    ler: async () => ({ revogado: false }),
  };
  const servico = new RespostasAlunoService({ store });
  await expect(servico._validarElegibilidade('a'.repeat(64), { id: 'ap', ownerUid: 'prof', turmaId: 'turma' })).rejects.toMatchObject({ status: 403 });
});
