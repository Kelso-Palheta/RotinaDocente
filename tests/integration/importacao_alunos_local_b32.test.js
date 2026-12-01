import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  extrairTextoPdfPorPaginaLocal,
  extrairTextoImagemLocalOCR,
  RECURSOS_ESTATICOS_OCR_LOCAL,
} from '../../frontend/src/infraestrutura/documentos/leitorDocumentoLocalOCR';
import { importarAlunosLocalmente } from '../../frontend/src/aplicacao/diario/importacaoAlunosLocalService';

function criarArquivoFalso(nome, tamanhoBytes = 512, tipo = 'application/pdf') {
  const bytes = new Uint8Array(tamanhoBytes);
  const file = new File([bytes], nome, { type: tipo });
  if (typeof file.arrayBuffer !== 'function') {
    file.arrayBuffer = async () => bytes.buffer;
  }
  return file;
}

function criarMockCanvas(canvasesCriados = []) {
  return () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({
        fillStyle: '#ffffff',
        fillRect: vi.fn(),
        drawImage: vi.fn(),
        clearRect: vi.fn(),
      })),
    };
    canvasesCriados.push(canvas);
    return canvas;
  };
}

function criarPdfMock(paginasSpec) {
  const pdfDestroy = vi.fn().mockResolvedValue(undefined);
  const taskDestroy = vi.fn().mockResolvedValue(undefined);

  const paginas = paginasSpec.map((spec) => ({
    cleanup: vi.fn(),
    getTextContent: vi.fn().mockResolvedValue({
      items: spec.items || [],
    }),
    getViewport: vi.fn(({ scale = 1 }) => ({
      width: (spec.width || 400) * scale,
      height: (spec.height || 600) * scale,
    })),
    render: vi.fn(() => ({
      promise: Promise.resolve(),
    })),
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

describe('IA-03 B3.2a — Leitura local PDF por página, Tesseract OCR local e serviço de alunos', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.fn(() => {
      throw new Error('fetch não deve ser chamado pelo leitor local');
    });
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('documenta recursos estáticos sem PII e mantém PDF digital curto (< 50 chars) 100% digital com cleanup', async () => {
    expect(Array.isArray(RECURSOS_ESTATICOS_OCR_LOCAL)).toBe(true);
    expect(RECURSOS_ESTATICOS_OCR_LOCAL.length).toBeGreaterThanOrEqual(2);

    const { pdfjsLib, pdfDestroy, taskDestroy } = criarPdfMock([
      {
        items: [
          { str: '1.', transform: [1, 0, 0, 1, 10, 700] },
          { str: 'ANA SILVA', transform: [1, 0, 0, 1, 40, 700] },
          { str: '2. BRUNO LIMA', transform: [1, 0, 0, 1, 10, 680] },
        ],
      },
    ]);
    const criarWorker = vi.fn();

    const resultado = await extrairTextoPdfPorPaginaLocal(
      criarArquivoFalso('lista-curta.pdf'),
      {
        carregarPdfjs: async () => pdfjsLib,
        criarWorkerOCR: criarWorker,
      },
    );

    expect(resultado.abortado).toBe(false);
    expect(resultado.paginasProcessadas).toBe(1);
    expect(resultado.paginasOCR).toBe(0);
    expect(resultado.texto).toBe('1. ANA SILVA\n2. BRUNO LIMA');
    expect(criarWorker).not.toHaveBeenCalled();
    expect(pdfDestroy).toHaveBeenCalledTimes(1);
    expect(taskDestroy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('preserva ordem em PDF misto, aplica OCR local apenas nas páginas sem texto e zera canvas/worker', async () => {
    const { pdfjsLib, paginas, pdfDestroy, taskDestroy } = criarPdfMock([
      { items: [{ str: '1. ANA CLARA MENDES', transform: [1, 0, 0, 1, 10, 700] }] },
      { items: [] }, // Somente esta página vai para OCR local
      { items: [{ str: '3. CARLOS EDUARDO DIAS', transform: [1, 0, 0, 1, 10, 700] }] },
    ]);
    const canvases = [];
    const recognize = vi.fn().mockResolvedValue({
      data: { text: '2. BRUNO OLIVEIRA SANTOS' },
    });
    const terminate = vi.fn().mockResolvedValue(undefined);
    const criarWorker = vi.fn().mockResolvedValue({ recognize, terminate });

    const res = await extrairTextoPdfPorPaginaLocal(criarArquivoFalso('misto.pdf'), {
      carregarPdfjs: async () => pdfjsLib,
      criarWorkerOCR: criarWorker,
      criarCanvas: criarMockCanvas(canvases),
    });

    expect(res.abortado).toBe(false);
    expect(res.paginasProcessadas).toBe(3);
    expect(res.paginasOCR).toBe(1);
    expect(res.texto).toBe(
      '1. ANA CLARA MENDES\n2. BRUNO OLIVEIRA SANTOS\n3. CARLOS EDUARDO DIAS',
    );
    expect(criarWorker).toHaveBeenCalledTimes(1);
    expect(recognize).toHaveBeenCalledTimes(1);
    expect(paginas[0].render).not.toHaveBeenCalled();
    expect(paginas[1].render).toHaveBeenCalledTimes(1);
    expect(paginas[2].render).not.toHaveBeenCalled();
    expect(canvases[0].width).toBe(0);
    expect(canvases[0].height).toBe(0);
    expect(terminate).toHaveBeenCalledTimes(1);
    expect(pdfDestroy).toHaveBeenCalledTimes(1);
    expect(taskDestroy).toHaveBeenCalledTimes(1);
  });

  it('rejeita PDF com mais de 10 páginas escaneadas antes da 11ª renderização/OCR e valida limites de tamanho', async () => {
    await expect(
      extrairTextoImagemLocalOCR(
        criarArquivoFalso('enorme.png', 7 * 1024 * 1024 + 1, 'image/png'),
      ),
    ).rejects.toThrow(/7 MB/);

    const paginas11 = Array.from({ length: 11 }, () => ({ items: [] }));
    const { pdfjsLib, pdfDestroy } = criarPdfMock(paginas11);
    const recognize = vi.fn().mockResolvedValue({ data: { text: 'ALUNO X' } });
    const terminate = vi.fn().mockResolvedValue(undefined);

    await expect(
      extrairTextoPdfPorPaginaLocal(criarArquivoFalso('11-escaneadas.pdf'), {
        carregarPdfjs: async () => pdfjsLib,
        criarWorkerOCR: async () => ({ recognize, terminate }),
        criarCanvas: criarMockCanvas(),
      }),
    ).rejects.toThrow(/10 páginas/i);

    expect(recognize).toHaveBeenCalledTimes(10);
    expect(terminate).toHaveBeenCalledTimes(1);
    expect(pdfDestroy).toHaveBeenCalledTimes(1);
  });

  it('interrompe imediatamente entre páginas sem rerender e ao abortar AbortSignal, encerrando worker/PDF', async () => {
    const paginas3 = Array.from({ length: 3 }, () => ({ items: [] }));
    const { pdfjsLib, pdfDestroy, taskDestroy } = criarPdfMock(paginas3);
    let continuar = true;
    const recognize = vi.fn().mockImplementation(async () => {
      continuar = false;
      return { data: { text: '1. ALUNO PAG 1' } };
    });
    const terminate = vi.fn().mockResolvedValue(undefined);

    const res = await extrairTextoPdfPorPaginaLocal(criarArquivoFalso('3-pags.pdf'), {
      carregarPdfjs: async () => pdfjsLib,
      criarWorkerOCR: async () => ({ recognize, terminate }),
      criarCanvas: criarMockCanvas(),
      validarContinuacao: () => continuar,
    });

    expect(res.abortado).toBe(true);
    expect(recognize).toHaveBeenCalledTimes(1);
    expect(terminate).toHaveBeenCalledTimes(1);
    expect(pdfDestroy).toHaveBeenCalledTimes(1);
    expect(taskDestroy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();

    const ac = new AbortController();
    const { pdfjsLib: pdfAb } = criarPdfMock([{ items: [] }, { items: [] }]);
    const termAb = vi.fn().mockResolvedValue(undefined);
    const recAb = vi.fn().mockImplementation(async () => {
      ac.abort();
      return { data: { text: 'PAG 1' } };
    });

    const resAbort = await extrairTextoPdfPorPaginaLocal(
      criarArquivoFalso('abort.pdf'),
      {
        signal: ac.signal,
        carregarPdfjs: async () => pdfAb,
        criarWorkerOCR: async () => ({ recognize: recAb, terminate: termAb }),
        criarCanvas: criarMockCanvas(),
      },
    );
    expect(resAbort.abortado).toBe(true);
    expect(recAb).toHaveBeenCalledTimes(1);
    expect(termAb).toHaveBeenCalledTimes(1);
  });

  it('falha no OCR local de imagem encerra worker sem chamar rede/IA nem vazar PII no erro', async () => {
    const terminate = vi.fn().mockResolvedValue(undefined);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const arquivo = criarArquivoFalso('JOAO_PEDRO_SECRETO.png', 200, 'image/png');

    await expect(
      extrairTextoImagemLocalOCR(arquivo, {
        criarWorkerOCR: async () => ({
          recognize: vi.fn().mockRejectedValue(new Error('WASM indisponível')),
          terminate,
        }),
      }),
    ).rejects.toThrow(/Não foi possível ler a imagem localmente/);

    expect(terminate).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('JOAO_PEDRO_SECRETO');
  });

  it('serviço importarAlunosLocalmente roteia XLSX para importXlsx e PDF/imagem para leitor local sem fetch', async () => {
    const importarPlanilha = vi.fn().mockResolvedValue([
      { nome: 'ANA CLARA', dataNascimento: '1503' },
      { nome: 'BRUNO LIMA' },
    ]);

    const estadoXlsx = await importarAlunosLocalmente(
      criarArquivoFalso('alunos.xlsx', 300, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
      {
        origem: { contaSessao: 'firebase:u1', contaProp: null, turmaId: 't1' },
        nomesExistentes: ['BRUNO LIMA'],
        importarPlanilha,
      },
    );

    expect(estadoXlsx.abortado).toBe(false);
    expect(importarPlanilha).toHaveBeenCalledTimes(1);
    expect(estadoXlsx.revisao.confirmado).toBe(false);
    expect(estadoXlsx.revisao.fonte).toBe('planilha');
    expect(estadoXlsx.revisao.candidatos).toHaveLength(2);
    expect(estadoXlsx.revisao.candidatos[0]).toMatchObject({
      nome: 'ANA CLARA',
      dataNascimento: '1503',
      status: 'novo',
      selecionado: true,
    });
    expect(estadoXlsx.revisao.candidatos[1]).toMatchObject({
      nome: 'BRUNO LIMA',
      status: 'ja_cadastrado',
      selecionado: false,
    });

    const estadoImg = await importarAlunosLocalmente(
      criarArquivoFalso('chamada.jpg', 300, 'image/jpeg'),
      {
        origem: { contaSessao: 'firebase:u1', contaProp: null, turmaId: 't1' },
        nomesExistentes: [],
        lerImagemOCR: async () => ({
          abortado: false,
          texto: 'ESCOLA MODELO\n1. CARLA BEATRIZ ROCHA 22/07/2012',
          paginasProcessadas: 1,
          paginasOCR: 1,
        }),
      },
    );

    expect(estadoImg.abortado).toBe(false);
    expect(estadoImg.revisao.fonte).toBe('imagem_ocr_local');
    expect(estadoImg.revisao.confirmado).toBe(false);
    expect(estadoImg.revisao.linhasDescartadas).toHaveLength(1);
    expect(estadoImg.revisao.candidatos).toHaveLength(1);
    expect(estadoImg.revisao.candidatos[0]).toMatchObject({
      nome: 'CARLA BEATRIZ ROCHA',
      dataNascimento: '2207',
      status: 'novo',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
