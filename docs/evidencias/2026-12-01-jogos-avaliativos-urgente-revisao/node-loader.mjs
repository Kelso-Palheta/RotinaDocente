import {existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root='/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/';
export async function resolve(spec,ctx,next){
 if(spec.startsWith('@/')){let p=root+spec.slice(2);if(!existsSync(p)&&existsSync(p+'.js'))p+='.js';return{url:pathToFileURL(p).href,shortCircuit:true};}
 try{return await next(spec,ctx);}catch(e){if((spec.startsWith('.')||spec.startsWith('/'))&&ctx.parentURL){const u=new URL(spec,ctx.parentURL);if(existsSync(fileURLToPath(u)+'.js'))return{url:u.href+'.js',shortCircuit:true};}throw e;}
}
