import { dadosIguais } from './comparacao';
import { combinarNotasPublicadas } from './notasPublicadas';
import { validarCriterios, lerNumeroNota, CRITERIOS_PADRAO } from './criterios';
import { anoLetivoTurma } from './evolucao';

const ausente = (v) => v === undefined || v === null || v === '';
const falha = (mensagem) => Object.assign(new Error(mensagem), { status: 422 });
const copia = (v) => JSON.parse(JSON.stringify(v));
function nota(v, max) {
  if (ausente(v)) return null;
  try {
    return lerNumeroNota(v, 0, max);
  } catch {
    throw falha(
      'Há uma nota fora da escala. Confira o Diário antes de publicar.',
    );
  }
}
function bimestreAcademico(dados, alunoId) {
  const validada = validarCriterios(dados?.config || {});
  const config = Object.fromEntries(
    [...Object.keys(CRITERIOS_PADRAO), 'versaoCriterios'].map((c) => [
      c,
      validada[c],
    ]),
  );
  const atividades = (dados?.atividades || []).map((a) => ({
    id: a.id,
    nome: a.nome || a.id,
    max: lerNumeroNota(a.max, 0.01, 100),
  }));
  const ids = atividades.map((a) => a.id);
  if (new Set(ids).size !== ids.length)
    throw falha('Atividades com identificadores duplicados.');
  const fonte = dados?.notas?.[alunoId] || {},
    notas = {};
  for (const [campo, max] of [
    ['simulado', config.simuladoMaxLanca],
    ...atividades.map((a) => [a.id, a.max]),
  ]) {
    const valor = nota(fonte[campo], max);
    if (valor !== null) notas[campo] = valor;
  }
  return {
    atividades,
    config,
    notas: Object.keys(notas).length ? { [alunoId]: notas } : {},
  };
}
function conteudoPublicado(documento, alunoId, periodo) {
  const periodos =
    periodo === 'ano'
      ? Object.keys(documento?.bimestres || {}).filter((b) =>
          ['1', '2', '3', '4'].includes(b),
        )
      : [String(periodo)];
  const bimestres = Object.fromEntries(
    periodos.map((b) => [
      b,
      bimestreAcademico(documento?.bimestres?.[b], alunoId),
    ]),
  );
  const campos =
    periodo === 'ano'
      ? ['rec1', 'rec2']
      : [Number(periodo) <= 2 ? 'rec1' : 'rec2'];
  return {
    nome: documento?.nome || '',
    bimestres,
    recuperacao: Object.fromEntries(
      campos.map((c) => [c, nota(documento?.recuperacao?.[c], 10)]),
    ),
  };
}
export function conteudoPublicacao(turma, alunoId, periodo) {
  const aluno = turma.alunos.find((a) => a.id === alunoId);
  if (!aluno) throw falha('Aluno ausente da turma.');
  return conteudoPublicado(
    {
      nome: aluno.nome,
      bimestres: turma.bimestres,
      recuperacao: turma.recuperacao?.[alunoId],
    },
    alunoId,
    periodo,
  );
}
export function origemPublicacao(turma, alunoId, periodo) {
  const periodos = periodo === 'ano' ? ['1', '2', '3', '4'] : [String(periodo)];
  const camposRecuperacao =
    periodo === 'ano'
      ? ['rec1', 'rec2']
      : [Number(periodo) <= 2 ? 'rec1' : 'rec2'];
  return {
    turmaId: turma.id,
    anoLetivo: anoLetivoTurma(turma),
    turmaNome: turma.nome || '',
    matriculas: turma.alunos
      .map((a) => ({
        id: a.id,
        nome: a.nome || '',
        nascimento: a.dataNascimento || '',
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    conteudo: conteudoPublicacao(turma, alunoId, periodo),
    // A conferência é da turma inteira: uma edição concorrente exige nova conferência.
    notasConferidas: Object.fromEntries(
      periodos.map((b) => [b, turma.bimestres?.[b]?.notas || {}]),
    ),
    recuperacoesConferidas: Object.fromEntries(
      turma.alunos.map((a) => [
        a.id,
        Object.fromEntries(
          camposRecuperacao.map((c) => [
            c,
            turma.recuperacao?.[a.id]?.[c] ?? null,
          ]),
        ),
      ]),
    ),
  };
}
/** Compara somente o conteúdo acadêmico visível; timestamps não participam. */
export function planejarPublicacao({
  turma,
  alunoId,
  periodo,
  privado = null,
  legado = null,
  agora = null,
}) {
  const novo = conteudoPublicacao(turma, alunoId, periodo);
  const efetivo = combinarNotasPublicadas(legado, privado, alunoId);
  let atual;
  // A fonte deve ser válida; conteúdo publicado antigo inválido é corrigível.
  try {
    atual = conteudoPublicado(efetivo, alunoId, periodo);
  } catch {
    atual = null;
  }
  if (atual && dadosIguais(novo, atual)) return { mudou: false };
  const documento =
    periodo === 'ano'
      ? { ...novo, publicacaoCompleta: true, atualizadoEm: agora }
      : {
          ...(privado || {}),
          nome: novo.nome,
          bimestres: { ...(privado?.bimestres || {}), ...novo.bimestres },
          recuperacao: { ...(privado?.recuperacao || {}), ...novo.recuperacao },
          atualizadoEm: agora,
        };
  return { mudou: true, documento: copia(documento) };
}
