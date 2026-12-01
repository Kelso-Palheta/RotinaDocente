import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as XLSX from '../../frontend/node_modules/xlsx/xlsx.mjs';
import {
  detectarDelimitadorCsv,
  lerPlanilhaSimuladoLocal,
  parseCsvLinhas,
} from '../../frontend/src/infraestrutura/documentos/leitorPlanilhaSimuladoLocal';
import {
  extrairTextoImagemLocalOCR,
  extrairTextoPdfPorPaginaLocal,
} from '../../frontend/src/infraestrutura/documentos/leitorDocumentoLocalOCR';
import { lerArquivosSimuladoLocalmente } from '../../frontend/src/aplicacao/diario/importacaoSimuladoLocalService';
import {
  configurarMapeamentoArquivoSimulado,
  definirConfirmacaoSimulado,
  extrairPayloadConfirmadoSimulado,
  selecionarAbaArquivoSimulado,
} from '../../frontend/src/dominio/diario/importacaoSimuladoLocal';

function criarArquivoBytes(nome, bytes, tipo) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const file = new File([arr], nome, { type: tipo });
  if (typeof file.arrayBuffer !== 'function') {
    file.arrayBuffer = async () =>
      arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength);
  }
  if (typeof file.text !== 'function') {
    file.text = async () => new TextDecoder('utf-8').decode(arr);
  }
  return file;
}

