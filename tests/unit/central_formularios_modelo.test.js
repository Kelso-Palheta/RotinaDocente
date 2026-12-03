import { describe, it, expect } from 'vitest';
import {
  normalizarFormulario,
  TIPOS_PERGUNTA,
} from '@/dominio/formularios/modelo';
import {
  validarRespostas,
  hashRespostasNormalizadas,
} from '@/dominio/formularios/respostas';
import {
  LIMITE_SECOES,
  LIMITE_PERGUNTAS,
  LIMITE_OPCOES,
  LIMITE_SNAPSHOT_BYTES,
} from '@/dominio/formularios/estados';

function formularioBase() {
  return {
    id: 'form-1',
    titulo: 'Avaliação Diagnóstica de Projeto',
    descricao: 'Reflexão sobre trabalho em grupo.',
    instrucoes: 'Responda com sinceridade.',
    disciplina: 'Educação Física',
    anoEscolar: '1º ano EM',
    secoes: [
      {
        id: 'sec-1',
        titulo: 'Participação',
        perguntas: [
          {
            id: 'p-curta',
            tipo: 'texto_curto',
            enunciado: 'Palavra-chave',
            obrigatoria: false,
          },
          {
            id: 'p-longa',
            tipo: 'texto_longo',
            enunciado: 'Reflexão final',
            obrigatoria: true,
          },
          {
            id: 'p-unica',
            tipo: 'selecao_unica',
            enunciado: 'Função principal',
            obrigatoria: true,
            opcoes: [
              { id: 'op-a', texto: 'Organização', exclusiva: false },
              { id: 'op-b', texto: 'Apoio', exclusiva: false },
            ],
          },
          {
            id: 'p-mult',
            tipo: 'selecao_multipla',
            enunciado: 'Formas de participação',
            obrigatoria: true,
            opcoes: [
              { id: 'm-1', texto: 'Esporte', exclusiva: false },
              { id: 'm-2', texto: 'Torcida', exclusiva: false },
              { id: 'm-na', texto: 'Não participei', exclusiva: true },
            ],
          },
          {
            id: 'p-escala',
            tipo: 'escala',
            enunciado: 'Cooperação',
            obrigatoria: true,
            permiteNaoSeAplica: true,
          },
          {
            id: 'p-escala-sem-na',
            tipo: 'escala',
            enunciado: 'Assiduidade',
            obrigatoria: true,
            permiteNaoSeAplica: false,
          },
          {
            id: 'p-auto',
            tipo: 'autoavaliacao',
            enunciado: 'Autoavaliação 0–10',
            obrigatoria: false,
          },
        ],
      },
    ],
  };
}

