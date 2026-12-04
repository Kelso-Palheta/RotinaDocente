import { expect, it } from 'vitest';
import { planejarPublicacao } from '@/dominio/diario/publicacaoIncremental';
const turma = {
  id: 't',
  nome: '103',
  anoLetivo: 2026,
  alunos: [
    { id: 'a', nome: 'Ana' },
    { id: 'b', nome: 'Bia' },
  ],
  bimestres: {
    1: {
      atividades: [{ id: 'x', nome: 'Sala', max: 2 }],
      notas: { a: { simulado: 0, x: 1 }, b: { simulado: 9 } },
    },
    2: { atividades: [], notas: { a: { simulado: 4 } } },
  },
  recuperacao: { a: { rec1: 5, rec2: 7 } },
};
it('ignora metadados e ordem; zero se distingue de ausência e dados de colegas não são projetados', () => {
  const primeiro = planejarPublicacao({
    turma,
    alunoId: 'a',
    periodo: '1',
    agora: 'agora',
  });
  expect(primeiro.mudou).toBe(true);
  expect(primeiro.documento.bimestres['1'].notas).toEqual({
    a: { simulado: 0, x: 1 },
  });
  const anterior = { ...primeiro.documento, atualizadoEm: 'ontem' };
  expect(
    planejarPublicacao({
      turma,
      alunoId: 'a',
      periodo: '1',
      privado: anterior,
      agora: 'depois',
    }).mudou,
  ).toBe(false);
  const nova = structuredClone(turma);
  delete nova.bimestres['1'].notas.a.simulado;
  expect(
    planejarPublicacao({
      turma: nova,
      alunoId: 'a',
      periodo: '1',
      privado: anterior,
    }).mudou,
  ).toBe(true);
  expect(primeiro.documento.bimestres['1'].notas.b).toBeUndefined();
});
it('alteração de outro aluno não publica este aluno; mudança de máximo/critério ou recuperação visível publica', () => {
  const privado = planejarPublicacao({
    turma,
    alunoId: 'a',
    periodo: '1',
  }).documento;
  const outra = structuredClone(turma);
  outra.bimestres['1'].notas.b.simulado = 3;
  expect(
    planejarPublicacao({ turma: outra, alunoId: 'a', periodo: '1', privado })
      .mudou,
  ).toBe(false);
  outra.bimestres['1'].atividades[0].max = 3;
  expect(
    planejarPublicacao({ turma: outra, alunoId: 'a', periodo: '1', privado })
      .mudou,
  ).toBe(true);
  const rec = structuredClone(turma);
  delete rec.recuperacao.a.rec1;
  const p = planejarPublicacao({
    turma: rec,
    alunoId: 'a',
    periodo: '1',
    privado,
  });
  expect(p.mudou).toBe(true);
  expect(p.documento.recuperacao.rec1).toBeNull();
});
it('publicação parcial preserva outros períodos e ano completo limpa períodos removidos sem ressuscitar legado', () => {
  const privado = planejarPublicacao({
    turma,
    alunoId: 'a',
    periodo: 'ano',
  }).documento;
  const nova = structuredClone(turma);
  nova.bimestres['1'].notas.a.x = 2;
  const parcial = planejarPublicacao({
    turma: nova,
    alunoId: 'a',
    periodo: '1',
    privado,
  }).documento;
  expect(parcial.bimestres['2']).toEqual(privado.bimestres['2']);
  expect(parcial.recuperacao.rec2).toBe(7);
  delete nova.bimestres['2'];
  const anual = planejarPublicacao({
    turma: nova,
    alunoId: 'a',
    periodo: 'ano',
    privado,
    legado: privado,
  }).documento;
  expect(anual.publicacaoCompleta).toBe(true);
  expect(anual.bimestres['2']).toBeUndefined();
});
it('compara boletim legado efetivo e trata limpeza sem confundir zero', () => {
  const legado = planejarPublicacao({
    turma,
    alunoId: 'a',
    periodo: 'ano',
  }).documento;
  expect(
    planejarPublicacao({ turma, alunoId: 'a', periodo: '1', legado }).mudou,
  ).toBe(false);
  const nova = structuredClone(turma);
  nova.bimestres['1'].notas.a = {};
  expect(
    planejarPublicacao({ turma: nova, alunoId: 'a', periodo: '1', legado })
      .documento.bimestres['1'].notas,
  ).toEqual({});
});
