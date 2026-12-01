import {normalizarApresentacao,TEMAS} from '@/dominio/apresentacoes/modelo';
export const exportarJSON=p=>JSON.stringify(normalizarApresentacao(p),null,2);
export function importarJSON(texto){if(typeof texto!=='string'||new TextEncoder().encode(texto).length>15_000_000)throw Error('JSON deve ter até 15 MB.');const p=JSON.parse(texto);if(p.format!=='rotina-apresentacao'||p.schemaVersion!==1)throw Error('Selecione um projeto RotinaDocente compatível.');return normalizarApresentacao(p);}
const publico=s=>[s.subtitulo,...s.pontos,...(s.quiz?[s.quiz.pergunta,...s.quiz.alternativas.map((a,i)=>`${'ABCD'[i]}) ${a}`)]:[]),...(s.grafico?[...s.grafico.rotulos.map((r,i)=>`${r}: ${s.grafico.valores[i]} ${s.grafico.unidade}`),s.grafico.fonte]:[]),...(s.solido?[`Sólido: ${s.solido.forma}. Manipulação 3D disponível no player web.`]:[])].filter(Boolean);
export async function gerarPptx(projeto){
 const p=normalizarApresentacao(projeto),{default:PptxGenJS}=await import('pptxgenjs'),pptx=new PptxGenJS(),t=TEMAS[p.temaVisual];pptx.layout='LAYOUT_WIDE';pptx.author='RotinaDocente';pptx.subject='Apresentação pedagógica';pptx.title=p.titulo;pptx.lang='pt-BR';
 for(const [i,s] of p.slides.entries()){
  const slide=pptx.addSlide(),capa=s.layout==='capa',fg=(capa?'#FFFFFF':t.texto).slice(1),bg=(capa?t.acento:t.fundo).slice(1);slide.background={color:bg};
  slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:13.333,h:.12,line:{color:t.destaque.slice(1)},fill:{color:t.destaque.slice(1)}});
  slide.addText(s.titulo,{x:.55,y:.55,w:12.2,h:1.15,fontFace:'Arial',fontSize:30,bold:true,color:fg,breakLine:false,fit:'shrink',margin:0});
  const linhas=publico(s),temImagem=!!s.midia.imagem;slide.addText(linhas.map(text=>({text,options:{breakLine:true,paraSpaceAfterPt:12}})),{x:.6,y:1.9,w:temImagem?6.1:12.1,h:4.7,fontFace:'Arial',fontSize:22,color:fg,fit:'shrink',margin:0,vertAnchor:'top'});
  if(temImagem)slide.addImage({data:s.midia.imagem,...pptx.imageSizingContain(s.midia.imagem,7.15,2.0,5.5,4.5),altText:s.midia.alt});
  slide.addText(`${i+1} / ${p.slides.length}`,{x:11.5,y:7,w:1.2,h:.2,fontSize:10,color:fg,margin:0});
 }
 // Remover inclusive partes vazias de notas que o exportador cria por padrão.
 const {default:JSZip}=await import('jszip'),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array'}));
 for(const nome of Object.keys(zip.files)){
  if(/^ppt\/notes(Slides|Masters)\//.test(nome)){zip.remove(nome);continue;}
  if(nome.endsWith('.rels')){const xml=await zip.file(nome)?.async('string');if(xml)zip.file(nome,xml.replace(/<Relationship\b[^>]*Type="[^"]*\/notes(?:Slide|Master)"[^>]*\/>/g,''));}
 }
 const content=await zip.file('[Content_Types].xml').async('string');zip.file('[Content_Types].xml',content.replace(/<Override\b[^>]*PartName="\/ppt\/notes[^"]*"[^>]*\/>/g,''));
 const presentation=await zip.file('ppt/presentation.xml').async('string');zip.file('ppt/presentation.xml',presentation.replace(/<p:notesMasterIdLst>.*?<\/p:notesMasterIdLst>/g,''));
 return zip.generateAsync({type:'uint8array'});
}
export async function gerarDocx(projeto){
 const p=normalizarApresentacao(projeto),D=await import('docx'),children=[new D.Paragraph({text:p.titulo,heading:D.HeadingLevel.TITLE})];
 for(const s of p.slides){children.push(new D.Paragraph({text:s.titulo,heading:D.HeadingLevel.HEADING_1}));for(const text of publico(s))children.push(new D.Paragraph({text}));if(s.midia.imagem){let data=s.midia.imagem,w=540,h=330;if(typeof Image!=='undefined'){const im=new Image();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error('Imagem inválida para Word.'));im.src=data;});const escala=Math.min(540/im.width,360/im.height);w=Math.round(im.width*escala);h=Math.round(im.height*escala);if(data.startsWith('data:image/webp')){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);data=c.toDataURL('image/png');}}if(data.startsWith('data:image/webp'))throw Error('Converta a imagem WebP para PNG antes de exportar Word.');const bytes=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0));children.push(new D.Paragraph({children:[new D.ImageRun({type:data.startsWith('data:image/jpeg')?'jpg':'png',data:bytes,transformation:{width:w,height:h},altText:{title:s.midia.alt||s.titulo,description:s.midia.alt||'',name:'Imagem pedagógica'}})]}));}}
 const doc=new D.Document({creator:'RotinaDocente',title:p.titulo,sections:[{children}]});return new Uint8Array(await (await D.Packer.toBlob(doc)).arrayBuffer());
}
export function baixarArquivo(conteudo,nome,tipo){const blob=conteudo instanceof Blob?conteudo:new Blob([conteudo],{type:tipo});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function canvasSlide(s,tema){
 const c=document.createElement('canvas');c.width=1600;c.height=900;const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas indisponível neste navegador.');
 const t=TEMAS[tema],capa=s.layout==='capa';ctx.fillStyle=capa?t.acento:t.fundo;ctx.fillRect(0,0,1600,900);ctx.fillStyle=t.destaque;ctx.fillRect(0,0,1600,14);const fg=capa?'#fff':t.texto;
 const wrap=(txt,x,y,max,font,cor=fg,line=font*1.3)=>{ctx.fillStyle=cor;ctx.font=`${font}px Arial`;let atual='';for(const w of txt.split(/\s+/)){const next=(atual+' '+w).trim();if(ctx.measureText(next).width>max&&atual){ctx.fillText(atual,x,y);y+=line;atual=w;}else atual=next;}if(atual){ctx.fillText(atual,x,y);y+=line;}return y;};
 let y=wrap(s.titulo,65,100,1470,48);y+=30;const textos=publico(s),w=s.midia.imagem?730:1450;
 // Escolher tamanho pela composição completa, evitando cortar conteúdo na exportação.
 let font=30;const altura=()=>{ctx.font=`${font}px Arial`;return textos.reduce((sum,txt)=>sum+(Math.ceil(ctx.measureText(txt).width/w)+1)*font*1.35+12,0);};while(font>12&&altura()>790-y)font-=2;
 for(const text of textos)y=wrap(text,65,y,w,font)+12;
 if(s.midia.imagem){const im=new Image();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error('Não foi possível exportar a imagem anexada.'));im.src=s.midia.imagem;});const escala=Math.min(690/im.width,650/im.height);ctx.drawImage(im,850+(690-im.width*escala)/2,190,im.width*escala,im.height*escala);}
 return c;
}
export async function gerarPNG(projeto,indice){const p=normalizarApresentacao(projeto),c=await canvasSlide(p.slides[indice],p.temaVisual);return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Falha ao exportar PNG.')),'image/png'));}
export async function gerarPDF(projeto){const p=normalizarApresentacao(projeto),{jsPDF}=await import('jspdf'),pdf=new jsPDF({orientation:'landscape',unit:'px',format:[1600,900],compress:true});for(const [i,s] of p.slides.entries()){if(i)pdf.addPage([1600,900],'landscape');pdf.addImage((await canvasSlide(s,p.temaVisual)).toDataURL('image/png'),'PNG',0,0,1600,900,undefined,'FAST');}return pdf.output('blob');}
