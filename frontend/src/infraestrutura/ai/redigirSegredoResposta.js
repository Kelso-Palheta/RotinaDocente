/** Redige strings e nomes de propriedades preservando uma resposta JSON válida. */
export function redigirDadosIA(dados, segredo) {
  if (typeof segredo !== 'string' || !segredo) return dados;
  const serializado = JSON.stringify(dados);
  if (serializado === undefined) return dados;
  const texto = valor => valor.split(segredo).join('[redigido]');
  function visitar(valor) {
    if (typeof valor === 'string') return texto(valor);
    if (typeof valor === 'number' && String(valor).includes(segredo)) return '[redigido]';
    if (Array.isArray(valor)) return valor.map(visitar);
    if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([chave, conteudo]) => [texto(chave), visitar(conteudo)]));
    return valor;
  }
  return visitar(JSON.parse(serializado));
}
