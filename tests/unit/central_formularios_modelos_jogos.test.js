import { describe, it, expect } from 'vitest';
import {
  criarModeloJogosComissao,
  criarModeloJogosEstudantes,
  instanciarModelo,
} from '@/dominio/formularios/modelosJogosEscolares';
import { normalizarFormulario } from '@/dominio/formularios/modelo';

describe('CF-02 Modelos Jogos Escolares (1º EM) e cópia imutável', () => {
  it('factory da Comissão Organizadora possui 18 perguntas completas, escalas com NA, autoavaliação 0-10 opcional e zero nota oficial', () => {
    const modelo = normalizarFormulario(criarModeloJogosComissao());
    expect(modelo.modeloOrigem).toBe('jogos_comissao_v1');

    const perguntas = modelo.secoes.flatMap((s) => s.perguntas);
    expect(perguntas).toHaveLength(18);

    const ids = perguntas.map((p) => p.id);
    expect(ids).toContain('a_turma_participacao');
    expect(ids).toContain('a_com_equidade');
    expect(ids).toContain('a_auto_percepcao');
    expect(ids).toContain('a_auto_reflexao');

    const autoNum = perguntas.find((p) => p.id === 'a_auto_percepcao');
    expect(autoNum.tipo).toBe('autoavaliacao');
    expect(autoNum.obrigatoria).toBe(false);

    const autoTexto = perguntas.find((p) => p.id === 'a_auto_reflexao');
    expect(autoTexto.tipo).toBe('texto_longo');
    expect(autoTexto.obrigatoria).toBe(true);

    const escalas = perguntas.filter((p) => p.tipo === 'escala');
    expect(escalas).toHaveLength(13);
    expect(escalas.every((e) => e.obrigatoria && e.permiteNaoSeAplica)).toBe(true);

    const textoSerializado = JSON.stringify(modelo);
    expect(modelo.instrucoes).toBe(
      'Este formulário é de reflexão e avaliação da experiência. Suas respostas orientam a avaliação pedagógica.'
    );
    expect(textoSerializado).toContain('orientam a avaliação pedagógica');
    expect(modelo.descricao).not.toContain('(1º ano EM)');
    expect(modelo.notaMaxima).toBeUndefined();
    expect(modelo.lancarNoDiario).toBeUndefined();
  });

  it('factory de Estudantes possui 14 perguntas, opções estáveis com nao_participei exclusiva e zero conversão em nota', () => {
    const modelo = normalizarFormulario(criarModeloJogosEstudantes());
    expect(modelo.modeloOrigem).toBe('jogos_estudantes_v1');
    expect(modelo.descricao).toBe(
      'Reconhecer diferentes contribuições e refletir sobre convivência e aprendizagem.'
    );

    const perguntas = modelo.secoes.flatMap((s) => s.perguntas);
    expect(perguntas).toHaveLength(14);

    const formas = perguntas.find((p) => p.id === 'b_formas');
    expect(formas.tipo).toBe('selecao_multipla');
    expect(formas.obrigatoria).toBe(true);
    expect(formas.opcoes.map((o) => o.id)).toEqual([
      'esporte',
      'organizacao',
      'arbitragem',
      'comunicacao',
      'apoio',
      'torcida',
      'outra',
      'nao_participei',
    ]);
    expect(formas.opcoes.find((o) => o.id === 'nao_participei').exclusiva).toBe(true);

    const autoNum = perguntas.find((p) => p.id === 'b_auto_percepcao');
    expect(autoNum.tipo).toBe('autoavaliacao');
    expect(autoNum.obrigatoria).toBe(false);

    const autoTexto = perguntas.find((p) => p.id === 'b_auto_reflexao');
    expect(autoTexto.tipo).toBe('texto_longo');
    expect(autoTexto.obrigatoria).toBe(true);
  });

  it('instanciarModelo cria cópia independente sem mutar o modelo original', () => {
    const copia1 = instanciarModelo('jogos_estudantes_v1', 'copia-turma-1');
    const copia2 = instanciarModelo('jogos_estudantes_v1', 'copia-turma-2');
    copia1.titulo = 'Título Editado';
    copia1.secoes[0].perguntas[0].enunciado = 'Alterado';

    expect(copia2.titulo).toBe('Jogos Escolares — participação e autoavaliação');
    expect(copia2.secoes[0].perguntas[0].enunciado).not.toBe('Alterado');
  });
});
