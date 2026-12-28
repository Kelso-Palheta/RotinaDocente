import fs from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const root='/Users/kelsopalheta/Developer/RotinaDocente/frontend';
fs.mkdirSync('/private/tmp/auditoria-anual-2026-12-28',{recursive:true});
const req=createRequire(root+'/package.json');
const {Document,Packer,Paragraph,TextRun}=req('docx');
const {createServer}=await import(pathToFileURL(req.resolve('vite')));
const vite=await createServer({root,configFile:false,resolve:{alias:{'@':root+'/src','xlsx':root+'/node_modules/xlsx'}},server:{middlewareMode:true,hmr:false},appType:'custom'});
try {
 const {extractTextFromDocument}=await vite.ssrLoadModule(root+'/src/utils/atividades/documentExtractor.js');
 const esperado='Arte & Cultura <comparação> — revisão de cores e formas.';
 const bytes=await Packer.toBuffer(new Document({sections:[{children:[new Paragraph(esperado)]}]}));
 fs.writeFileSync('/private/tmp/auditoria-anual-2026-12-28/entidades-auditoria.docx',bytes);
 const quebra=await Packer.toBuffer(new Document({sections:[{children:[new Paragraph({children:[new TextRun('Primeiro conteúdo'),new TextRun({text:'Segundo conteúdo',break:1})]})]}]}));
 for (const [nome,conteudo,mime] of [['teste.txt',esperado,'text/plain'],['teste.docx',bytes,'application/vnd.openxmlformats-officedocument.wordprocessingml.document']]) {
  const r=await extractTextFromDocument(new File([conteudo],nome,{type:mime}),{allowImages:false});
  const texto=typeof r==='string'?r:r.texto;
  console.log(JSON.stringify({nome,esperado,obtido:texto,igual:texto===esperado}));
 }
 const quebrado=await extractTextFromDocument(new File([quebra],'quebra.docx',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),{allowImages:false});
 console.log(JSON.stringify({nome:'quebra.docx',esperado:'Primeiro conteúdo\nSegundo conteúdo',obtido:quebrado.texto,perdeuSeparacao:quebrado.texto.includes('conteúdoSegundo')}));
} finally {await vite.close();}
