/** Classificação pura dos cards da Central de Avaliações nas abas do Portal. */

export function classificarFormulariosPortal(formularios = []) {
  const lista = Array.isArray(formularios) ? formularios : [];
  const pendentes = [];
  const realizadas = [];
  const encerradas = [];

  for (const item of lista) {
    if (!item || item.origem !== 'central_formularios') continue;
    if (item.situacao === 'enviada') {
      realizadas.push(item);
    } else if (item.situacao === 'encerrada' || item.situacao === 'revogada' || item.estadoEfetivo !== 'aberta') {
      encerradas.push(item);
    } else {
      pendentes.push(item);
    }
  }

  return { pendentes, realizadas, encerradas };
}
