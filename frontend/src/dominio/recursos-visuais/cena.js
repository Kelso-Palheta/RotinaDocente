/** Cena transportável. Não depende do editor, DOM, Firebase ou rede. */
export const LIMITE_CENA = 2_400_000;
const tipos = new Set(['rectangle','diamond','ellipse','arrow','line','freedraw','text','image','frame']);
export const erroVisual = (status, message) => Object.assign(new Error(message), {status, publica:true});
export function identificador(valor) {
  if (typeof valor !== 'string' || ['__proto__','constructor','prototype'].includes(valor) || !/^[a-zA-Z0-9_-]{1,128}$/.test(valor)) throw erroVisual(422,'Identificador inválido.');
  return valor;
}
function copiar(valor, profundidade=0) {
  if(profundidade>16) throw erroVisual(422,'Cena muito complexa.');
  if(valor===null||typeof valor==='boolean') return valor;
  if(typeof valor==='string') {if(valor.length>700_000)throw erroVisual(422,'Texto ou imagem muito grande.');return valor;}
  if(typeof valor==='number') {if(!Number.isFinite(valor)||Math.abs(valor)>Number.MAX_SAFE_INTEGER)throw erroVisual(422,'Número inválido na cena.');return valor;}
  if(Array.isArray(valor)) {if(valor.length>10000)throw erroVisual(422,'Lista muito grande.');return valor.map(v=>copiar(v,profundidade+1));}
  if(!valor||typeof valor!=='object')throw erroVisual(422,'Estrutura inválida.');
  const novo={};
  for(const [k,v] of Object.entries(valor)) {
    if(v===undefined)continue;
    if(['__proto__','constructor','prototype'].includes(k))throw erroVisual(422,'Propriedade inválida.');
    if(['link','customData','collaborators'].includes(k)||v===undefined)continue;
    novo[k]=copiar(v,profundidade+1);
  }
  return novo;
}
export function normalizarCena(entrada) {
  if(!entrada||!Array.isArray(entrada.elements)||entrada.elements.length>1000)throw erroVisual(422,'A cena deve ter até 1000 elementos.');
  const elementos=copiar(entrada.elements).filter(e=>!e.isDeleted), ids=new Set(), arquivos={};
  for(const e of elementos) {
    identificador(e.id);
    if(ids.has(e.id)||!tipos.has(e.type))throw erroVisual(422,'Elemento repetido ou não permitido.');
    ids.add(e.id);
    if(e.width<0||e.height<0)throw erroVisual(422,'Dimensões inválidas.');
    if(e.type==='text'&&(typeof e.text!=='string'||e.text.length>20000||(e.fontSize!==undefined&&(!Number.isFinite(e.fontSize)||e.fontSize<=0||e.fontSize>1000))))throw erroVisual(422,'Texto inválido.');
    if(['line','arrow','freedraw'].includes(e.type)&&(!Array.isArray(e.points)||!e.points.length||!e.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))))throw erroVisual(422,'Traçado inválido.');
    if(e.groupIds!==undefined&&(!Array.isArray(e.groupIds)||!e.groupIds.every(v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v))))throw erroVisual(422,'Grupos inválidos.');
    if(e.boundElements!=null&&(!Array.isArray(e.boundElements)||!e.boundElements.every(v=>v&&typeof v.id==='string'&&['arrow','text'].includes(v.type))))throw erroVisual(422,'Conexões inválidas.');
    for(const k of ['frameId','containerId'])if(e[k]!=null)identificador(e[k]);
    for(const k of ['startBinding','endBinding'])if(e[k]!=null){if(typeof e[k]!=='object'||Array.isArray(e[k]))throw erroVisual(422,'Vínculo de seta inválido.');identificador(e[k].elementId);}
    if(!['x','y','width','height'].every(k=>Number.isFinite(e[k])&&Math.abs(e[k])<=1e7))throw erroVisual(422,'Geometria inválida.');
    for(const k of ['text','originalText','name','strokeColor','backgroundColor','fillStyle','strokeStyle','textAlign','verticalAlign'])if(e[k]!=null&&typeof e[k]!=='string')throw erroVisual(422,'Texto ou estilo inválido.');
    for(const k of ['fontSize','fontFamily','lineHeight','angle','opacity','strokeWidth','roughness','seed','version','versionNonce','updated'])if(e[k]!=null&&typeof e[k]!=='number')throw erroVisual(422,'Propriedade numérica inválida.');
    if(e.opacity!=null&&(e.opacity<0||e.opacity>100))throw erroVisual(422,'Opacidade inválida.');
    if(e.pressures!=null&&(!Array.isArray(e.pressures)||!e.pressures.every(v=>typeof v==='number'&&v>=0&&v<=1)))throw erroVisual(422,'Pressão inválida.');
    if(e.type==='image') {
      const id=identificador(e.fileId),f=entrada.files&&Object.hasOwn(entrada.files,id)?entrada.files[id]:null;
      if(!f||!['image/png','image/jpeg','image/webp'].includes(f.mimeType)||typeof f.dataURL!=='string'||f.dataURL.length>700_000||!new RegExp(`^data:${f.mimeType};base64,[A-Za-z0-9+/]+={0,2}$`).test(f.dataURL))throw erroVisual(422,'Imagem inválida. Use PNG, JPG ou WebP de até 500 KB.');
      arquivos[id]={id,mimeType:f.mimeType,dataURL:f.dataURL,created:Number.isFinite(f.created)?f.created:0};
    }
  }
  if(Object.keys(arquivos).length>20)throw erroVisual(422,'Use até 20 imagens por quadro.');
  const appState={};
  for(const k of ['scrollX','scrollY'])if(Number.isFinite(entrada.appState?.[k]))appState[k]=entrada.appState[k];
  const zoom=entrada.appState?.zoom?.value;
  if(Number.isFinite(zoom)&&zoom>=0.1&&zoom<=30)appState.zoom={value:zoom};
  const fundo=entrada.appState?.viewBackgroundColor;
  if(typeof fundo==='string'&&/^#[a-fA-F0-9]{3,8}$/.test(fundo))appState.viewBackgroundColor=fundo;
  const cena={versao:1,elements:elementos,appState,files:arquivos};
  if(new TextEncoder().encode(JSON.stringify(cena)).length>LIMITE_CENA)throw erroVisual(413,'Quadro muito grande. Reduza imagens ou elementos (limite 2,4 MB).');
  return cena;
}
export function criarModelo(tipo='branco') {
  const modelos={branco:[],mapa:['Tema central','Ideia 1','Ideia 2','Ideia 3'],sequencia:['1. Investigar','2. Experimentar','3. Compartilhar'],fluxograma:['Pergunta inicial','Investigar evidências','Construir conclusão']};
  if(!Object.hasOwn(modelos,tipo))throw erroVisual(422,'Modelo inexistente.');
  const comum={strokeColor:'#25104a',backgroundColor:'transparent',fillStyle:'solid',strokeWidth:2,strokeStyle:'solid',roughness:1,opacity:100,angle:0,groupIds:[],frameId:null,roundness:null,seed:1,version:1,versionNonce:1,isDeleted:false,boundElements:null,updated:1};
  const pos=modelos[tipo].map((_,i)=>tipo==='mapa'?(i===0?[320,120]:[80+(i-1)*280,350]):[80+i*300,240]);
  const elements=[];
  for(let i=1;i<pos.length;i++) {
    const de=tipo==='mapa'?pos[0]:pos[i-1],ate=pos[i],x=de[0]+110,y=tipo==='mapa'?de[1]+80:de[1]+40;
    const dx=tipo==='mapa'?ate[0]+110-x:ate[0]-x,dy=tipo==='mapa'?ate[1]-y:0;
    elements.push({...comum,id:`seta_${i}`,type:'arrow',x,y,width:Math.abs(dx),height:Math.abs(dy),points:[[0,0],[dx,dy]],startArrowhead:null,endArrowhead:'arrow',startBinding:null,endBinding:null});
  }
  modelos[tipo].forEach((text,i)=>{
    const [x,y]=pos[i],cor=['#FFE600','#00CFDF','#FF2A92','#B6EF00'][i%4];
    elements.push({...comum,id:`cartao_${i}`,type:tipo==='fluxograma'&&i===0?'diamond':'rectangle',x,y,width:220,height:80,backgroundColor:cor,roundness:{type:3}});
    elements.push({...comum,id:`modelo_${i}`,type:'text',x:x+10,y:y+23,width:200,height:30,text,fontSize:20,fontFamily:5,textAlign:'center',verticalAlign:'top',strokeWidth:1,containerId:null,originalText:text,autoResize:true,lineHeight:1.25});
  });
  return {versao:1,elements,appState:{viewBackgroundColor:'#fffdf5',scrollX:0,scrollY:0},files:{}};
}
