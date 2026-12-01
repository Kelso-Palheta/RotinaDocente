import {it,expect} from 'vitest';
import {criarModelo,normalizarCena} from '@/dominio/recursos-visuais/cena';
it.each(['mapa','sequencia','fluxograma'])('modelo %s contém cartões e conexões editáveis',tipo=>{const cena=criarModelo(tipo);expect(cena.elements.some(e=>e.type==='rectangle'||e.type==='diamond')).toBe(true);expect(cena.elements.some(e=>e.type==='arrow')).toBe(true);expect(normalizarCena(cena).elements).toEqual(cena.elements);});
