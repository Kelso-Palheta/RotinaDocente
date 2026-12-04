import { falhaFormulario } from './estados';

const MAPAS = {
  jogos_estudantes_v1: [
    ['Responsabilidade e iniciativa', 40, ['b_empenho', 'b_combinados', 'b_organizacao']],
    ['Cooperação e respeito', 30, ['b_equipe', 'b_respeito', 'b_esportivo']],
    ['Participação e empenho', 20, ['b_engajamento']],
    ['Autoavaliação declarada', 10, ['b_auto_percepcao']],
  ],
  jogos_comissao_v1: [
    ['Responsabilidade e iniciativa', 40, ['a_eu_iniciativa', 'a_eu_responsabilidade']],
    ['Cooperação e respeito', 30, ['a_eu_cooperacao']],
    ['Participação e empenho', 20, ['a_eu_empenho']],
    ['Autoavaliação declarada', 10, ['a_auto_percepcao']],
  ],
};
const arredondar = n => Math.round((n + Number.EPSILON) * 100) / 100;

export function configurarNota(versao, valorMaximo = 10) {
  if (typeof valorMaximo !== 'number' || !Number.isFinite(valorMaximo) || valorMaximo <= 0 || valorMaximo > 1000 || Math.abs(valorMaximo * 100 - Math.round(valorMaximo * 100)) > 1e-8) {
    throw falhaFormulario(422, 'Valor máximo deve ser maior que zero, até 1000, com até duas casas decimais.');
  }
  const blocos = MAPAS[versao?.modeloOrigem];
  const perguntas = (versao?.secoes || []).flatMap(s => s.perguntas || []);
  if (!blocos || blocos.some(([, , ids], i) => ids.some(id => perguntas.filter(p => p.id === id && p.tipo === (i === 3 ? 'autoavaliacao' : 'escala')).length !== 1))) {
    throw falhaFormulario(422, 'Este formulário não é compatível com os critérios de nota dos Jogos Escolares.');
  }
  return { formula: 'jogos_v1', modeloOrigem: versao.modeloOrigem, valorMaximo };
}

export function calcularNota(versao, respostas, config) {
  if (!config) return null;
  const pendente = { estado: 'revisao', nota: null, valorMaximo: config.valorMaximo, formula: config.formula, revisao: config.revisao };
  if (!respostas) return { ...pendente, estado: 'nao_enviado' };
  try { configurarNota(versao, config.valorMaximo); } catch { return pendente; }
  if (config.formula !== 'jogos_v1' || config.modeloOrigem !== versao.modeloOrigem) return pendente;
  const perguntas = (versao.secoes || []).flatMap(s => s.perguntas || []);
  const criterios = [];
  let soma = 0, pesos = 0;
  for (const [i, [nome, peso, ids]] of MAPAS[versao.modeloOrigem].entries()) {
    const valores = [];
    for (const id of ids) {
      const valor = respostas[id];
      if (i === 3 && valor === undefined) continue;
      const p = perguntas.find(p => p.id === id);
      if (i !== 3 && p.permiteNaoSeAplica && valor?.naoSeAplica === true && Object.keys(valor).length === 1) continue;
      if (typeof valor !== 'number' || !Number.isFinite(valor) || (i === 3 ? valor < 0 || valor > 10 || Math.abs(valor * 100 - Math.round(valor * 100)) > 1e-8 : !Number.isInteger(valor) || valor < 1 || valor > 5)) return pendente;
      valores.push(i === 3 ? valor : valor * 2);
    }
    if (!valores.length && i !== 3) return pendente;
    const media = valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
    criterios.push({ nome, peso, media, consideradas: valores.length, total: ids.length });
    if (media !== null) { soma += media * peso; pesos += peso; }
  }
  return { ...pendente, estado: 'calculada', nota: arredondar(soma / pesos / 10 * config.valorMaximo), criterios, pesoConsiderado: pesos };
}

/** Aproveitamento não arredondado, compartilhado com o lançamento no Diário. */
export function calcularAproveitamento(versao, respostas, config) {
  const resultado = calcularNota(versao, respostas, config);
  if (resultado?.estado !== 'calculada') return null;
  const soma = resultado.criterios.reduce((n, c) => n + (c.media === null ? 0 : c.media * c.peso), 0);
  return soma / resultado.pesoConsiderado / 10;
}
