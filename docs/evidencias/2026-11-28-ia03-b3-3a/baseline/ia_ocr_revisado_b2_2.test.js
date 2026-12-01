import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST as postExtrairPadrao } from '../../frontend/src/app/api/extrair/route';
import { criarHandlerExtrair } from '../../frontend/src/infraestrutura/ai/handlerExtrairOCR';
import { enviarPaginasRevisadasParaOCR } from '../../frontend/src/aplicacao/ai/orquestradorOCRRevisado';
import {
  construirPedidoOCRRevisado,
  criarSessaoRevisaoArquivo,
  definirConfirmacaoPagina,
} from '../../frontend/src/dominio/ai/revisaoArquivoIA';

const mocks = vi.hoisted(() => ({
  autenticarDocenteIA: vi.fn(),
  extractTextOnly: vi.fn(),
  extractUserAIConfigFromHeaders: vi.fn(),
}));

vi.mock('@/infraestrutura/ai/acessoDocenteIA', async () => {
  const { NextResponse } = await import('next/server');
  return {
    autenticarDocenteIA: mocks.autenticarDocenteIA,
    respostaJsonPrivadaIA: (data, status = 200) =>
      NextResponse.json(data, {
        status,
        headers: {
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      }),
  };
});

vi.mock('@/lib/redacao/ai-provider', () => ({
  extractTextOnly: mocks.extractTextOnly,
}));

vi.mock('@/lib/ai-provider-central', () => ({
  extractUserAIConfigFromHeaders: mocks.extractUserAIConfigFromHeaders,
}));

function criarRequisicaoJSON(body) {
  return new Request('http://localhost/api/extrair', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-AI-Provider': 'gemini',
      'X-AI-Key': 'fake-key-test',
    },
    body: JSON.stringify(body),
  });
}

