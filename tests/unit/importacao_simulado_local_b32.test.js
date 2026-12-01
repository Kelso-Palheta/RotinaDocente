import { describe, expect, it } from 'vitest';
import {
  EXTENSOES_DOCUMENTO_SIMULADO,
  EXTENSOES_IMAGEM_SIMULADO,
  EXTENSOES_PLANILHA_SIMULADO,
  LIMITE_DOCUMENTO_SIMULADO_BYTES,
  LIMITE_IMAGEM_SIMULADO_BYTES,
  LIMITE_PAGINAS_OCR_SIMULADO,
  adicionarCandidatoManualSimulado,
  alterarDelimitadorCsvSimulado,
  alternarSelecaoCandidatoSimulado,
  analisarTextoSimuladoLocal,
  atualizarCandidatoSimulado,
  configurarMapeamentoArquivoSimulado,
  confirmarPeriodoArquivoSimulado,
  criarEstadoRevisaoSimulado,
  definirConfirmacaoSimulado,
  extrairPayloadConfirmadoSimulado,
  reanalisarTextoArquivoSimulado,
  removerCandidatoSimulado,
  selecionarAbaArquivoSimulado,
  sincronizarContextoTurmaRevisao,
  validarArquivoImportacaoSimulado,
  validarLoteArquivosImportacaoSimulado,
} from '../../frontend/src/dominio/diario/importacaoSimuladoLocal';

function criarTurmaBase(overrides = {}) {
  return {
    id: 'turma-1',
    nome: '202',
    alunos: [
      { id: 'a1', nome: 'ANA LUCIA' },
      { id: 'a2', nome: 'BRUNO SOUZA' },
      { id: 'a3', nome: 'CARLA LIMA' },
      { id: 'a4', nome: 'DANIEL MENDES' },
    ],
    bimestres: {
      '1': { atividades: [], notas: { a1: { simulado: 3 } } },
      '3': {
        config: { simuladoMaxLanca: 10 },
        atividades: [{ id: 'atv1', max: 2 }],
        notas: {
          a2: { simulado: 0, atv1: 1.5 },
        },
      },
    },
    ...overrides,
  };
}

function celula(valor, extra = {}) {
  if (extra.formula) {
    return {
      valorBruto: '',
      textoExibicao: extra.textoExibicao ?? String(extra.valorCacheado ?? ''),
      tipo: 'formula',
      formula: extra.formula,
      valorCacheado: extra.valorCacheado ?? null,
      vazio: false,
    };
  }
  const vazio = valor === undefined || valor === null || valor === '';
  return {
    valorBruto: vazio ? '' : valor,
    textoExibicao: vazio ? '' : String(valor),
    tipo: typeof valor === 'number' ? 'numero' : 'texto',
    formula: null,
    valorCacheado: null,
    vazio,
  };
}

function criarEntradaPlanilhaSimulado({
  nomeArquivo = 'notas.xlsx',
  fonte = 'xlsx',
} = {}) {
  return {
    nomeArquivo,
    fonte,
    abas: [
      {
        nome: 'Resumo Geral',
        linhas: [
          [celula('Aluno'), celula('Total')],
          [celula('ANA LUCIA'), celula(9)],
        ],
      },
      {
        nome: 'Simulado 3B',
        linhas: [
          [celula('Aluno'), celula('Atividade'), celula('Simulado 3B'), celula('Total')],
          [
            celula('Ana Lucia'),
            celula(2),
            celula('7,5'),
            celula('', { formula: '=B2+C2', valorCacheado: 9.5 }),
          ],
          [
            celula('BRUNO SOUZA'),
            celula(1.5),
            celula(4),
            celula('', { formula: '=B3+C3', valorCacheado: 5.5 }),
          ],
          [
            celula('Carla Lima'),
            celula(1),
            celula(0),
            celula('', { formula: '=B4+C4', valorCacheado: 1 }),
          ],
          [
            celula('DANIEL MENDES'),
            celula(2),
            celula(''),
            celula(2),
          ],
        ],
      },
    ],
  };
}

