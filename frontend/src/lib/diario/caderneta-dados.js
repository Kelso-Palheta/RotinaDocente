import { calcDesempenhoAnual, fmt } from '@/utils/diario/calculos';

/** Projeção de apresentação: utiliza exclusivamente as substituições do cálculo atual. */
export function criarLinhasCaderneta(turma) {
  return turma.alunos.map((aluno, idx) => {
    const desempenho = calcDesempenhoAnual(turma, aluno.id);
    const registradas = turma.recuperacao?.[aluno.id] || {};
    const recuperacoes = [1, 2].map(semestre => {
      const bruto = registradas[`rec${semestre}`];
      const nota = bruto === null || bruto === undefined || bruto === '' ? null : Number(bruto);
      const resultado = desempenho[`S${semestre}`];
      let substituicao = nota === null ? '' : 'Sem substituição';
      if (resultado.substituted) {
        const posicao = resultado.substituted === 'first' ? 0 : 1;
        const bimestre = (semestre - 1) * 2 + posicao;
        const utilizada = posicao === 0 ? resultado.finalN1 : resultado.finalN2;
        substituicao = `${bimestre + 1}º bim: ${fmt(desempenho.bimTotais[bimestre])} > ${fmt(utilizada)}`;
      }
      return { nota, substituicao };
    });
    return { ordem: idx + 1, aluno, ...desempenho, recuperacoes };
  });
}
