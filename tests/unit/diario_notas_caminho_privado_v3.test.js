import { expect, it } from 'vitest';
import { caminhoNotasPrivadas, combinarNotasPublicadas } from '@/dominio/diario/notasPublicadas';
it('caminho contém proprietário explícito e distingue pares ambíguos com underscore', () => {
 expect(caminhoNotasPrivadas('p','a_b','c')).toMatch(/^professores\/p\/notasAluno\/v2_[A-Za-z0-9_-]+$/);
 expect(caminhoNotasPrivadas('p','a_b','c')).not.toBe(caminhoNotasPrivadas('p','a','b_c'));
 expect(caminhoNotasPrivadas('p_a','t','a')).not.toBe(caminhoNotasPrivadas('p','a_t','a'));
});
it.each(['','../alheio','a/b','a\\b','a\u0000b'])('rejeita identificador inválido %s', id => {
 expect(() => caminhoNotasPrivadas('p',id,'a')).toThrow();
});
it('compõe histórico legado e recorte privado: zero prevalece; colegas são removidos', () => {
 const legado={nome:'Ana',bimestres:{1:{notas:{a:{x:4},b:{x:9}}},2:{notas:{a:{x:7}}}},recuperacao:{rec1:4,rec2:7}};
 const privado={bimestres:{1:{notas:{a:{x:0}}}},recuperacao:{rec1:0}};
 const antes=JSON.stringify(legado);
 expect(combinarNotasPublicadas(legado,privado,'a')).toMatchObject({nome:'Ana',bimestres:{1:{notas:{a:{x:0}}},2:{notas:{a:{x:7}}}},recuperacao:{rec1:0,rec2:7}});
 expect(JSON.stringify(combinarNotasPublicadas(legado,privado,'a'))).not.toContain('"b"');
 expect(JSON.stringify(legado)).toBe(antes);
});
it('publicação anual completa não ressuscita bimestres/recuperação excluídos', () => {
 expect(combinarNotasPublicadas({bimestres:{1:{notas:{a:{x:7}}}},recuperacao:{rec1:7}},{publicacaoCompleta:true,bimestres:{},recuperacao:{}},'a')).toMatchObject({bimestres:{},recuperacao:{}});
});
