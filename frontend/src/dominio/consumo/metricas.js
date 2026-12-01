export const LIMITES_COTA = Object.freeze({
  leituras: 50000,
  gravacoes: 20000,
  exclusoes: 20000
});
export const MODULOS_CONSUMO = Object.freeze(['jogos', 'revisao', 'diario', 'acessos', 'atividades', 'planejamento', 'redacao', 'adaptacoes', 'apresentacoes', 'recursos-visuais', 'portal', 'horario', 'calendario', 'ia', 'sistema']);
export function moduloSeguro(modulo) {
  return MODULOS_CONSUMO.includes(modulo) ? modulo : 'sistema';
}
export function moduloDoCaminho(path = '') {
  const p = String(path);
  if (/\/(alunos_adaptados|atividades_adaptadas|questoes_adaptadas|provas_adaptadas)(\/|$)/.test(p)) return 'adaptacoes';
  if (/^horario_escolar(\/|$)/.test(p)) return 'horario';
  if (/\/(aulas_agendadas|calendario|excecoes_calendario)(\/|$)/.test(p)) return 'calendario';
  if (/^(aulaGamificada|revisaoAutonoma)/.test(p)) return 'jogos';
  if (/^revisao/.test(p)) return 'revisao';
  if (/^alunoLogin\//.test(p) || p.includes('/acessosAluno/')) return 'acessos';
  if (/^(atividades|entregas)\//.test(p)) return 'atividades';
  if (p.includes('/correcoes/')) return 'redacao';
  if (p.includes('/planos/')) return 'planejamento';
  if (p.includes('/recursosVisuais/')) return 'recursos-visuais';
  if (/^(professores|users|notasAluno|horarios)\//.test(p)) return 'diario';
  return 'sistema';
}
export function janelaCota(agora = new Date()) {
  const parts = date => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date).filter(p => p.type !== 'literal').map(p => [p.type, Number(p.value)]));
  const d = parts(agora),
    alvo = Date.UTC(d.year, d.month - 1, d.day);
  let t = alvo;
  for (let i = 0; i < 3; i++) {
    const p = parts(new Date(t));
    t += alvo - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }
  return {
    dia: `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`,
    inicio: new Date(t).toISOString(),
    fim: agora.toISOString(),
    fuso: 'America/Los_Angeles'
  };
}
export function alertaCota(valor, limite) {
  if (!Number.isFinite(valor)) return 'indisponivel';
  const p = valor / limite;
  return p >= 1 ? 'limite' : p >= .95 ? 'critico' : p >= .85 ? 'alto' : p >= .7 ? 'atencao' : 'normal';
}
export function somarPontosMetricas(series = []) {
  let total = 0;
  for (const s of series) for (const p of s.points || []) {
    const n = Number(p.value?.int64Value);
    if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(total + n)) throw Error('Métrica inválida.');
    total += n;
  }
  return total;
}
