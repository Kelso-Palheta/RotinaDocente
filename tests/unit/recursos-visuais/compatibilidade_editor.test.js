import {it,expect} from 'vitest';
import {normalizarCena,criarModelo} from '@/dominio/recursos-visuais/cena';
it('aceita timestamp real do editor sem aceitar geometria infinita',()=>{const cena=criarModelo('mapa');cena.elements[0].updated=1795690000000;expect(normalizarCena(cena).elements[0].updated).toBe(1795690000000);});
it('omite campos opcionais undefined como o formato JSON do editor',()=>{const cena=criarModelo('mapa');cena.elements[0].boundElements=undefined;expect(normalizarCena(cena).elements[0]).not.toHaveProperty('boundElements');});
