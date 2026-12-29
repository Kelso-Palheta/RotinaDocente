/** Extrai texto de WordprocessingML; nunca interpreta o resultado como HTML. */
function decodificarEntidades(texto) {
  const nomes={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
  return texto.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(original,codigo)=>{
    if(codigo[0]!=='#')return nomes[codigo.toLowerCase()]??original;
    const hexadecimal=codigo[1]?.toLowerCase()==='x';
    const n=Number.parseInt(codigo.slice(hexadecimal?2:1),hexadecimal?16:10);
    const valido=[9,10,13].includes(n)||(n>=32&&n<=0xD7FF)||(n>=0xE000&&n<=0xFFFD)||(n>=0x10000&&n<=0x10FFFF);
    return valido?String.fromCodePoint(n):original;
  });
}

export function extrairTextoOpenXML(xml) {
  const paragrafos=[];let partes=[];
  const concluir=()=>{const texto=partes.join('').trim();if(texto)paragrafos.push(texto);partes=[];};
  // Preserva separadores na ordem dos runs; textos de runs vizinhos podem
  // pertencer à mesma palavra. Decodificar somente depois de capturar o texto.
  const tokens=/<w:t\b[^>]*>([^<]*)<\/w:t\s*>|<w:(br|cr|tab)\b[^>]*\/>|<\/w:p\s*>/gi;
  for(const match of String(xml||'').matchAll(tokens)){
    if(match[1]!==undefined)partes.push(decodificarEntidades(match[1]));
    else if(match[2])partes.push(match[2].toLowerCase()==='tab'?'\t':'\n');
    else concluir();
  }
  concluir();return paragrafos.join('\n\n');
}
