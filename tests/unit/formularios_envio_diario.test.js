import { it, expect } from 'vitest';
import {
  converterNotaDiario,
  resolverDestinoDiario,
} from '@/dominio/formularios/envioDiario';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';
import { configurarNota } from '@/dominio/formularios/nota';
const v = criarModeloJogosEstudantes(),
  c = configurarNota(v, 4);
const r = {
  b_empenho: 3,
  b_combinados: 2,
  b_organizacao: 4,
  b_equipe: 5,
  b_respeito: 3,
  b_esportivo: 5,
  b_engajamento: 3,
  b_auto_percepcao: 10,
};
it('converte aproveitamento bruto72% sem dupla conversão', () => {
  expect(converterNotaDiario(v, r, c, 2)).toMatchObject({
    nota: 1.44,
    aproveitamento: 0.72,
  });
  expect(converterNotaDiario(v, r, c, 10).nota).toBe(7.2);
});
it('escala fracionária não é silenciosamente alterada e nota não ultrapassa máximo', () => {
  const todos = {
    ...r,
    b_empenho: 5,
    b_combinados: 5,
    b_organizacao: 5,
    b_equipe: 5,
    b_respeito: 5,
    b_esportivo: 5,
    b_engajamento: 5,
  };
  expect(converterNotaDiario(v, todos, c, 10.005)).toMatchObject({
    nota: null,
    estado: 'bloqueada',
  });
});
it('destinos são específicos e coluna integrada não pode ser reusada', () => {
  const b = {
    config: {
      simuladoMaxLanca: 10,
      simuladoMaxFinal: 4,
      atividadesMaxFinal: 6,
    },
    atividades: [{ id: 'a', nome: 'A', max: 2 }],
  };
  expect(resolverDestinoDiario(b, { tipo: 'simulado' }, 'id').max).toBe(10);
  expect(
    resolverDestinoDiario(b, { tipo: 'existente', atividadeId: 'a' }, 'id').max,
  ).toBe(2);
  expect(() =>
    resolverDestinoDiario(b, { tipo: 'existente', atividadeId: 'ag_x' }, 'id'),
  ).toThrow();
  expect(() =>
    resolverDestinoDiario(b, { tipo: 'nova', nome: 'x', max: 101 }, 'id'),
  ).toThrow();
});
it('duplo arredondamento diverge: origem0,01 arredonda0,0072 para0,01 mas destino2 recebe1,44', () => {
  const config = configurarNota(v, 0.01);
  expect(converterNotaDiario(v, r, config, 2)).toMatchObject({
    notaOrigem: 0.01,
    nota: 1.44,
    aproveitamento: 0.72,
  });
  expect(converterNotaDiario(v, r, config, 10.005)).toMatchObject({
    nota: 7.2,
    estado: 'calculada',
  });
});
