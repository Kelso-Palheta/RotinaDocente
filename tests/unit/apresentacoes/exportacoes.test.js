import {describe,it,expect} from 'vitest';
import JSZip from '../../../frontend/node_modules/jszip';
import {gerarPptx,gerarDocx,exportarJSON,importarJSON} from '@/components/apresentacoes/exportadores';
import {criarApresentacao} from '@/dominio/apresentacoes/modelo';
describe('Arquivos portáteis e editáveis',()=>{
 const deck=()=>{const p=criarApresentacao('Ciência em ação');p.slides[0].notas='NOTAS_PRIVADAS';return p;};
 it('JSON preserva edição, mas exclui campos estranhos',()=>{const raw=exportarJSON({...deck(),apiKey:'CHAVE'});expect(raw).not.toContain('CHAVE');expect(importarJSON(raw).titulo).toBe('Ciência em ação');expect(()=>importarJSON('{"schemaVersion":99}')).toThrow();});
 it('PPTX contém dois slides com texto editável e não inclui notas',async()=>{const bytes=await gerarPptx(deck()),zip=await JSZip.loadAsync(bytes);expect(Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n))).toHaveLength(2);const texto=await zip.file('ppt/slides/slide1.xml').async('text');expect(texto).toContain('Ciência em ação');expect(texto).toContain('<a:t>');expect(Object.keys(zip.files).some(n=>n.startsWith('ppt/notesSlides/notesSlide'))).toBe(false);expect(texto).not.toContain('NOTAS_PRIVADAS');});
 it('Word preserva roteiro público sem notas ou gabarito oculto',async()=>{const bytes=await gerarDocx(deck()),zip=await JSZip.loadAsync(bytes),xml=await zip.file('word/document.xml').async('text');expect(xml).toContain('Ciência em ação');expect(xml).toContain('Compare e explique.');expect(xml).not.toContain('NOTAS_PRIVADAS');});
});
