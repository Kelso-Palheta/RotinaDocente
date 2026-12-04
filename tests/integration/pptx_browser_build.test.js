import {it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import config from '../../frontend/next.config.mjs';
const require = createRequire(new URL('../../frontend/package.json',import.meta.url));
const webpack = require('next/dist/compiled/webpack/webpack').webpack;
it('compila PPTX para navegador sem Node e produz texto editável',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'pptx-browser-'));
 try {
  const entry=path.join(dir,'entry.js');
  await writeFile(entry,"import PptxGenJS from 'pptxgenjs'; globalThis.ExportadorPptx = PptxGenJS;");
  const base={mode:'development',target:'web',entry,output:{path:dir,filename:'bundle.js',publicPath:''},resolve:{modules:[path.resolve('node_modules')]}};
  const compilacao=config.webpack ? config.webpack(base,{isServer:false}) : base;
  const stats=await new Promise((resolve,reject)=>webpack(compilacao,(e,s)=>e?reject(e):resolve(s)));
  expect(stats.toJson({all:false,errors:true}).errors).toEqual([]);
  const codigo=await readFile(path.join(dir,'bundle.js'),'utf8');
  const contexto=vm.createContext({console,setTimeout,clearTimeout,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob});
  vm.runInContext('globalThis.self = globalThis;',contexto);
  vm.runInContext(codigo,contexto);
  const pptx=new contexto.ExportadorPptx();pptx.addSlide().addText('Conteúdo editável',{x:1,y:1,w:5,h:1});
  const bytes=await pptx.write({outputType:'uint8array'});
  const JSZip=require('jszip');const zip=await JSZip.loadAsync(bytes);
  expect(await zip.file('ppt/slides/slide1.xml').async('string')).toContain('Conteúdo editável');
  const servidor={resolve:{alias:{existente:'preservado'}}};
  expect(config.webpack(servidor,{isServer:true})).toBe(servidor);
  expect(servidor.resolve.alias).toEqual({existente:'preservado'});
 } finally {await rm(dir,{recursive:true,force:true});}
},30000);
