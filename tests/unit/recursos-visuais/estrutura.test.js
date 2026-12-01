import {it,expect} from 'vitest';
import {normalizarCena} from '@/dominio/recursos-visuais/cena';
const base={id:'x',x:0,y:0,width:30,height:30};
it.each([{type:'text',text:{}},{type:'text',text:'ok',fontSize:-1},{type:'line',points:'oops'},{type:'freedraw',points:[[1,'x']]},{type:'rectangle',groupIds:'grupo'},{type:'rectangle',boundElements:[{id:{},type:'arrow'}]}])('recusa campos estruturais inválidos %j',dados=>expect(()=>normalizarCena({elements:[{...base,...dados}]})).toThrow());