describe('IA-03 B3.2b — Domínio de preparação e revisão local de notas do simulado', () => {
  it('valida limites, extensões e bimestre do lote antes da leitura sem expor PII', () => {
    expect(LIMITE_IMAGEM_SIMULADO_BYTES).toBe(7 * 1024 * 1024);
    expect(LIMITE_DOCUMENTO_SIMULADO_BYTES).toBe(15 * 1024 * 1024);
    expect(LIMITE_PAGINAS_OCR_SIMULADO).toBe(10);
    expect(EXTENSOES_PLANILHA_SIMULADO).toEqual(['xlsx', 'xls', 'csv']);
    expect(EXTENSOES_DOCUMENTO_SIMULADO).toEqual(['pdf']);
    expect(EXTENSOES_IMAGEM_SIMULADO).toEqual(['jpg', 'jpeg', 'png', 'webp']);

    expect(
      validarArquivoImportacaoSimulado({
        nome: 'JOAO_DA_SILVA_SECRETO.exe',
        tipo: 'application/octet-stream',
        tamanhoBytes: 100,
      }),
    ).toMatchObject({ valido: false });
    expect(
      validarArquivoImportacaoSimulado({
        nome: 'JOAO_DA_SILVA_SECRETO.exe',
        tipo: 'application/octet-stream',
        tamanhoBytes: 100,
      }).motivo,
    ).not.toContain('JOAO_DA_SILVA_SECRETO');

    expect(
      validarLoteArquivosImportacaoSimulado(
        [{ nome: 'foto.png', tipo: 'image/png', tamanhoBytes: LIMITE_IMAGEM_SIMULADO_BYTES + 1 }],
        3,
      ),
    ).toMatchObject({ valido: false });

    expect(
      validarLoteArquivosImportacaoSimulado(
        [{ nome: 'lista.xlsx', tipo: '', tamanhoBytes: 200 }],
        5,
      ),
    ).toMatchObject({ valido: false });

    expect(
      validarLoteArquivosImportacaoSimulado(
        [
          { nome: 'notas.xlsx', tipo: '', tamanhoBytes: 500 },
          { nome: 'cartao.pdf', tipo: 'application/pdf', tamanhoBytes: 1000 },
          { nome: 'print.png', tipo: 'image/png', tamanhoBytes: 1000 },
        ],
        3,
      ),
    ).toMatchObject({ valido: true });
  });

  it('exige escolha explícita de aba e colunas sem seleção silenciosa nem confiança em coluna Total/Atividade ou fórmula cacheada', () => {
    const turma = criarTurmaBase();
    let estado = criarEstadoRevisaoSimulado({
      origem: { contaSessao: 'firebase:u1', contaProp: null, turmaId: 'turma-1', bimestre: '3' },
      turma,
      bimestre: 3,
      arquivos: [criarEntradaPlanilhaSimulado()],
    });

    // Nenhuma aba ou coluna autorizada inicialmente, mesmo com cabeçalho sugestivo
    expect(estado.confirmado).toBe(false);
    expect(estado.arquivos[0].abaSelecionada).toBeNull();
    expect(estado.arquivos[0].colunaNome).toBeNull();
    expect(estado.arquivos[0].colunaNota).toBeNull();
    expect(estado.temMapeamentoPendente).toBe(true);
    expect(estado.candidatos).toHaveLength(0);

    // Seleciona aba errada / depois aba correta
    estado = selecionarAbaArquivoSimulado(estado, estado.arquivos[0].id, 'Simulado 3B', turma, 3);
    expect(estado.arquivos[0].abaSelecionada).toBe('Simulado 3B');
    expect(estado.arquivos[0].colunaNome).toBeNull();
    expect(estado.arquivos[0].colunaNota).toBeNull();

    // Seleciona coluna 'Total' (fórmulas =B2+C2 e cabeçalho suspeito)
    estado = configurarMapeamentoArquivoSimulado(
      estado,
      estado.arquivos[0].id,
      { linhaCabecalho: 1, linhaInicioDados: 2, colunaNome: 0, colunaNota: 3 },
      turma,
      3,
    );
    expect(estado.arquivos[0].avisoColunaNota).toMatch(/total|atividade|m[eé]dia|recupera[cç][aã]o/i);
    // Fórmula nunca usa o valor cacheado automaticamente
    expect(estado.candidatos[0].situacao).toBe('formula_nao_revisada');
    expect(estado.candidatos[0].notaBruta).toBe('');
    expect(estado.candidatos[0].valorCacheado).toBe(9.5);
    expect(estado.candidatos[0].selecionado).toBe(false);

    // Revisão manual da fórmula libera validação da linha
    estado = atualizarCandidatoSimulado(
      estado,
      estado.candidatos[0].id,
      { notaBruta: '7,5' },
      turma,
      3,
    );
    expect(estado.candidatos[0].situacao).toBe('pronto');
    expect(estado.candidatos[0].nota).toBe(7.5);

    // Agora mapeia explicitamente para a coluna correta 'Simulado 3B' (índice 2)
    estado = configurarMapeamentoArquivoSimulado(
      estado,
      estado.arquivos[0].id,
      { colunaNome: 0, colunaNota: 2 },
      turma,
      3,
    );
    expect(estado.confirmado).toBe(false);
    expect(estado.arquivos[0].avisoColunaNota).toBeNull();
    expect(estado.candidatos.map((c) => [c.nome, c.nota, c.situacao])).toEqual([
      ['Ana Lucia', 7.5, 'pronto'],
      ['BRUNO SOUZA', 4, 'nota_existente'], // nota 0 preservada!
      ['Carla Lima', 0, 'pronto'], // nota 0 válida distinta de ausência!
      ['DANIEL MENDES', null, 'nota_invalida'], // ausência nunca vira 0!
    ]);

    expect(() => extrairPayloadConfirmadoSimulado(estado, turma, 3)).toThrow(/confirm/i);

    estado = definirConfirmacaoSimulado(estado, true);
    expect(extrairPayloadConfirmadoSimulado(estado, turma, 3)).toEqual([
      { nome: 'Ana Lucia', nota: '7,5' },
      { nome: 'Carla Lima', nota: 0 },
    ]);
  });

  it('recusa coluna de nome igual à coluna de nota e mantém mapeamento/delimitador isolados por arquivo', () => {
    const turma = criarTurmaBase();
    const arq1 = criarEntradaPlanilhaSimulado({ nomeArquivo: 'planilha1.xlsx', fonte: 'xlsx' });
    const arq2 = {
      nomeArquivo: 'planilha2.csv',
      fonte: 'csv',
      textoBruto: 'Aluno;Simulado 3B\nDANIEL MENDES;8,5',
      delimitador: ';',
      abas: [
        {
          nome: 'CSV',
          linhas: [
            [celula('Aluno'), celula('Simulado 3B')],
            [celula('DANIEL MENDES'), celula('8,5')],
          ],
        },
      ],
    };

    let estado = criarEstadoRevisaoSimulado({
      origem: { contaSessao: 'firebase:u1', contaProp: null, turmaId: 'turma-1', bimestre: '3' },
      turma,
      bimestre: 3,
      arquivos: [arq1, arq2],
    });

    estado = selecionarAbaArquivoSimulado(estado, estado.arquivos[0].id, 'Simulado 3B', turma, 3);
    expect(() =>
      configurarMapeamentoArquivoSimulado(
        estado,
        estado.arquivos[0].id,
        { colunaNome: 0, colunaNota: 0 },
        turma,
        3,
      ),
    ).toThrow(/distintas/i);

    // Configurar arquivo 1 não configura nem altera delimitador/mapeamento do arquivo 2
    estado = configurarMapeamentoArquivoSimulado(
      estado,
      estado.arquivos[0].id,
      { colunaNome: 0, colunaNota: 2 },
      turma,
      3,
    );
    expect(estado.arquivos[1].abaSelecionada).toBeNull();
    expect(estado.arquivos[1].colunaNome).toBeNull();
    expect(estado.arquivos[1].colunaNota).toBeNull();
    expect(estado.temMapeamentoPendente).toBe(true);

    // Alterar delimitador CSV reinicia confirmação sem afetar mapeamento do arquivo 1
    estado = alterarDelimitadorCsvSimulado(
      estado,
      estado.arquivos[1].id,
      ',',
      [{ nome: 'CSV', linhas: [[celula('Aluno;Simulado 3B')], [celula('DANIEL MENDES;8,5')]] }],
      turma,
      3,
    );
    expect(estado.arquivos[0].colunaNota).toBe(2);
    expect(estado.arquivos[1].delimitador).toBe(',');
    expect(estado.confirmado).toBe(false);
  });

  it('bloqueia texto/OCR ambíguo com múltiplas notas, alerta outro bimestre e preserva escala sem conversão', () => {
    const analise = analisarTextoSimuladoLocal(
      [
        'ESCOLA SINTETICA - 2º BIMESTRE',
        '1. ANA LUCIA 2,0 3,0 7,5 12,5',
        '2. BRUNO SOUZA AUSENTE',
        '3. CARLA LIMA 7/10',
        '4. DANIEL MENDES 15',
      ].join('\n'),
      { nomeArquivo: 'ocr.png', fonte: 'imagem_ocr_local', bimestreDestino: 3 },
    );

    expect(analise.alertaPeriodo).toMatchObject({ encontrado: '2', destino: '3' });
    expect(analise.linhasDescartadas.length).toBeGreaterThanOrEqual(1);
    expect(analise.registros[0].bloqueioManual).toBe('tabela_ambigua');
    expect(analise.registros[1].notaBruta).toBe(''); // AUSENTE não vira zero
    expect(analise.registros[2].notaBruta).toBe('7/10'); // não converte escala
    expect(analise.registros[3].notaBruta).toBe('15'); // não trunca/clampa

    const turma = criarTurmaBase();
    let estado = criarEstadoRevisaoSimulado({
      origem: { contaSessao: 'firebase:u1', contaProp: null, turmaId: 'turma-1', bimestre: '3' },
      turma,
      bimestre: 3,
      arquivos: [
        {
          nomeArquivo: 'ocr.png',
          fonte: 'imagem_ocr_local',
          textoOriginal:
            'ESCOLA SINTETICA - 2º BIMESTRE\n1. ANA LUCIA 2,0 3,0 7,5 12,5\n2. DANIEL MENDES 15',
          paginas: [
            {
              numero: 1,
              modo: 'ocr_local',
              texto:
                'ESCOLA SINTETICA - 2º BIMESTRE\n1. ANA LUCIA 2,0 3,0 7,5 12,5\n2. DANIEL MENDES 15',
            },
          ],
        },
      ],
    });

    expect(estado.candidatos[0].situacao).toBe('tabela_ambigua');
    expect(estado.candidatos[1].situacao).toBe('fora_da_escala');

    // Corrige manualmente a linha ambígua e ajusta nota fora de escala
    estado = atualizarCandidatoSimulado(estado, estado.candidatos[0].id, { notaBruta: '7,5' }, turma, 3);
    estado = atualizarCandidatoSimulado(estado, estado.candidatos[1].id, { notaBruta: '9' }, turma, 3);
    expect(estado.candidatos[0].situacao).toBe('pronto');
    expect(estado.candidatos[1].situacao).toBe('pronto');

    // Ainda bloqueia enquanto o alerta de outro bimestre não for conferido explicitamente
    estado = definirConfirmacaoSimulado(estado, true);
    expect(() => extrairPayloadConfirmadoSimulado(estado, turma, 3)).toThrow(/bimestre/i);

    estado = confirmarPeriodoArquivoSimulado(estado, estado.arquivos[0].id, true);
    // Conferir período invalida confirmação se desejar exigir revisão final
    expect(estado.confirmado).toBe(false);
    estado = definirConfirmacaoSimulado(estado, true);
    expect(extrairPayloadConfirmadoSimulado(estado, turma, 3)).toEqual([
      { nome: 'ANA LUCIA', nota: '7,5' },
      { nome: 'DANIEL MENDES', nota: '9' },
    ]);

    // Reanalisar texto atualizado invalida confirmação
    estado = reanalisarTextoArquivoSimulado(
      estado,
      estado.arquivos[0].id,
      'CARLA LIMA 8,5',
      turma,
      3,
    );
    expect(estado.confirmado).toBe(false);
    expect(estado.candidatos).toHaveLength(1);
    expect(estado.candidatos[0]).toMatchObject({ nome: 'CARLA LIMA', nota: 8.5, situacao: 'pronto' });
  });

  it('detecta duplicatas entre arquivos e homônimos sem ocultar por deseleção e preserva exclusões explícitas após recálculos', () => {
    const turma = criarTurmaBase({
      alunos: [
        { id: 'a1', nome: 'ANA LUCIA' },
        { id: 'a3', nome: 'CARLA LIMA' },
        { id: 'a4', nome: 'DANIEL MENDES' },
        { id: 'a5', nome: 'PEDRO HENRIQUE' },
        { id: 'a6', nome: 'PEDRO HENRIQUE' },
      ],
    });

    let estado = criarEstadoRevisaoSimulado({
      origem: { contaSessao: 'firebase:u1', contaProp: null, turmaId: 'turma-1', bimestre: '3' },
      turma,
      bimestre: 3,
      arquivos: [
        {
          nomeArquivo: 'parte1.pdf',
          fonte: 'pdf_digital_local',
          textoOriginal: 'ANA LUCIA 7,5\nCARLA LIMA 6,0\nPEDRO HENRIQUE 8,0',
        },
        {
          nomeArquivo: 'parte2.png',
          fonte: 'imagem_ocr_local',
          textoOriginal: 'Ana Lúcia 7,5\nDANIEL MENDES 9,0',
        },
      ],
    });

    expect(estado.candidatos.map((c) => [c.nome, c.situacao])).toEqual([
      ['ANA LUCIA', 'duplicado'],
      ['CARLA LIMA', 'pronto'],
      ['PEDRO HENRIQUE', 'ambiguo'],
      ['Ana Lúcia', 'duplicado'],
      ['DANIEL MENDES', 'pronto'],
    ]);

    // Desmarcar uma linha duplicada não libera silenciosamente a outra
    estado = alternarSelecaoCandidatoSimulado(estado, estado.candidatos[0].id, false);
    expect(estado.candidatos[3].situacao).toBe('duplicado');

    // Desmarcar DANIEL MENDES explicitamente e editar/remover/adicionar outro candidato: exclusão persiste!
    const danielId = estado.candidatos[4].id;
    estado = alternarSelecaoCandidatoSimulado(estado, danielId, false);
    estado = atualizarCandidatoSimulado(estado, estado.candidatos[1].id, { notaBruta: '6,5' }, turma, 3);
    estado = removerCandidatoSimulado(estado, estado.candidatos[0].id, turma, 3); // ao remover 1ª Ana Lúcia, a outra deixa de ser duplicada!
    estado = adicionarCandidatoManualSimulado(estado, { nome: 'CARLA LIMA', notaBruta: '5' }, turma, 3);
    // Carla agora ficou duplicada, vamos remover a manual adicionada e conferir Daniel
    const carlaManual = estado.candidatos[estado.candidatos.length - 1];
    estado = removerCandidatoSimulado(estado, carlaManual.id, turma, 3);

    const danielAtual = estado.candidatos.find((c) => c.id === danielId);
    expect(danielAtual.situacao).toBe('pronto');
    expect(danielAtual.selecionado).toBe(false);

    estado = definirConfirmacaoSimulado(estado, true);
    expect(extrairPayloadConfirmadoSimulado(estado, turma, 3)).toEqual([
      { nome: 'CARLA LIMA', nota: '6,5' },
      { nome: 'Ana Lúcia', nota: '7,5' },
    ]);
  });

  it('invalida confirmação quando roster, escala, nota existente ou bimestre mudam e bloqueia divergência no payload', () => {
    const turma1 = criarTurmaBase();
    let estado = criarEstadoRevisaoSimulado({
      origem: { contaSessao: 'firebase:u1', contaProp: null, turmaId: 'turma-1', bimestre: '3' },
      turma: turma1,
      bimestre: 3,
      arquivos: [
        {
          nomeArquivo: 'lista.pdf',
          fonte: 'pdf_digital_local',
          textoOriginal: 'ANA LUCIA 7,5\nCARLA LIMA 8,0',
        },
      ],
    });
    estado = definirConfirmacaoSimulado(estado, true);
    expect(estado.confirmado).toBe(true);

    // Escala muda de 10 para 5: ANA LUCIA e CARLA LIMA ficam fora_da_escala e confirmação cai!
    const turmaEscalaMenor = {
      ...turma1,
      bimestres: {
        ...turma1.bimestres,
        '3': { ...turma1.bimestres['3'], config: { simuladoMaxLanca: 5 } },
      },
    };
    expect(() => extrairPayloadConfirmadoSimulado(estado, turmaEscalaMenor, 3)).toThrow(/contexto|confer/i);

    const ressinc = sincronizarContextoTurmaRevisao(estado, turmaEscalaMenor, 3);
    expect(ressinc.confirmado).toBe(false);
    expect(ressinc.candidatos.map((c) => c.situacao)).toEqual(['fora_da_escala', 'fora_da_escala']);

    // Nota existente lançada para ANA LUCIA depois da confirmação invalida estado anterior
    const turmaNotaLancada = {
      ...turma1,
      bimestres: {
        ...turma1.bimestres,
        '3': {
          ...turma1.bimestres['3'],
          notas: { ...turma1.bimestres['3'].notas, a1: { simulado: 0 } },
        },
      },
    };
    const ressincNota = sincronizarContextoTurmaRevisao(estado, turmaNotaLancada, 3);
    expect(ressincNota.confirmado).toBe(false);
    expect(ressincNota.candidatos[0].situacao).toBe('nota_existente');
    expect(ressincNota.candidatos[0].notaAtual).toBe(0);
  });
});
