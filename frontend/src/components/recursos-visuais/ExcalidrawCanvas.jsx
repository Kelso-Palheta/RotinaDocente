'use client';
import React,{useState} from 'react';
import {Excalidraw,MainMenu,restoreElements,exportToBlob,exportToSvg} from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import {normalizarCena} from '@/dominio/recursos-visuais/cena';
window.EXCALIDRAW_ASSET_PATH='/excalidraw/';
const botao='min-h-11 rounded-xl border-2 border-[#E2D9F7] bg-white px-4 py-2 font-bold';
function baixar(blob,nome){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export default function ExcalidrawCanvas({cena,onChange}){
 const [api,setApi]=useState(null),[erro,setErro]=useState(''),[somenteLeitura,setLeitura]=useState(false);
 const [initial]=useState(()=>({...cena,elements:restoreElements(cena.elements,null),appState:{...cena.appState},files:cena.files}));
 const exportar=async tipo=>{
  try{setErro('');if(!api)return;const scene=normalizarCena({elements:api.getSceneElements(),appState:api.getAppState(),files:api.getFiles()});
   if(tipo==='json'){baixar(new Blob([JSON.stringify({type:'excalidraw',version:2,source:'RotinaDocente',...scene})],{type:'application/json'}),'quadro.excalidraw');return;}
   const opts={elements:scene.elements,appState:{...scene.appState,exportBackground:true},files:scene.files};
   baixar(tipo==='png'?await exportToBlob(opts):new Blob([(await exportToSvg(opts)).outerHTML],{type:'image/svg+xml'}),`quadro.${tipo}`);
  }catch(e){setErro(e.message||'Não foi possível exportar.');}
 };
 return <section aria-label="Editor visual" className="space-y-3"><div className="flex flex-wrap gap-2">{[['png','Exportar PNG'],['svg','Exportar SVG'],['json','Baixar editável']].map(([id,nome])=><button type="button" className={botao} key={id} disabled={!api} onClick={()=>exportar(id)}>{nome}</button>)}<button type="button" className={botao} aria-pressed={somenteLeitura} onClick={()=>setLeitura(v=>!v)}>{somenteLeitura?'Voltar a editar':'Modo apresentação'}</button></div>{erro&&<p role="alert">{erro}</p>}<div className="overflow-hidden rounded-2xl border-2 border-[#E2D9F7] bg-white" style={{height:'min(72dvh, 900px)',minHeight:400}}><Excalidraw initialData={initial} excalidrawAPI={setApi} langCode="pt-BR" theme="light" viewModeEnabled={somenteLeitura} validateEmbeddable={()=>false} onLinkOpen={(_el,event)=>event.preventDefault()} onChange={(elements,appState,files)=>onChange({elements,appState,files})} UIOptions={{canvasActions:{loadScene:false,saveToActiveFile:false,export:false,saveAsImage:false}}}><MainMenu><MainMenu.DefaultItems.ClearCanvas/><MainMenu.DefaultItems.Help/></MainMenu></Excalidraw></div><p className="text-sm text-[#5B4B86]">Dica: selecione texto para editar; use setas para conectar ideias. Apresentação bloqueia edição. Salve o quadro antes de sair.</p></section>;
}
