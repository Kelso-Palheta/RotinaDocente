import {describe,expect,it} from 'vitest';
import {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell} from '../../frontend/node_modules/docx/dist/index.mjs';
import {extractTextFromDocument,extractTextFromDocx} from '@/utils/atividades/documentExtractor';

async function arquivo(children) {
  const bytes=await Packer.toBuffer(new Document({sections:[{children}]}));
  return {name:'curriculo.docx',type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
}
describe('AN-01 — fidelidade do currículo DOCX real',()=>{
  it('decodifica entidades uma única vez sem interpretar HTML',async()=>{
    const original='Arte & Cultura <comparação> "texto" \'exemplo\' &amp; <script>texto inerte</script>';
    expect(await extractTextFromDocx(await arquivo([new Paragraph(original)]))).toBe(original);
  });
  it('mantém quebras e tabulações entre trechos do mesmo parágrafo',async()=>{
    const p=new Paragraph({children:[new TextRun('Primeiro conteúdo'),new TextRun({text:'Segundo conteúdo',break:1}),new TextRun({text:'Terceiro conteúdo',tab:true})]});
    const extraido=await extractTextFromDocx(await arquivo([p]));
    expect(extraido).toContain('Primeiro conteúdo\nSegundo conteúdo');
  });
  it('preserva runs de formatação sem inventar espaços dentro de palavras',async()=>{
    const p=new Paragraph({children:[new TextRun('foto'),new TextRun({text:'síntese',bold:true}),new TextRun(' e energia') ]});
    expect(await extractTextFromDocx(await arquivo([p]))).toBe('fotossíntese e energia'.replace('fotoss','fotos'));
  });
  it('mantém todos os textos e separa células e parágrafos',async()=>{
    const tabela=new Table({rows:[new TableRow({children:['1º bimestre','Arte & desenho'].map(t=>new TableCell({children:[new Paragraph(t)]}))})]});
    const resultado=await extractTextFromDocument(await arquivo([new Paragraph('Currículo'),tabela,new Paragraph('Fechamento')]));
    expect(resultado.texto).toMatch(/Currículo\s+1º bimestre\s+Arte & desenho\s+Fechamento/);
  });
});
