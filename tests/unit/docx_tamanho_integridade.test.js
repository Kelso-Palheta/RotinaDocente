import {it,expect} from 'vitest';
import fs from 'node:fs';
import {extractTextFromDocx} from '../../frontend/src/utils/atividades/documentExtractor';
const dados=()=>fs.readFileSync(new URL('../../docs/PRD/v42/CHANGELOG_v41_v42.docx',import.meta.url));
it('rejeita File cujo buffer inclui bytes além do tamanho declarado, mesmo com DOCX válido',async()=>{
 const b=dados(),ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
 await expect(extractTextFromDocx({size:10,arrayBuffer:async()=>ab})).rejects.toThrow(/Não foi possível processar o arquivo Word/);
});
it('preserva DOCX íntegro e Buffer direto com recorte correto',async()=>{
 const b=dados(),ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
 expect(await extractTextFromDocx({size:b.byteLength,arrayBuffer:async()=>ab})).toContain('CHANGELOG');
 expect(await extractTextFromDocx(b)).toContain('CHANGELOG');
});
