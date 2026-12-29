import {expect,it} from 'vitest';
import {extrairTextoOpenXML} from '@/dominio/documentos/textoOpenXML';
it('preserva tabulações, quebras, entidades numéricas e literalidade sem dupla decodificação',()=>{
  const xml='<w:p><w:r><w:t>A&#38;B &amp;amp;</w:t><w:tab/><w:t>C</w:t><w:br/><w:t>&#x1F3A8; &lt;b&gt;</w:t></w:r></w:p>';
  expect(extrairTextoOpenXML(xml)).toBe('A&B &amp;\tC\n🎨 <b>');
});
it('não resolve entidades externas nem instruções XML e mantém limites de caracteres',()=>{
  const xml='<!DOCTYPE x [<!ENTITY externa SYSTEM "file:///segredo">]><w:p><w:t>&externa; &#0; &#xD800;</w:t></w:p>';
  expect(extrairTextoOpenXML(xml)).toBe('&externa; &#0; &#xD800;');
});