describe('IA-03 B2.2 — Handler /api/extrair revisado e orquestrador incremental', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.autenticarDocenteIA.mockResolvedValue({ autenticado: true, uid: 'prof-1' });
    mocks.extractUserAIConfigFromHeaders.mockReturnValue({
      provider: 'gemini',
      apiKey: 'fake-key-test',
    });
    mocks.extractTextOnly.mockResolvedValue('Texto transcrito da imagem achatada.');
  });

  it('handler estrito exige autenticação (401) e rejeita payload sem revisaoArquivo (400) sem chamar extractTextOnly nem ecoar imagem', async () => {
    const handlerEstrito = criarHandlerExtrair({ exigirRevisaoArquivo: true });

    mocks.autenticarDocenteIA.mockResolvedValueOnce({
      autenticado: false,
      resposta: new Response(JSON.stringify({ error: 'Não autenticado' }), { status: 401 }),
    });
    const res401 = await handlerEstrito(criarRequisicaoJSON({ imageBase64: 'AAA' }));
    expect(res401.status).toBe(401);
    expect(mocks.extractTextOnly).not.toHaveBeenCalled();

    const segredoBase64 = 'BASE64_SENSIVEL_NAO_CONFIRMADO';
    const res400 = await handlerEstrito(
      criarRequisicaoJSON({
        imageBase64: segredoBase64,
        mediaType: 'image/jpeg',
        finalidade: 'redacao',
      }),
    );
    const json400 = await res400.json();
    expect(res400.status).toBe(400);
    expect(json400.requerRevisaoArquivo).toBe(true);
    expect(JSON.stringify(json400)).not.toContain(segredoBase64);
    expect(mocks.extractTextOnly).not.toHaveBeenCalled();
  });

  it('handler estrito rejeita adulteração de bitmap, MIME ou finalidade após confirmação e aceita bitmap íntegro', async () => {
    const handlerEstrito = criarHandlerExtrair({ exigirRevisaoArquivo: true });
    const bitmapAchatado = 'BITMAP_ACHATADO_VERIFICADO_999';
    const pedido = construirPedidoOCRRevisado({
      imageBase64: bitmapAchatado,
      mediaType: 'image/jpeg',
      finalidade: 'motivador',
      numeroPagina: 1,
      totalPaginasVisao: 1,
      quantidadeCoberturas: 2,
      confirmadoPeloDocente: true,
    });

    const adulteradoBitmap = await handlerEstrito(
      criarRequisicaoJSON({
        ...pedido,
        imageBase64: 'BITMAP_ORIGINAL_SEM_TARJAS',
      }),
    );
    expect(adulteradoBitmap.status).toBe(400);
    expect(mocks.extractTextOnly).not.toHaveBeenCalled();

    const adulteradaFinalidade = await handlerEstrito(
      criarRequisicaoJSON({
        ...pedido,
        finalidade: 'redacao',
      }),
    );
    expect(adulteradaFinalidade.status).toBe(400);
    expect(mocks.extractTextOnly).not.toHaveBeenCalled();

    const ok = await handlerEstrito(criarRequisicaoJSON(pedido));
    const jsonOk = await ok.json();
    expect(ok.status).toBe(200);
    expect(jsonOk.text).toBe('Texto transcrito da imagem achatada.');
    expect(mocks.extractTextOnly).toHaveBeenCalledTimes(1);
    expect(mocks.extractTextOnly.mock.calls[0][0]).toBe(bitmapAchatado);
  });

  it('POST padrão de /api/extrair mantém compatibilidade B3 sem revisaoArquivo, mas valida estritamente quando revisaoArquivo é enviado', async () => {
    const legadoB3 = await postExtrairPadrao(
      criarRequisicaoJSON({
        imageBase64: 'LEGADO_B3_BASE64',
        mediaType: 'image/jpeg',
        finalidade: 'documento',
      }),
    );
    expect(legadoB3.status).toBe(200);
    expect(mocks.extractTextOnly).toHaveBeenCalledTimes(1);

    mocks.extractTextOnly.mockClear();
    const pedido = construirPedidoOCRRevisado({
      imageBase64: 'B22_VALIDO',
      mediaType: 'image/png',
      finalidade: 'redacao',
      numeroPagina: 1,
      totalPaginasVisao: 1,
      quantidadeCoberturas: 1,
      confirmadoPeloDocente: true,
    });
    const b22Adulterado = await postExtrairPadrao(
      criarRequisicaoJSON({
        ...pedido,
        imageBase64: 'B22_TROCOU_DEPOIS',
      }),
    );
    expect(b22Adulterado.status).toBe(400);
    expect(mocks.extractTextOnly).not.toHaveBeenCalled();
  });

  it('orquestrador recusa envio sem confirmação por página, respeita AbortSignal e só reenvia páginas pendentes após erro parcial', async () => {
    const obterHeaders = vi.fn().mockResolvedValue({
      'X-AI-Provider': 'gemini',
      'X-AI-Key': 'chave-docente',
    });
    const fetchSpy = vi.fn();

    let sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: 'caderno.pdf',
      tipoOrigem: 'pdf',
      finalidade: 'redacao',
      paginas: [
        { id: 'pag-1', numeroPagina: 1, tipo: 'digital', textoDigital: 'Capa digital' },
        {
          id: 'pag-2',
          numeroPagina: 2,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          bitmapAchatadoBase64: 'PAG2_ACHATADO',
          mediaTypeSaida: 'image/jpeg',
        },
        { id: 'pag-3', numeroPagina: 3, tipo: 'digital', textoDigital: 'Nota curta' },
        {
          id: 'pag-4',
          numeroPagina: 4,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          bitmapAchatadoBase64: 'PAG4_ACHATADO',
          mediaTypeSaida: 'image/jpeg',
        },
      ],
    });

    // Sem confirmação -> bloqueia antes de obter headers ou fazer fetch
    await expect(
      enviarPaginasRevisadasParaOCR(sessao, {
        obterHeaders,
        fetchFn: fetchSpy,
        contaEsperada: 'prof-1',
      }),
    ).rejects.toThrow(/confirm/i);
    expect(obterHeaders).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();

    sessao = definirConfirmacaoPagina(sessao, 'pag-2', true);
    sessao = definirConfirmacaoPagina(sessao, 'pag-4', true);

    // Tentativa 1: pag-2 passa, pag-4 falha 500
    fetchSpy
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ text: 'Texto OCR página 2' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Erro temporário página 4' }), { status: 500 }),
      );

    const primeiraTentativa = await enviarPaginasRevisadasParaOCR(sessao, {
      obterHeaders,
      fetchFn: fetchSpy,
      contaEsperada: 'prof-1',
    });

    expect(primeiraTentativa.concluido).toBe(false);
    expect(primeiraTentativa.erro).toContain('Erro temporário página 4');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const corpo1 = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(corpo1.revisaoArquivo.garanteAnonimizacao).toBe(false);

    // Tentativa 2 (retry parcial): envia SOMENTE pag-4 (pag-2 já concluída é preservada)
    fetchSpy.mockClear();
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ text: 'Texto OCR página 4' }), { status: 200 }),
    );

    const segundaTentativa = await enviarPaginasRevisadasParaOCR(
      primeiraTentativa.sessaoAtualizada,
      {
        obterHeaders,
        fetchFn: fetchSpy,
        contaEsperada: 'prof-1',
      },
    );

    expect(segundaTentativa.concluido).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchSpy.mock.calls[0][1].body).imageBase64).toBe('PAG4_ACHATADO');
    expect(segundaTentativa.textoFinal).toBe(
      'Capa digital\n\nTexto OCR página 2\n\nNota curta\n\nTexto OCR página 4',
    );
  });

  it('orquestrador aborta antes de enviar nova requisição quando AbortSignal é acionado', async () => {
    const controller = new AbortController();
    controller.abort();
    const obterHeaders = vi.fn().mockRejectedValue(new DOMException('Abortado', 'AbortError'));
    const fetchSpy = vi.fn();

    let sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: 'foto.jpg',
      tipoOrigem: 'imagem',
      finalidade: 'redacao',
      paginas: [
        {
          id: 'pag-1',
          numeroPagina: 1,
          tipo: 'visual',
          larguraNatural: 600,
          alturaNatural: 800,
          bitmapAchatadoBase64: 'IMG_ACHATADA',
          mediaTypeSaida: 'image/jpeg',
        },
      ],
    });
    sessao = definirConfirmacaoPagina(sessao, 'pag-1', true);

    const res = await enviarPaginasRevisadasParaOCR(sessao, {
      signal: controller.signal,
      obterHeaders,
      fetchFn: fetchSpy,
    });

    expect(res.concluido).toBe(false);
    expect(res.abortado).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
