import {describe,it,expect} from 'vitest';
import {normalizarCena,criarModelo} from '@/dominio/recursos-visuais/cena';
const texto={id:'t1',type:'text',x:0,y:0,width:100,height:24,text:'Água',fontSize:20};
describe('Cenas privadas do Estúdio',()=>{
 it('preserva texto e geometria, elimina estado efêmero e links',()=>{
  const c=normalizarCena({elements:[{...texto,link:'https://example.com',customData:{segredo:1}}],appState:{scrollX:3,zoom:{value:1},collaborators:{outro:1}},files:{}});
  expect(c.elements[0]).toMatchObject(texto);expect(c.elements[0]).not.toHaveProperty('link');expect(c.elements[0]).not.toHaveProperty('customData');expect(c.appState).toEqual({scrollX:3,zoom:{value:1}});
 });
 it.each(['embeddable','iframe','script'])('recusa elemento ativo %s',type=>expect(()=>normalizarCena({elements:[{...texto,type}]})).toThrow());
 it('recusa imagem sem arquivo e SVG importado',()=>{
  expect(()=>normalizarCena({elements:[{...texto,type:'image',fileId:'a'}]})).toThrow();
  expect(()=>normalizarCena({elements:[{...texto,type:'image',fileId:'a'}],files:{a:{id:'a',mimeType:'image/svg+xml',dataURL:'data:image/svg+xml;base64,PHN2Zz4='}}})).toThrow();
 });
 it('limita elementos e números não finitos',()=>{
  expect(()=>normalizarCena({elements:Array.from({length:1001},(_,i)=>({...texto,id:`t${i}`}))})).toThrow();
  expect(()=>normalizarCena({elements:[{...texto,x:Infinity}]})).toThrow();
 });
 it('não permite IDs repetidos nem objeto malicioso',()=>{
  expect(()=>normalizarCena({elements:[texto,texto]})).toThrow();
  expect(()=>normalizarCena(JSON.parse('{"elements":[{"id":"x","type":"text","__proto__":{"x":1}}]}'))).toThrow();
 });
 it.each(['branco','mapa','sequencia','fluxograma'])('modelo %s gera cena independente válida',modelo=>{
  const a=criarModelo(modelo),b=criarModelo(modelo);expect(normalizarCena(a).elements).toEqual(a.elements);a.elements.push(texto);expect(b.elements).not.toContainEqual(texto);
 });
});
