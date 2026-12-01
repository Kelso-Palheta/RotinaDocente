import {it,expect} from 'vitest';
import {dividirMaterial} from '@/dominio/apresentacoes/formulario';
it('preserva todo o texto em partes limitadas, sem cortar parágrafos quando possível',()=>{const texto=('Parágrafo completo sobre arte urbana.\n\n').repeat(2000);const partes=dividirMaterial(texto);expect(partes.length).toBeGreaterThan(1);expect(partes.join('')).toBe(texto);expect(partes.every(p=>p.length>0&&p.length<=24000)).toBe(true);});
it('não separa um par Unicode nem entra em loop sem espaços',()=>{const texto='🎨'.repeat(30000);const partes=dividirMaterial(texto);expect(partes.join('')).toBe(texto);expect(partes.every(p=>p.length<=24000&&!/[\uD800-\uDBFF]$/.test(p))).toBe(true);});
it('limita apenas documentos locais gigantes e aceita entradas curtas',()=>{expect(dividirMaterial('Texto curto.')).toEqual(['Texto curto.']);expect(dividirMaterial('')).toEqual([]);expect(()=>dividirMaterial('x'.repeat(2000001))).toThrow(/2 milhões/);});
