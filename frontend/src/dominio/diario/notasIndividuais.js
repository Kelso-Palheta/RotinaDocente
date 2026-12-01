/** Mantém o formato do boletim sem transportar o mapa de notas da turma. */
export function projetarBimestresAluno(bimestres, alunoId) {
  return Object.fromEntries(Object.entries(bimestres || {}).map(([periodo, dados]) => {
    const notas = dados?.notas;
    const possuiNota = notas && Object.hasOwn(notas, alunoId);
    return [periodo, {
      ...dados,
      notas: possuiNota ? { [alunoId]: notas[alunoId] } : {},
    }];
  }));
}
