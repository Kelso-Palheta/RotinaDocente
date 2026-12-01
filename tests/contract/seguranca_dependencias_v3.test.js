import {it,expect} from 'vitest';
import fs from 'node:fs';
const raiz=new URL('../../frontend/',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('package.json',raiz),'utf8'));
const lock=JSON.parse(fs.readFileSync(new URL('package-lock.json',raiz),'utf8'));
const peloMenos=(atual,minimo)=>{const a=atual.split('.').map(Number),b=minimo.split('.').map(Number);for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return true;};
it.each([['next','16.4.6'],['pdfjs-dist','6.2.108'],['dompurify','3.4.17'],['@tiptap/core','3.30.5'],['sharp','0.35.5'],['zod','4.6.6'],['@grpc/grpc-js','1.14.5'],['postcss','8.5.23']])('nenhuma cópia resolvida vulnerável conhecida de %s', (nome,minimo)=>{
 const entradas=Object.entries(lock.packages).filter(([c])=>c==='node_modules/'+nome||c.endsWith('/node_modules/'+nome));
 expect(entradas.length).toBeGreaterThan(0);
 for(const [c,d] of entradas)expect(peloMenos(d.version,minimo),`${c}@${d.version}`).toBe(true);
});
it('alinha Next/lint e não mantém happy-dom sem uso no runner',()=>{
 expect(manifest.devDependencies['eslint-config-next']).toBe(manifest.dependencies.next);
 expect(manifest.devDependencies['happy-dom']).toBeUndefined();
 expect(Object.keys(lock.packages).some(k=>k.endsWith('/happy-dom'))).toBe(false);
});
it('SheetJS corrigido mantém origem oficial e versão mínima segura',()=>{
 const p=lock.packages['node_modules/xlsx'];expect(peloMenos(p.version,'0.20.3')).toBe(true);
 expect(p.resolved).toBe('https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz');
 expect(p.integrity).toMatch(/^sha512-/);
});