describe('CF-01 Domínio de formulários e validação de respostas', () => {
  it('aceita somente os 6 tipos fechados e rejeita tipo desconhecido ou HTML/JS', () => {
    expect(TIPOS_PERGUNTA).toEqual([
      'texto_curto',
      'texto_longo',
      'selecao_unica',
      'selecao_multipla',
      'escala',
      'autoavaliacao',
    ]);

    const form = normalizarFormulario(formularioBase());
    expect(form.schemaVersion).toBe(1);

    const invalido = formularioBase();
    invalido.secoes[0].perguntas[0].tipo = 'nota_oficial';
    expect(() => normalizarFormulario(invalido)).toThrow();

    const comScript = formularioBase();
    comScript.titulo = '<script>alert(1)</script>';
    expect(() => normalizarFormulario(comScript)).toThrow();
  });

  it('rejeita IDs duplicados, proibidos (__proto__) e excedentes de limites operacionais', () => {
    const dupId = formularioBase();
    dupId.secoes[0].perguntas[1].id = 'p-curta';
    expect(() => normalizarFormulario(dupId)).toThrow();

    const protoId = formularioBase();
    protoId.id = '__proto__';
    expect(() => normalizarFormulario(protoId)).toThrow();

    const muitasSecoes = formularioBase();
    muitasSecoes.secoes = Array.from({ length: LIMITE_SECOES + 1 }, (_, i) => ({
      id: `s-${i}`,
      titulo: `Seção ${i}`,
      perguntas: [{ id: `q-${i}`, tipo: 'texto_curto', enunciado: 'Oi', obrigatoria: false }],
    }));
    expect(() => normalizarFormulario(muitasSecoes)).toThrow();

    const muitasPerguntas = formularioBase();
    muitasPerguntas.secoes = [
      {
        id: 's-0',
        titulo: 'Única',
        perguntas: Array.from({ length: LIMITE_PERGUNTAS + 1 }, (_, i) => ({
          id: `q-${i}`,
          tipo: 'texto_curto',
          enunciado: `P${i}`,
          obrigatoria: false,
        })),
      },
    ];
    expect(() => normalizarFormulario(muitasPerguntas)).toThrow();

    const muitasOpcoes = formularioBase();
    muitasOpcoes.secoes[0].perguntas[2].opcoes = Array.from({ length: LIMITE_OPCOES + 1 }, (_, i) => ({
      id: `op-${i}`,
      texto: `Op ${i}`,
      exclusiva: false,
    }));
    expect(() => normalizarFormulario(muitasOpcoes)).toThrow();

    const gigante = formularioBase();
    gigante.secoes = Array.from({ length: 10 }, (_, si) => ({
      id: `sg-${si}`,
      titulo: `S${si}`,
      perguntas: Array.from({ length: 5 }, (__, pi) => ({
        id: `qg-${si}-${pi}`,
        tipo: 'texto_longo',
        enunciado: 'E'.repeat(1000),
        ajuda: 'A'.repeat(500),
        obrigatoria: false,
      })),
    }));
    gigante.descricao = 'D'.repeat(2000);
    gigante.instrucoes = 'I'.repeat(2000);
    expect(LIMITE_SNAPSHOT_BYTES).toBe(200 * 1024);
    expect(() => normalizarFormulario(gigante)).not.toThrow();
  });

  it('valida selecao_unica, selecao_multipla exclusiva, NA obrigatório, autoavaliacao 0..10 (inclusive 0) e rejeita anomalias', () => {
    const form = normalizarFormulario(formularioBase());

    const ok = validarRespostas(form, {
      'p-longa': 'Participei ativamente das atividades.',
      'p-unica': 'op-a',
      'p-mult': ['m-1', 'm-2'],
      'p-escala': { naoSeAplica: true },
      'p-escala-sem-na': 5,
      'p-auto': 0,
    });
    expect(ok['p-auto']).toBe(0);
    expect(ok['p-escala']).toEqual({ naoSeAplica: true });
    expect(ok['p-curta']).toBeUndefined();

    // Autoavaliação com 2 decimais é aceita; 3 decimais, string, NaN, Infinity, <0, >10 são rejeitados
    const okDecimal = validarRespostas(form, {
      'p-longa': 'Texto',
      'p-unica': 'op-b',
      'p-mult': ['m-na'],
      'p-escala': 4,
      'p-escala-sem-na': 3,
      'p-auto': 8.75,
    });
    expect(okDecimal['p-auto']).toBe(8.75);

    const invalidos = [
      { 'p-auto': 8.123 },
      { 'p-auto': '8' },
      { 'p-auto': 'NaN' },
      { 'p-auto': Number.NaN },
      { 'p-auto': Number.POSITIVE_INFINITY },
      { 'p-auto': -0.5 },
      { 'p-auto': 10.1 },
      { 'p-escala-sem-na': { naoSeAplica: true } },
      { 'p-escala': 0 },
      { 'p-escala': 6 },
      { 'p-escala': '4' },
      { 'p-mult': ['m-1', 'm-na'] },
      { 'p-unica': '0' }, // índice ou ID inexistente
      { 'p-fantasma': 'injeção' },
    ];

    for (const falhaParcial of invalidos) {
      expect(() =>
        validarRespostas(form, {
          'p-longa': 'Texto',
          'p-unica': 'op-a',
          'p-mult': ['m-1'],
          'p-escala': 4,
          'p-escala-sem-na': 3,
          ...falhaParcial,
        })
      ).toThrow();
    }

    // Rejeita ausência de obrigatória no envio completo, mas aceita em rascunho (permitirParcial)
    expect(() =>
      validarRespostas(form, { 'p-curta': 'Parcial' }, { permitirParcial: false })
    ).toThrow();
    expect(
      validarRespostas(form, { 'p-curta': 'Parcial' }, { permitirParcial: true })['p-curta']
    ).toBe('Parcial');
  });

  it('gera hash canônico idêntico para mesma resposta independente da ordem das chaves', () => {
    const h1 = hashRespostasNormalizadas({ a: 1, b: 'x' });
    const h2 = hashRespostasNormalizadas({ b: 'x', a: 1 });
    expect(h1).toBe(h2);
  });
});
