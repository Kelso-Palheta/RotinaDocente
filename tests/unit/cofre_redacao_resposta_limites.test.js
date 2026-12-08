import {it,expect} from 'vitest';
import {redigirDadosIA} from '../../frontend/src/infraestrutura/ai/redigirSegredoResposta';
it('chave numérica não quebra JSON e redige coincidência numérica',()=>{expect(redigirDadosIA({n:123456,texto:'123456'},'123456')).toEqual({n:'[redigido]',texto:'[redigido]'});});
it('preserva semântica JSON, arrays e propriedades especiais sem modificar entrada',()=>{
 const dados=JSON.parse('{"__proto__":{"texto":"chave-sintetica"},"lista":[1,"chave-sintetica"]}');
 const r=redigirDadosIA(dados,'chave-sintetica');expect(Object.hasOwn(r,'__proto__')).toBe(true);expect(r.__proto__.texto).toBe('[redigido]');expect(r.lista).toEqual([1,'[redigido]']);expect(dados.lista[1]).toBe('chave-sintetica');
});
