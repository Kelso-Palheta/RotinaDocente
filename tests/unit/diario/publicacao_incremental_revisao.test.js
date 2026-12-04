import { expect, it } from 'vitest';
import { planejarPublicacao } from '@/dominio/diario/publicacaoIncremental';
import { PublicacaoNotasService } from '@/aplicacao/diario/PublicacaoNotasService';

const turma = {
  id: 't',
  nome: '103',
  anoLetivo: 2026,
  alunos: [{ id: 'a', nome: 'Ana', dataNascimento: '1503' }],
  bimestres: { 1: { atividades: [], notas: { a: { simulado: 1 } } } },
};
it('revisão: escopo Todas contraditório com turma explícita deve ser rejeitado antes de I/O', () => {
  const service = new PublicacaoNotasService({
    store: {
      transaction: () => {
        throw Error('I/O indevido');
      },
    },
  });
  expect(() =>
    service.validar('p', {
      turmaId: 't',
      todasTurmas: true,
      turmas: [turma, { ...turma, id: 'outra' }],
      periodo: '1',
    }),
  ).toThrow(/escopo/i);
});
it('revisão: metadados de atualização dentro da configuração não alteram conteúdo acadêmico', () => {
  const origem = structuredClone(turma);
  origem.bimestres['1'].config = { atualizadoEm: 'antes' };
  const privado = planejarPublicacao({
    turma: origem,
    alunoId: 'a',
    periodo: '1',
  }).documento;
  origem.bimestres['1'].config.atualizadoEm = 'depois';
  expect(
    planejarPublicacao({ turma: origem, alunoId: 'a', periodo: '1', privado })
      .mudou,
  ).toBe(false);
});
it('revisão: nota publicada inválida pode ser substituída pelo Diário válido no período confirmado', () => {
  const privado = planejarPublicacao({
    turma,
    alunoId: 'a',
    periodo: '1',
  }).documento;
  privado.bimestres['1'].notas.a.simulado = 999;
  expect(
    planejarPublicacao({ turma, alunoId: 'a', periodo: '1', privado }).documento
      .bimestres['1'].notas.a.simulado,
  ).toBe(1);
});
