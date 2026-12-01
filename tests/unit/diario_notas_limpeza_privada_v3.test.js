import { it, expect } from 'vitest';
import { combinarNotasPublicadas } from '@/dominio/diario/notasPublicadas';
it('sincronização completa de bimestres não ressuscita período removido, mas preserva recuperação legada', () => {
 const r=combinarNotasPublicadas({bimestres:{1:{notas:{a:{x:8}}}},recuperacao:{rec2:7}},{bimestresCompletos:true,bimestres:{2:{notas:{a:{x:0}}}}},'a');
 expect(Object.keys(r.bimestres)).toEqual(['2']);expect(r.recuperacao).toEqual({rec2:7});
});
it('recuperação explicitamente limpa prevalece sobre valor legado', () => {
 const r=combinarNotasPublicadas({recuperacao:{rec1:8,rec2:7}},{recuperacao:{rec1:null}},'a');
 expect(r.recuperacao).toEqual({rec1:null,rec2:7});
});
