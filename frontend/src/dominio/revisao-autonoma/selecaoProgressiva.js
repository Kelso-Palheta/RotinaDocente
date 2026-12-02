import { embaralhar, falha } from '@/dominio/aula-gamificada/comum';

export const ESTRATEGIAS_SELECAO = Object.freeze(['fixa', 'progressiva']);
export const ORDEM_NIVEIS = Object.freeze(['facil', 'medio', 'dificil']);
export const ROTULO_TODOS_NIVEIS = 'Todos os níveis · progressivo';
export const PESOS_PROGRESSIVOS = Object.freeze({
  facil: 3,
  medio: 2,
  dificil: 1,
});
export const PROPORCOES_PROGRESSIVAS = Object.freeze({
  facil: 0.5,
  medio: 1 / 3,
  dificil: 1 / 6,
});
/** Limite operacional por sessão; orçamento em bytes (LIMITE_BYTES_SESSAO) é validado separadamente no servidor. */
export const MAX_QUESTOES_SESSAO = 60;

export function normalizarContagemNiveis(disponivel = {}) {
  const facil = Math.max(0, Math.floor(Number(disponivel.facil) || 0));
  const medio = Math.max(0, Math.floor(Number(disponivel.medio) || 0));
  const dificil = Math.max(0, Math.floor(Number(disponivel.dificil) || 0));
  return { facil, medio, dificil, total: facil + medio + dificil };
}

export function contarPorNivel(questoes = []) {
  const counts = { facil: 0, medio: 0, dificil: 0 };
  for (const q of questoes || []) {
    if (ORDEM_NIVEIS.includes(q?.dificuldade)) counts[q.dificuldade] += 1;
  }
  return { ...counts, total: counts.facil + counts.medio + counts.dificil };
}

const plural = (n, sing, plur) => `${n} ${n === 1 ? sing : plur}`;

export function formatarComposicao(composicao = {}) {
  const { facil, medio, dificil, total } = normalizarContagemNiveis(composicao);
  if (total === 0) return '0 questões';
  const partes = [];
  if (facil > 0) partes.push(plural(facil, 'fácil', 'fáceis'));
  if (medio > 0) partes.push(plural(medio, 'média', 'médias'));
  if (dificil > 0) partes.push(plural(dificil, 'difícil', 'difíceis'));
  const desc = partes.length === 1
    ? partes[0]
    : partes.length === 2
      ? `${partes[0]} e ${partes[1]}`
      : `${partes[0]}, ${partes[1]} e ${partes[2]}`;
  return `${plural(total, 'questão', 'questões')}: ${desc}`;
}

export function calcularCotasProgressivas(
  disponivelPorNivel,
  quantidade,
  { usarTodas = false, maxQuestoes = MAX_QUESTOES_SESSAO } = {},
) {
  const disp = normalizarContagemNiveis(disponivelPorNivel);
  if (disp.total < 1) {
    throw falha(422, 'Não há questões liberadas para esta seleção.');
  }
  if (usarTodas) {
    if (disp.total > maxQuestoes) {
      throw falha(
        422,
        `Este conteúdo possui ${disp.total} questões disponíveis, acima do limite máximo de ${maxQuestoes} por sessão.`,
      );
    }
    return { facil: disp.facil, medio: disp.medio, dificil: disp.dificil, total: disp.total };
  }
  const alvo = Number(quantidade);
  if (!Number.isInteger(alvo) || alvo < 1) {
    throw falha(422, 'Escolha uma quantidade válida de questões.');
  }
  if (alvo > maxQuestoes) {
    throw falha(422, `O limite máximo por sessão é de ${maxQuestoes} questões.`);
  }
  if (alvo > disp.total) {
    throw falha(422, `Há somente ${disp.total} questões disponíveis nesta seleção.`);
  }

  const cotas = { facil: 0, medio: 0, dificil: 0 };
  const fixos = new Set();
  let restante = alvo;

  // Método proporcional dos maiores restos (Hamilton), fixando apenas níveis saturados.
  while (restante > 0) {
    const ativos = ORDEM_NIVEIS.filter((n) => !fixos.has(n) && disp[n] > 0);
    if (!ativos.length) break;

    const pesoTotal = ativos.reduce((s, n) => s + PESOS_PROGRESSIVOS[n], 0);
    const tentativa = {};
    const restos = {};
    let somaBase = 0;

    for (const n of ativos) {
      const num = restante * PESOS_PROGRESSIVOS[n];
      const base = Math.floor(num / pesoTotal);
      tentativa[n] = base;
      restos[n] = num % pesoTotal;
      somaBase += base;
    }

    const falta = restante - somaBase;
    const ordenados = [...ativos].sort((a, b) => {
      if (restos[b] !== restos[a]) return restos[b] - restos[a];
      return ORDEM_NIVEIS.indexOf(a) - ORDEM_NIVEIS.indexOf(b);
    });
    for (let i = 0; i < falta; i++) {
      tentativa[ordenados[i]] += 1;
    }

    const saturados = ativos.filter((n) => tentativa[n] > disp[n]);
    if (saturados.length > 0) {
      for (const n of saturados) {
        cotas[n] = disp[n];
        fixos.add(n);
        restante -= disp[n];
      }
      continue;
    }

    for (const n of ativos) {
      cotas[n] = tentativa[n];
    }
    restante = 0;
  }

  return { ...cotas, total: cotas.facil + cotas.medio + cotas.dificil };
}

export function ordenarQuestoesProgressivas(questoes = []) {
  const rank = (n) => {
    const idx = ORDEM_NIVEIS.indexOf(n);
    return idx === -1 ? ORDEM_NIVEIS.length : idx;
  };
  return [...(questoes || [])].sort((a, b) => rank(a?.dificuldade) - rank(b?.dificuldade));
}

export function selecionarQuestoesProgressivas(
  questoes = [],
  { quantidade = null, usarTodas = false, seed = '', embaralharFn = null, maxQuestoes = MAX_QUESTOES_SESSAO } = {},
) {
  const unicas = [];
  const vistos = new Set();
  for (const q of questoes || []) {
    if (!q || !ORDEM_NIVEIS.includes(q.dificuldade)) continue;
    const id = q.id || JSON.stringify(q);
    if (vistos.has(id)) continue;
    vistos.add(id);
    unicas.push(q);
  }

  const porNivel = { facil: [], medio: [], dificil: [] };
  for (const q of unicas) porNivel[q.dificuldade].push(q);

  const composicao = calcularCotasProgressivas(
    { facil: porNivel.facil.length, medio: porNivel.medio.length, dificil: porNivel.dificil.length },
    quantidade,
    { usarTodas, maxQuestoes },
  );

  const sortear = embaralharFn || ((lista, nivel) => embaralhar(lista, `${seed}:${nivel}`));
  const selecionadas = [];
  for (const nivel of ORDEM_NIVEIS) {
    const cota = composicao[nivel];
    if (cota <= 0) continue;
    const sorteadas = [...sortear([...porNivel[nivel]], nivel)].slice(0, cota);
    if (sorteadas.length !== cota) {
      throw falha(422, 'Não foi possível selecionar todas as questões necessárias.');
    }
    selecionadas.push(...sorteadas);
  }

  return { questoes: selecionadas, composicao };
}
