import { describe, expect, it } from 'vitest';
import {
  atualizarCandidatoSimulado,
  criarEstadoRevisaoSimulado,
  definirConfirmacaoSimulado,
  extrairPayloadConfirmadoSimulado,
  reanalisarTextoArquivoSimulado,
} from '../../frontend/src/dominio/diario/importacaoSimuladoLocal';

const turma = {
  id: 't1',
  nome: '202',
  alunos: [
    { id: 'a1', nome: 'ANA LUCIA' },
    { id: 'a2', nome: 'BRUNO SOUZA' },
    { id: 'a3', nome: 'CARLA LIMA' },
  ],
  bimestres: {
    '3': {
      config: { simuladoMaxLanca: 10 },
      notas: {},
    },
  },
};

function revisarTexto(textoOriginal) {
  return criarEstadoRevisaoSimulado({
    origem: { contaSessao: 'firebase:docente', turmaId: 't1', bimestre: '3' },
    turma,
    bimestre: 3,
    arquivos: [
      {
        nomeArquivo: 'ocr.pdf',
        fonte: 'pdf_ocr_local',
        textoOriginal,
      },
    ],
  });
}

describe('IA-03 B3.2b — Correção P1: preservação de colunas, TAB e posições vazias', () => {
  it('reconhece pares válidos com ;, |, TAB e espaços preservando 0 distinto de ausência', () => {
    const estado = revisarTexto([
      'ANA LUCIA;7,5',
      'BRUNO SOUZA|0',
      'CARLA LIMA\t',
    ].join('\n'));

    expect(estado.candidatos.map((c) => [c.nome, c.notaBruta, c.nota, c.situacao])).toEqual([
      ['ANA LUCIA', '7,5', 7.5, 'pronto'],
      ['BRUNO SOUZA', '0', 0, 'pronto'],
      ['CARLA LIMA', '', null, 'nota_invalida'],
    ]);

    const confirmado = definirConfirmacaoSimulado(estado, true);
    expect(extrairPayloadConfirmadoSimulado(confirmado, turma, 3)).toEqual([
      { nome: 'ANA LUCIA', nota: '7,5' },
      { nome: 'BRUNO SOUZA', nota: '0' },
    ]);

    const comTab = definirConfirmacaoSimulado(revisarTexto('ANA LUCIA\t8,25\nBRUNO SOUZA\t-'), true);
    expect(extrairPayloadConfirmadoSimulado(comTab, turma, 3)).toEqual([
      { nome: 'ANA LUCIA', nota: '8,25' },
    ]);
  });

  it('aceita ordinal opcional em pares válidos com delimitador mas bloqueia se houver coluna extra/vazia', () => {
    const validos = revisarTexto([
      '1;ANA LUCIA;7,5',
      '2.\tBRUNO SOUZA\t0',
      '3. CARLA LIMA|8,5',
    ].join('\n'));

    expect(validos.candidatos.map((c) => [c.nome, c.notaBruta, c.situacao])).toEqual([
      ['ANA LUCIA', '7,5', 'pronto'],
      ['BRUNO SOUZA', '0', 'pronto'],
      ['CARLA LIMA', '8,5', 'pronto'],
    ]);

    const bloqueados = revisarTexto([
      '1\tANA LUCIA\t\t8',
      '2;;BRUNO SOUZA;8',
      '3. CARLA LIMA;;8',
    ].join('\n'));

    expect(bloqueados.candidatos.map((c) => c.situacao)).toEqual([
      'tabela_ambigua',
      'tabela_ambigua',
      'tabela_ambigua',
    ]);
    expect(bloqueados.candidatos.every((c) => c.notaBruta === '' && c.selecionado === false)).toBe(true);
    expect(
      extrairPayloadConfirmadoSimulado(definirConfirmacaoSimulado(bloqueados, true), turma, 3),
    ).toEqual([]);
  });

  it.each([
    'ANA LUCIA;;8',
    'ANA LUCIA| |8',
    'ANA LUCIA\t\t8',
    'ANA LUCIA;7,5;',
    'ANA LUCIA\t2,0\t8',
    ';ANA LUCIA;8',
    'ANA LUCIA;2,0 7,5',
  ])('bloqueia estrutura multicoluna ambígua sem escolher outro número em %s', (texto) => {
    const rev = revisarTexto(texto);
    expect(rev.candidatos).toHaveLength(1);
    expect(rev.candidatos[0].situacao).toBe('tabela_ambigua');
    expect(rev.candidatos[0].notaBruta).toBe('');
    expect(rev.candidatos[0].selecionado).toBe(false);
    expect(
      extrairPayloadConfirmadoSimulado(definirConfirmacaoSimulado(rev, true), turma, 3),
    ).toEqual([]);
  });

  it('libera linha bloqueada somente após revisão/edição manual ou reorganização explícita, exigindo nova confirmação', () => {
    let estado = definirConfirmacaoSimulado(revisarTexto('ANA LUCIA\t\t8'), true);
    expect(extrairPayloadConfirmadoSimulado(estado, turma, 3)).toEqual([]);

    // Edição manual da linha libera revisão e invalida confirmação anterior
    estado = atualizarCandidatoSimulado(
      estado,
      estado.candidatos[0].id,
      { notaBruta: '7,5' },
      turma,
      3,
    );
    expect(estado.confirmado).toBe(false);
    expect(estado.candidatos[0].situacao).toBe('pronto');
    estado = definirConfirmacaoSimulado(estado, true);
    expect(extrairPayloadConfirmadoSimulado(estado, turma, 3)).toEqual([
      { nome: 'ANA LUCIA', nota: '7,5' },
    ]);

    // Reorganização manual do texto também invalida confirmação e só aplica após confirmar novamente
    estado = reanalisarTextoArquivoSimulado(
      estado,
      estado.arquivos[0].id,
      'BRUNO SOUZA;6,5',
      turma,
      3,
    );
    expect(estado.confirmado).toBe(false);
    expect(() => extrairPayloadConfirmadoSimulado(estado, turma, 3)).toThrow(/confirm/i);
    estado = definirConfirmacaoSimulado(estado, true);
    expect(extrairPayloadConfirmadoSimulado(estado, turma, 3)).toEqual([
      { nome: 'BRUNO SOUZA', nota: '6,5' },
    ]);
  });
});