function criarXlsxDuasAbas() {
  const wb = XLSX.utils.book_new();
  const wsResumo = XLSX.utils.aoa_to_sheet([
    ['Aluno', 'Média Geral'],
    ['ANA LUCIA', 8],
  ]);
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo Geral');

  const wsSimulado = XLSX.utils.aoa_to_sheet([
    ['Aluno', 'Atividade', 'Simulado 3B', 'Total'],
    ['Ana Lucia', 2, '7,5', 9.5],
    ['Bruno Souza', 1.5, 0, 1.5],
    ['Carla Lima', 3, '', 3],
  ]);
  wsSimulado.D2 = { t: 'n', f: 'B2+C2', v: 9.5 };
  wsSimulado.D3 = { t: 'n', f: 'B3+C3', v: 1.5 };
  XLSX.utils.book_append_sheet(wb, wsSimulado, 'Simulado 3B');

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return criarArquivoBytes(
    'simulado-turma.xlsx',
    new Uint8Array(out),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

function criarMockCanvas() {
  return () => ({
    width: 0,
    height: 0,
    getContext: vi.fn(() => ({
      fillStyle: '#ffffff',
      fillRect: vi.fn(),
    })),
  });
}

function criarPdfMock(paginasSpec) {
  const pdfDestroy = vi.fn().mockResolvedValue(undefined);
  const taskDestroy = vi.fn().mockResolvedValue(undefined);
  const paginas = paginasSpec.map((spec) => ({
    cleanup: vi.fn(),
    getTextContent: vi.fn().mockResolvedValue({ items: spec.items || [] }),
    getViewport: vi.fn(({ scale = 1 }) => ({
      width: (spec.width || 400) * scale,
      height: (spec.height || 600) * scale,
    })),
    render: vi.fn(() => ({ promise: Promise.resolve() })),
  }));
  const getDocument = vi.fn(() => ({
    promise: Promise.resolve({
      numPages: paginas.length,
      getPage: vi.fn(async (num) => paginas[num - 1]),
      destroy: pdfDestroy,
    }),
    destroy: taskDestroy,
  }));
  return { pdfjsLib: { getDocument }, paginas, pdfDestroy, taskDestroy };
}

const turmaExemplo = {
  id: 't1',
  nome: '202',
  alunos: [
    { id: 'a1', nome: 'ANA LUCIA' },
    { id: 'a2', nome: 'BRUNO SOUZA' },
    { id: 'a3', nome: 'CARLA LIMA' },
  ],
  bimestres: {
    '3': { config: { simuladoMaxLanca: 10 }, notas: {} },
  },
};

describe('IA-03 B3.2b — Leitores locais (planilha/PDF/OCR) e serviço de notas do simulado', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.fn(() => {
      throw new Error('fetch externo não permitido na importação local de notas');
    });
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lê XLSX com 2 abas retornando células brutas, fórmulas sem confiar no cache e zero distinto de vazio', async () => {
    const arquivoXlsx = criarXlsxDuasAbas();
    const bruto = await lerPlanilhaSimuladoLocal(arquivoXlsx);

    expect(bruto.abortado).toBe(false);
    expect(bruto.fonte).toBe('xlsx');
    expect(bruto.abas.map((a) => a.nome)).toEqual(['Resumo Geral', 'Simulado 3B']);

    const abaSimulado = bruto.abas[1];
    expect(abaSimulado.linhas[2][2]).toMatchObject({ valorBruto: 0, vazio: false });
    expect(abaSimulado.linhas[3][2]).toMatchObject({ vazio: true, valorBruto: '' });
    expect(abaSimulado.linhas[1][3]).toMatchObject({
      tipo: 'formula',
      formula: '=B2+C2',
      valorCacheado: 9.5,
      valorBruto: '',
    });

    const serv = await lerArquivosSimuladoLocalmente([arquivoXlsx], {
      turma: turmaExemplo,
      bimestre: 3,
      origem: { contaSessao: 'firebase:u1', turmaId: 't1', bimestre: '3' },
    });
    expect(serv.abortado).toBe(false);
    expect(serv.revisao.temMapeamentoPendente).toBe(true);
    expect(serv.revisao.candidatos).toHaveLength(0);

    let rev = selecionarAbaArquivoSimulado(
      serv.revisao,
      serv.revisao.arquivos[0].id,
      'Simulado 3B',
      turmaExemplo,
      3,
    );
    rev = configurarMapeamentoArquivoSimulado(
      rev,
      rev.arquivos[0].id,
      { linhaCabecalho: 1, linhaInicioDados: 2, colunaNome: 0, colunaNota: 2 },
      turmaExemplo,
      3,
    );
    rev = definirConfirmacaoSimulado(rev, true);
    expect(extrairPayloadConfirmadoSimulado(rev, turmaExemplo, 3)).toEqual([
      { nome: 'Ana Lucia', nota: '7,5' },
      { nome: 'Bruno Souza', nota: 0 },
    ]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('interpreta CSV com aspas, vírgula decimal, aspas escapadas, fórmulas e múltiplos delimitadores', async () => {
    const csvVirgula = '"Aluno","Atividade","Simulado 3B","Total"\n"SILVA, ANA LUCIA","2,0","7,5","=B2+C2"\n"SOUZA ""BRUNO""","1,5","0",""\n';
    expect(detectarDelimitadorCsv(csvVirgula)).toBe(',');
    const linhas = parseCsvLinhas(csvVirgula, ',');
    expect(linhas[1].map((c) => c.valorBruto)).toEqual(['SILVA, ANA LUCIA', '2,0', '7,5', '']);
    expect(linhas[1][3]).toMatchObject({ tipo: 'formula', formula: '=B2+C2' });
    expect(linhas[2][0].valorBruto).toBe('SOUZA "BRUNO"');

    const csvPontoVirgula = 'Aluno;Simulado\nANA LUCIA;8,25\n';
    const arqCsv = criarArquivoBytes(
      'notas.csv',
      new TextEncoder().encode(csvPontoVirgula),
      'text/csv',
    );
    const bruto = await lerPlanilhaSimuladoLocal(arqCsv);
    expect(bruto.delimitador).toBe(';');
    expect(bruto.abas[0].linhas[1][1].valorBruto).toBe('8,25');
  });

  it('reutiliza leitor B3.2a para PDF curto/misto com proveniência por página e encerra worker/canvas/PDF', async () => {
    const { pdfjsLib, paginas, pdfDestroy, taskDestroy } = criarPdfMock([
      { items: [{ str: 'ANA LUCIA 7,5', transform: [1, 0, 0, 1, 10, 700] }] },
      { items: [] },
      { items: [{ str: 'CARLA LIMA 9,0', transform: [1, 0, 0, 1, 10, 700] }] },
    ]);
    const recognize = vi.fn().mockResolvedValue({ data: { text: 'BRUNO SOUZA 6,0' } });
    const terminate = vi.fn().mockResolvedValue(undefined);

    const leitura = await extrairTextoPdfPorPaginaLocal(
      criarArquivoBytes('misto.pdf', new Uint8Array(128), 'application/pdf'),
      {
        carregarPdfjs: async () => pdfjsLib,
        criarWorkerOCR: async () => ({ recognize, terminate }),
        criarCanvas: criarMockCanvas(),
      },
    );

    expect(leitura.abortado).toBe(false);
    expect(leitura.paginas).toEqual([
      { numero: 1, modo: 'texto_digital', texto: 'ANA LUCIA 7,5' },
      { numero: 2, modo: 'ocr_local', texto: 'BRUNO SOUZA 6,0' },
      { numero: 3, modo: 'texto_digital', texto: 'CARLA LIMA 9,0' },
    ]);
    expect(paginas[0].render).not.toHaveBeenCalled();
    expect(paginas[1].render).toHaveBeenCalledTimes(1);
    expect(paginas[2].render).not.toHaveBeenCalled();
    expect(terminate).toHaveBeenCalledTimes(1);
    expect(pdfDestroy).toHaveBeenCalledTimes(1);
    expect(taskDestroy).toHaveBeenCalledTimes(1);
  });

  it('valida limites do lote antes de ler, interrompe entre arquivos sem rerender e falha sem lote parcial nem PII em logs', async () => {
    const lerPdf = vi.fn();
    await expect(
      lerArquivosSimuladoLocalmente(
        [
          criarArquivoBytes('valido.pdf', new Uint8Array(100), 'application/pdf'),
          criarArquivoBytes('JOAO_GIGANTE.png', new Uint8Array(7 * 1024 * 1024 + 1), 'image/png'),
        ],
        { turma: turmaExemplo, bimestre: 3, lerPdf },
      ),
    ).rejects.toThrow(/7 MB/);
    expect(lerPdf).not.toHaveBeenCalled();

    let ativo = true;
    const lerPdfSequencial = vi.fn(async () => {
      ativo = false;
      return {
        abortado: false,
        texto: 'ANA LUCIA 7,5',
        paginasProcessadas: 1,
        paginasOCR: 0,
        paginas: [{ numero: 1, modo: 'texto_digital', texto: 'ANA LUCIA 7,5' }],
      };
    });
    const lerImagem = vi.fn();

    const cancelado = await lerArquivosSimuladoLocalmente(
      [
        criarArquivoBytes('p1.pdf', new Uint8Array(100), 'application/pdf'),
        criarArquivoBytes('p2.png', new Uint8Array(100), 'image/png'),
      ],
      {
        turma: turmaExemplo,
        bimestre: 3,
        validarContinuacao: () => ativo,
        lerPdf: lerPdfSequencial,
        lerImagemOCR: lerImagem,
      },
    );
    expect(cancelado).toEqual({ abortado: true, revisao: null });
    expect(lerPdfSequencial).toHaveBeenCalledTimes(1);
    expect(lerImagem).not.toHaveBeenCalled();

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const arquivoSensivel = criarArquivoBytes('MARIA_FERNANDA_SECRETA.pdf', new Uint8Array(100), 'application/pdf');
    await expect(
      lerArquivosSimuladoLocalmente(
        [
          criarArquivoBytes('ok.png', new Uint8Array(100), 'image/png'),
          arquivoSensivel,
        ],
        {
          turma: turmaExemplo,
          bimestre: 3,
          lerImagemOCR: async () => ({
            abortado: false,
            texto: 'ANA LUCIA 7,5',
            paginasProcessadas: 1,
            paginasOCR: 1,
          }),
          lerPdf: async () => {
            throw new Error('Falha simulada no PDF local.');
          },
        },
      ),
    ).rejects.toThrow(/Falha simulada/);
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('MARIA_FERNANDA_SECRETA');

    const imgErroWorker = await expect(
      extrairTextoImagemLocalOCR(
        criarArquivoBytes('foto_ok.png', new Uint8Array(100), 'image/png'),
        {
          criarWorkerOCR: async () => ({
            recognize: vi.fn().mockRejectedValue(new Error('erro ocr')),
            terminate: vi.fn().mockResolvedValue(undefined),
          }),
        },
      ),
    ).rejects.toThrow(/Não foi possível ler a imagem localmente/);
    void imgErroWorker;
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('consolida múltiplos arquivos no serviço local detectando duplicata entre arquivos e sem duplicar em retry explícito', async () => {
    const opts = {
      turma: turmaExemplo,
      bimestre: 3,
      origem: { contaSessao: 'firebase:u1', turmaId: 't1', bimestre: '3' },
      lerPdf: async () => ({
        abortado: false,
        texto: 'ANA LUCIA 7,5\nBRUNO SOUZA 8,0',
        paginasProcessadas: 1,
        paginasOCR: 0,
        paginas: [{ numero: 1, modo: 'texto_digital', texto: 'ANA LUCIA 7,5\nBRUNO SOUZA 8,0' }],
      }),
      lerImagemOCR: async () => ({
        abortado: false,
        texto: 'Ana Lúcia 9,0\nCARLA LIMA 6,5',
        paginasProcessadas: 1,
        paginasOCR: 1,
        paginas: [{ numero: 1, modo: 'ocr_local', texto: 'Ana Lúcia 9,0\nCARLA LIMA 6,5' }],
      }),
    };
    const arquivos = [
      criarArquivoBytes('parte1.pdf', new Uint8Array(100), 'application/pdf'),
      criarArquivoBytes('parte2.png', new Uint8Array(100), 'image/png'),
    ];

    const res1 = await lerArquivosSimuladoLocalmente(arquivos, opts);
    const res2 = await lerArquivosSimuladoLocalmente(arquivos, opts);

    expect(res1.revisao.candidatos.map((c) => [c.nome, c.situacao, c.nomeArquivo])).toEqual([
      ['ANA LUCIA', 'duplicado', 'parte1.pdf'],
      ['BRUNO SOUZA', 'pronto', 'parte1.pdf'],
      ['Ana Lúcia', 'duplicado', 'parte2.png'],
      ['CARLA LIMA', 'pronto', 'parte2.png'],
    ]);
    expect(res2.revisao.candidatos).toHaveLength(4);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
