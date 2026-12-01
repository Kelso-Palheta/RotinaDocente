/** Sugestões locais, sem chamadas de IA nem associação automática a códigos BNCC. */
export const SERIES_APRESENTACOES = [
  'Educação Infantil',
  ...Array.from({ length: 9 }, (_, i) => `${i + 1}º ano EF`),
  '1º ano EM', '2º ano EM', '3º ano EM', 'EJA', 'Ensino Técnico', 'Ensino Superior',
];

export const LIMITE_TRECHO_MATERIAL = 24000;
/** Conserva o original no navegador; cada parte cabe no orçamento já validado da API. */
export function dividirMaterial(texto) {
  if (typeof texto !== 'string') throw Error('Texto do material inválido.');
  if (texto.length > 2000000) throw Error('Documento excede o limite local de 2 milhões de caracteres. Use um volume menor.');
  const partes = [];
  let inicio = 0;
  while (inicio < texto.length) {
    let fim = Math.min(inicio + LIMITE_TRECHO_MATERIAL, texto.length);
    if (fim < texto.length) {
      const minimo = inicio + LIMITE_TRECHO_MATERIAL / 2;
      const paragrafo = texto.lastIndexOf('\n', fim - 1);
      const espaco = texto.lastIndexOf(' ', fim - 1);
      if (paragrafo >= minimo) fim = paragrafo + 1;
      else if (espaco >= minimo) fim = espaco + 1;
      if (/[\uD800-\uDBFF]/.test(texto[fim - 1])) fim--;
    }
    partes.push(texto.slice(inicio, fim));
    inicio = fim;
  }
  return partes;
}

export function sugerirAprendizagens({ tema = '', anoEscolar = '' } = {}) {
  const assunto = String(tema).trim().replace(/\s+/g, ' ').slice(0, 300);
  if (!assunto) return [];
  if (/^[1-5]º ano EF$|Infantil/.test(anoEscolar)) {
    return [
      `Identificar características de ${assunto} em exemplos do cotidiano.`,
      `Descrever o que observa sobre ${assunto}, usando palavras e imagens.`,
      `Comparar exemplos de ${assunto}, reconhecendo semelhanças e diferenças.`,
      `Produzir uma representação de ${assunto} e explicar suas escolhas.`,
    ];
  }
  return [
    `Identificar conceitos e características relacionados a ${assunto}.`,
    `Analisar exemplos de ${assunto}, considerando seu contexto.`,
    `Comparar diferentes perspectivas sobre ${assunto} com base em evidências.`,
    `Relacionar ${assunto} a situações da realidade dos estudantes.`,
    `Elaborar uma síntese sobre ${assunto} e justificar suas conclusões.`,
  ];
}

export function adicionarObjetivo(atual, sugestao) {
  const texto = String(atual || ''), item = String(sugestao || '').trim();
  if (!item || texto.split('\n').some(linha => linha.trim() === item)) return texto;
  const resultado = texto.trim() ? `${texto}\n${item}` : item;
  if (resultado.length > 1500) throw Error('Limite de 1.500 caracteres nos objetivos. Revise o texto antes de adicionar outra sugestão.');
  return resultado;
}
