export const SEM_SERIE_VALOR = '__sem_serie__';
export const SEM_CONTEUDO_VALOR = '__sem_conteudo__';

/**
 * Normaliza texto para busca parcial sem distinguir maiúsculas ou acentos.
 */
export function normalizarTextoBusca(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Extrai opções deduplicadas e ordenadas de série, disciplina e conteúdo sem mesclar séries distintas.
 */
export function extrairOpcoesFiltrosQuestoes(questoes = []) {
  const series = new Set();
  const disciplinas = new Set();
  const conteudos = new Set();
  let temSemSerie = false;
  let temSemConteudo = false;

  for (const q of questoes) {
    if (!q) continue;
    const serie = String(q.anoEscolar ?? '').trim();
    if (serie) series.add(serie);
    else temSemSerie = true;

    const disc = String(q.disciplina ?? '').trim();
    if (disc) disciplinas.add(disc);

    const cont = String(q.conteudo ?? '').trim();
    if (cont) conteudos.add(cont);
    else temSemConteudo = true;
  }

  const ordenar = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });
  return {
    series: [...series].sort(ordenar),
    disciplinas: [...disciplinas].sort(ordenar),
    conteudos: [...conteudos].sort(ordenar),
    temSemSerie,
    temSemConteudo,
  };
}

/**
 * Filtra questões já carregadas por série, disciplina, conteúdo e busca textual.
 */
export function filtrarQuestoesPorMetadados(
  questoes = [],
  { anoEscolar = '', disciplina = '', conteudo = '', busca = '' } = {},
) {
  const termo = normalizarTextoBusca(busca);
  return questoes.filter((q) => {
    if (!q) return false;
    const serie = String(q.anoEscolar ?? '').trim();
    const disc = String(q.disciplina ?? '').trim();
    const cont = String(q.conteudo ?? '').trim();

    if (anoEscolar) {
      if (anoEscolar === SEM_SERIE_VALOR) {
        if (serie) return false;
      } else if (serie !== anoEscolar) {
        return false;
      }
    }

    if (disciplina && disc !== disciplina) return false;

    if (conteudo) {
      if (conteudo === SEM_CONTEUDO_VALOR) {
        if (cont) return false;
      } else if (cont !== conteudo) {
        return false;
      }
    }

    if (termo) {
      const alvo = normalizarTextoBusca(`${disc} ${serie} ${cont} ${q.enunciado || ''}`);
      if (!alvo.includes(termo)) return false;
    }

    return true;
  });
}
