import {it,expect} from 'vitest';
import {identificador,normalizarCena} from '@/dominio/recursos-visuais/cena';
it.each(['__proto__','constructor','prototype'])('recusa identificador reservado %s',id=>expect(()=>identificador(id)).toThrow());
it('referência especial de imagem não pode contornar validação de arquivos',()=>{
 const cena=JSON.parse('{"elements":[{"id":"i1","type":"image","fileId":"__proto__","x":0,"y":0,"width":20,"height":20}],"files":{"__proto__":{"id":"__proto__","mimeType":"image/png","dataURL":"data:image/png;base64,iVBORw0KGgo=","created":1}}}');
 expect(()=>normalizarCena(cena)).toThrow();
});
