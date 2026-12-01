// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  prepararArquivoLocalParaRevisao,
  exportarBitmapAchatado,
  regerarBitmapAchatadoPagina,
  liberarRecursosPreparacao,
} from '../../frontend/src/infraestrutura/documentos/preparacaoLocalArquivo';
import {
  COR_COBERTURA_OPACA_PADRAO,
  adicionarRetanguloPagina,
} from '../../frontend/src/dominio/ai/revisaoArquivoIA';

describe('IA-03 B2.2 — Preparação local, renderização e achatamento sem chamadas externas', () => {
  const fetchSpy = vi.fn();
  const obterAuthSpy = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('extrai DOCX/TXT localmente via documentExtractor(allowImages:false) sem OCR nem rede', async () => {
    const extractTextFromDocument = vi.fn().mockResolvedValue('Texto local DOCX');
    const file = new File(['conteudo'], 'atividade.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    const res = await prepararArquivoLocalParaRevisao(file, {
      finalidade: 'documento',
      dependencias: { extractTextFromDocument },
    });

    expect(res.tipoResultado).toBe('texto_local');
    expect(res.textoLocal).toBe('Texto local DOCX');
    expect(extractTextFromDocument).toHaveBeenCalledWith(file, { allowImages: false });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(obterAuthSpy).not.toHaveBeenCalled();
  });

  it('trata PDF puramente digital mesmo com texto curto sem abrir revisão visual e destrói tarefa pdfjs', async () => {
    const destroySpy = vi.fn().mockResolvedValue(undefined);
    const getPage = vi.fn(async (num) => ({
      getTextContent: async () => ({
        items: [{ str: num === 1 ? 'Oi' : 'Fim' }],
      }),
    }));
    const getPdfjsLib = vi.fn().mockResolvedValue({
      getDocument: () => ({
        promise: Promise.resolve({ numPages: 2, getPage }),
        destroy: destroySpy,
      }),
    });

    const pdfFile = new File([new Uint8Array([37, 80, 68, 70])], 'curto.pdf', {
      type: 'application/pdf',
    });

    const res = await prepararArquivoLocalParaRevisao(pdfFile, {
      finalidade: 'redacao',
      dependencias: { getPdfjsLib },
    });

    expect(res.tipoResultado).toBe('texto_local');
    expect(res.textoLocal).toBe('Oi\n\nFim');
    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejeita PDF com mais de 10 páginas visuais ANTES de renderizar bitmaps e ainda chama destroy()', async () => {
    const destroySpy = vi.fn().mockResolvedValue(undefined);
    const renderSpy = vi.fn();
    const getPage = vi.fn(async () => ({
      getTextContent: async () => ({ items: [] }),
      getViewport: () => ({ width: 800, height: 1000 }),
      render: renderSpy,
    }));
    const getPdfjsLib = vi.fn().mockResolvedValue({
      getDocument: () => ({
        promise: Promise.resolve({ numPages: 11, getPage }),
        destroy: destroySpy,
      }),
    });

    const pdfFile = new File([new Uint8Array([37, 80, 68, 70])], 'grande.pdf', {
      type: 'application/pdf',
    });

    await expect(
      prepararArquivoLocalParaRevisao(pdfFile, {
        finalidade: 'redacao',
        dependencias: { getPdfjsLib },
      }),
    ).rejects.toThrow(/10/);

    expect(renderSpy).not.toHaveBeenCalled();
    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('preserva ordem mista digital+visual no PDF e libera todos os canvas ao cancelar', async () => {
    const destroySpy = vi.fn().mockResolvedValue(undefined);
    const canvasCriados = [];
    const criarCanvas = (w, h) => {
      const ctx = {
        fillStyle: '',
        globalAlpha: 1,
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      };
      const c = {
        width: w,
        height: h,
        getContext: vi.fn(() => ctx),
        toDataURL: vi.fn(() => 'data:image/jpeg;base64,PDF_PAG2_ACHATADO'),
      };
      canvasCriados.push(c);
      return c;
    };

    const getPage = vi.fn(async (num) => ({
      getTextContent: async () => ({
        items: num === 2 ? [] : [{ str: num === 1 ? 'Texto p1' : 'Texto curto p3' }],
      }),
      getViewport: ({ scale }) => ({ width: 600 * scale, height: 800 * scale }),
      render: () => ({ promise: Promise.resolve() }),
    }));
    const getPdfjsLib = vi.fn().mockResolvedValue({
      getDocument: () => ({
        promise: Promise.resolve({ numPages: 3, getPage }),
        destroy: destroySpy,
      }),
    });

    const pdfFile = new File([new Uint8Array([37, 80, 68, 70])], 'misto.pdf', {
      type: 'application/pdf',
    });

    const res = await prepararArquivoLocalParaRevisao(pdfFile, {
      finalidade: 'redacao',
      dependencias: { getPdfjsLib, criarCanvas },
    });

    expect(res.tipoResultado).toBe('requer_revisao_visual');
    expect(res.sessao.paginas.map((p) => p.tipo)).toEqual(['digital', 'visual', 'digital']);
    expect(res.sessao.paginas[1].confirmada).toBe(false);
    expect(res.sessao.paginas[1].bitmapAchatadoBase64).toBe('PDF_PAG2_ACHATADO');
    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();

    liberarRecursosPreparacao(res.contextoLocal);
    // Todos os canvases em memória têm dimensões zeradas na limpeza
    expect(canvasCriados.every((c) => c.width === 0 && c.height === 0)).toBe(true);
  });

  it('exporta bitmap achatado novo (mesmo com 0 retângulos), aplica retângulo opaco e falha fechado se canvas falhar', () => {
    const ops = [];
    const canvasDestino = {
      width: 0,
      height: 0,
      getContext: () => ({
        set fillStyle(v) {
          ops.push(['fillStyle', v]);
        },
        set globalAlpha(v) {
          ops.push(['globalAlpha', v]);
        },
        fillRect: (...args) => ops.push(['fillRect', ...args]),
        drawImage: (...args) => ops.push(['drawImage', args.length]),
      }),
      toDataURL: (mime = 'image/jpeg') => `data:${mime};base64,NOVO_BITMAP_LIMPO`,
    };

    const fonte = { width: 800, height: 600 };

    const semTarjas = exportarBitmapAchatado(fonte, [], {
      mimeType: 'image/jpeg',
      criarCanvas: () => canvasDestino,
    });
    expect(semTarjas.base64).toBe('NOVO_BITMAP_LIMPO');
    expect(semTarjas.mediaTypeSaida).toBe('image/jpeg');
    expect(canvasDestino.width).toBe(0);
    expect(canvasDestino.height).toBe(0);

    ops.length = 0;
    const comTarja = exportarBitmapAchatado(
      fonte,
      [{ id: 'r1', x: 10, y: 20, width: 100, height: 40, cor: COR_COBERTURA_OPACA_PADRAO }],
      { mimeType: 'image/png', criarCanvas: () => canvasDestino },
    );
    expect(comTarja.mediaTypeSaida).toBe('image/png');
    expect(ops).toContainEqual(['globalAlpha', 1]);
    expect(ops).toContainEqual(['fillStyle', COR_COBERTURA_OPACA_PADRAO]);
    expect(ops).toContainEqual(['fillRect', 10, 20, 100, 40]);

    // Fail-closed se getContext retornar null
    expect(() =>
      exportarBitmapAchatado(fonte, [], {
        criarCanvas: () => ({ width: 0, height: 0, getContext: () => null }),
      }),
    ).toThrow(/2d/i);
  });

  it('converte HEIC localmente, gera preview sem rede e regera bitmap após adicionar retângulo', async () => {
    const converterHeic = vi.fn().mockResolvedValue(
      new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }),
    );
    const fonteMock = { width: 1000, height: 1200, close: vi.fn() };
    const decodificarImagem = vi.fn().mockResolvedValue({
      fonte: fonteMock,
      larguraNatural: 1000,
      alturaNatural: 1200,
      revogar: vi.fn(),
    });
    let contador = 0;
    const criarCanvas = (w, h) => {
      const ctx = {
        fillStyle: '',
        globalAlpha: 1,
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      };
      return {
        width: w,
        height: h,
        getContext: () => ctx,
        toDataURL: () => `data:image/jpeg;base64,IMG_FLAT_${++contador}`,
      };
    };

    const heicFile = new File([new Uint8Array([9, 9, 9])], 'foto.HEIC', {
      type: '',
    });

    const prep = await prepararArquivoLocalParaRevisao(heicFile, {
      finalidade: 'motivador',
      dependencias: { converterHeic, decodificarImagem, criarCanvas },
    });

    expect(converterHeic).toHaveBeenCalledTimes(1);
    expect(prep.tipoResultado).toBe('requer_revisao_visual');
    expect(prep.sessao.paginas).toHaveLength(1);
    const pagId = prep.sessao.paginas[0].id;
    const digestInicial = prep.sessao.paginas[0].digestBitmapAchatado;

    const sessaoEditada = adicionarRetanguloPagina(prep.sessao, pagId, {
      id: 'c1',
      x: 50,
      y: 60,
      width: 200,
      height: 80,
    });
    expect(sessaoEditada.paginas[0].digestBitmapAchatado).toBe('');

    const sessaoReachatada = await regerarBitmapAchatadoPagina(
      sessaoEditada,
      pagId,
      prep.contextoLocal,
      { criarCanvas },
    );

    expect(sessaoReachatada.paginas[0].bitmapAchatadoBase64).toContain('IMG_FLAT_');
    expect(sessaoReachatada.paginas[0].digestBitmapAchatado).not.toBe(digestInicial);
    expect(sessaoReachatada.paginas[0].confirmada).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();

    liberarRecursosPreparacao(prep.contextoLocal);
    expect(fonteMock.close).toHaveBeenCalled();
  });
});
