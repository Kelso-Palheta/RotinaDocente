// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  renderHook,
  waitFor,
  cleanup,
  act,
} from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  contaAtualIA: 'firebase:docente-b31-1',
  obterHeadersAutenticadosIA: vi.fn(),
  prepararArquivoLocalParaRevisao: vi.fn(),
  regerarBitmapAchatadoPagina: vi.fn(),
  liberarRecursosPreparacao: vi.fn(),
}));

vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => mocks.contaAtualIA,
}));

vi.mock('@/utils/aiHeaders', () => ({
  obterHeadersAutenticadosIA: mocks.obterHeadersAutenticadosIA,
}));

vi.mock('@/infraestrutura/documentos/preparacaoLocalArquivo', async () => {
  const dominio = await import('../../../frontend/src/dominio/ai/revisaoArquivoIA');
  return {
    prepararArquivoLocalParaRevisao: mocks.prepararArquivoLocalParaRevisao,
    regerarBitmapAchatadoPagina: mocks.regerarBitmapAchatadoPagina,
    liberarRecursosPreparacao: mocks.liberarRecursosPreparacao,
    exportarBitmapAchatado: vi.fn(),
    __dominio: dominio,
  };
});

import {
  criarSessaoRevisaoArquivo,
  definirConfirmacaoPagina,
} from '../../../frontend/src/dominio/ai/revisaoArquivoIA';
import { enviarPaginasRevisadasParaOCR } from '../../../frontend/src/aplicacao/ai/orquestradorOCRRevisado';
import { useRevisaoArquivoOCR } from '../../../frontend/src/hooks/ai/useRevisaoArquivoOCR';

function criarPrepVisual(sufixo = '1', numPaginas = 2) {
  const paginas = Array.from({ length: numPaginas }, (_, idx) => ({
    id: `pag-${idx + 1}`,
    numeroPagina: idx + 1,
    tipo: 'visual',
    larguraNatural: 800,
    alturaNatural: 1000,
    mediaTypeSaida: 'image/jpeg',
    bitmapAchatadoBase64: `FLAT_P${idx + 1}_${sufixo}`,
    bitmapAchatadoPreviewUrl: `data:image/jpeg;base64,FLAT_P${idx + 1}_${sufixo}`,
    previewOriginalUrl: `data:image/jpeg;base64,FLAT_P${idx + 1}_${sufixo}`,
  }));

  const sessao = criarSessaoRevisaoArquivo({
    nomeExibicaoLocal: `material-${sufixo}.pdf`,
    tipoOrigem: 'pdf',
    finalidade: 'documento',
    paginas,
  });

  return {
    tipoResultado: 'requer_revisao_visual',
    sessao,
    contextoLocal: {
      fontesPorPaginaId: new Map(paginas.map((p) => [p.id, { width: 800, height: 1000 }])),
      urlsObjeto: new Set(),
      revogadores: new Set(),
    },
  };
}

function criarSessaoConfirmada(numPaginas = 2, sufixo = 'ORQ') {
  let sessao = criarPrepVisual(sufixo, numPaginas).sessao;
  for (const pag of sessao.paginas) {
    sessao = definirConfirmacaoPagina(sessao, pag.id, true);
  }
  return sessao;
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('IA-03 B3.1 — Correções de isolamento entre contas e páginas no OCR', () => {
  let fetchMock;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.contaAtualIA = 'firebase:docente-b31-1';
    mocks.obterHeadersAutenticadosIA.mockResolvedValue({
      authorization: 'Bearer token-b31',
      'x-user-ai-auth-provider': 'firebase',
      'x-user-ai-provider': 'gemini',
      'x-user-ai-key': 'chave-b31',
    });
    fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: 'Texto extraído com sucesso.' }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    mocks.contaAtualIA = null;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function prepararConfirmado(hookProps = {}, numPaginas = 2, sufixo = 'A') {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisual(sufixo, numPaginas),
    );
    const view = renderHook((props) => useRevisaoArquivoOCR(props), {
      initialProps: hookProps,
    });
    await act(async () => {
      await view.result.current.prepararArquivo(
        new File(['pdf'], `doc-${sufixo}.pdf`, { type: 'application/pdf' }),
      );
    });
    act(() => {
      for (let i = 1; i <= numPaginas; i += 1) {
        view.result.current.propsPainel?.onAlternarConfirmacaoPagina(`pag-${i}`, true);
      }
    });
    return view;
  }

  it('contaId explícita não mascara troca da sessão central antes da confirmação (sem rerender)', async () => {
    const view = await prepararConfirmado({ contaId: 'docente-b31-1' }, 2, 'PROP');

    // Troca a sessão central mantendo prop contaId sem rerender
    mocks.contaAtualIA = 'firebase:docente-b31-2';

    await act(async () => {
      const res = await view.result.current.confirmarOCR();
      expect(res.cancelado).toBe(true);
    });

    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('namespaces Firebase e Django distintos com mesmo UID e divergência inicial falham fechado', async () => {
    // 1. Mudança de namespace firebase:42 -> django:42 entre preparação e confirmação sem rerender
    mocks.contaAtualIA = 'firebase:42';
    const viewNs = await prepararConfirmado({ contaId: '42' }, 2, 'NS1');
    mocks.contaAtualIA = 'django:42';

    await act(async () => {
      const res = await viewNs.result.current.confirmarOCR();
      expect(res.cancelado).toBe(true);
    });
    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();

    // 2. Divergência inicial contaId="django:42" com sessão central "firebase:42" falha fechado
    mocks.contaAtualIA = 'firebase:42';
    const viewDiv = await prepararConfirmado({ contaId: 'django:42' }, 1, 'DIV');
    await act(async () => {
      const res = await viewDiv.result.current.confirmarOCR();
      expect(res.cancelado).toBe(true);
    });
    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ausência de identidade na preparação ou na confirmação falha fechado mesmo com contaId explícita', async () => {
    // Caso 1: preparado sem sessão autenticada (pré-login), depois login na conta A
    mocks.contaAtualIA = null;
    const viewPreLogin = await prepararConfirmado({ contaId: 'docente-b31-1' }, 1, 'SEM_ID');
    mocks.contaAtualIA = 'firebase:docente-b31-1';

    await act(async () => {
      const res = await viewPreLogin.result.current.confirmarOCR();
      expect(res.cancelado).toBe(true);
    });
    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();

    // Caso 2: preparado autenticado na conta A, depois logout (sessão vira null) sem rerender
    mocks.contaAtualIA = 'firebase:docente-b31-1';
    const viewLogout = await prepararConfirmado({ contaId: 'docente-b31-1' }, 1, 'LOGOUT');
    mocks.contaAtualIA = null;

    await act(async () => {
      const res = await viewLogout.result.current.confirmarOCR();
      expect(res.cancelado).toBe(true);
    });
    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('troca de conta durante await de credenciais interrompe antes da primeira página', async () => {
    const view = await prepararConfirmado({}, 2, 'CRED');
    const dHeaders = deferred();
    mocks.obterHeadersAutenticadosIA.mockReturnValueOnce(dHeaders.promise);

    let operacao;
    act(() => {
      operacao = view.result.current.confirmarOCR();
    });
    await waitFor(() => expect(mocks.obterHeadersAutenticadosIA).toHaveBeenCalledTimes(1));

    mocks.contaAtualIA = 'firebase:docente-b31-2';
    await act(async () => {
      dHeaders.resolve({
        authorization: 'Bearer token-antigo',
        'x-user-ai-auth-provider': 'firebase',
        'x-user-ai-provider': 'gemini',
        'x-user-ai-key': 'chave-antiga',
      });
      const res = await operacao;
      expect(res.cancelado).toBe(true);
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('troca de namespace ou invalidação de alvo entre páginas de PDF de 3 páginas impede páginas 2 e 3', async () => {
    // 1. Troca firebase:42 -> django:42 durante página 1 impede páginas 2 e 3
    mocks.contaAtualIA = 'firebase:42';
    const viewNs = await prepararConfirmado({}, 3, 'MP_NS');
    const p1 = deferred();
    fetchMock.mockReturnValueOnce(p1.promise);

    let op1;
    act(() => {
      op1 = viewNs.result.current.confirmarOCR();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    mocks.contaAtualIA = 'django:42';
    await act(async () => {
      p1.resolve(new Response(JSON.stringify({ text: 'Página 1' }), { status: 200 }));
      const res = await op1;
      expect(res.cancelado).toBe(true);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 2. validarAlvoAtivo falsy após página 1 impede página 2 e 3
    mocks.contaAtualIA = 'firebase:42';
    fetchMock.mockClear();
    const viewAlvo = await prepararConfirmado({}, 3, 'MP_ALVO');
    let alvoAtivo = true;
    const p1Alvo = deferred();
    fetchMock.mockReturnValueOnce(p1Alvo.promise);

    let op2;
    act(() => {
      op2 = viewAlvo.result.current.confirmarOCR({
        validarAlvoAtivo: () => alvoAtivo,
      });
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    alvoAtivo = false;
    await act(async () => {
      p1Alvo.resolve(new Response(JSON.stringify({ text: 'Página 1' }), { status: 200 }));
      const res = await op2;
      expect(res.cancelado).toBe(true);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('cancelamento e nova operação em outra conta impedem resposta antiga de liberar trava mais nova', async () => {
    const view = await prepararConfirmado({}, 2, 'CONC1');
    const pOp1 = deferred();
    fetchMock.mockReturnValueOnce(pOp1.promise);

    let op1;
    act(() => {
      op1 = view.result.current.confirmarOCR();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(view.result.current.enviandoOCR).toBe(true);

    // Cancela explicitamente e inicia nova sessão na conta B
    act(() => {
      view.result.current.limpar();
    });
    mocks.contaAtualIA = 'firebase:docente-b31-2';
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(criarPrepVisual('CONC2', 1));
    await act(async () => {
      await view.result.current.prepararArquivo(
        new File(['pdf'], 'doc2.pdf', { type: 'application/pdf' }),
      );
    });
    act(() => {
      view.result.current.propsPainel?.onAlternarConfirmacaoPagina('pag-1', true);
    });

    const pOp2 = deferred();
    fetchMock.mockReturnValueOnce(pOp2.promise);
    const onConcluidoOp2 = vi.fn();

    let op2;
    act(() => {
      op2 = view.result.current.confirmarOCR({ onConcluido: onConcluidoOp2 });
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(view.result.current.enviandoOCR).toBe(true);

    // Resposta tardia de op1 não destrava enviandoOCR de op2 nem dispara nova página
    await act(async () => {
      pOp1.resolve(new Response(JSON.stringify({ text: 'OBSOLETO_OP1' }), { status: 200 }));
      const res1 = await op1;
      expect(res1.cancelado).toBe(true);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(view.result.current.enviandoOCR).toBe(true);
    expect(onConcluidoOp2).not.toHaveBeenCalled();

    // Conclui op2 normalmente
    await act(async () => {
      pOp2.resolve(new Response(JSON.stringify({ text: 'TEXTO_CONTA_2' }), { status: 200 }));
      const res2 = await op2;
      expect(res2.concluido).toBe(true);
      expect(res2.textoFinal).toBe('TEXTO_CONTA_2');
    });
    expect(onConcluidoOp2).toHaveBeenCalledWith(
      expect.objectContaining({ textoFinal: 'TEXTO_CONTA_2' }),
    );
  });

  it('orquestrador: validarContinuacao interrompe antes e depois de credenciais/fetch sem quebrar uso legado B2.2', async () => {
    const sessao = criarSessaoConfirmada(3, 'ORQ3');

    // 1. Invalidação antes mesmo de obterHeaders -> 0 obterHeaders e 0 fetchFn
    const obterHeaders = vi.fn().mockResolvedValue({ 'X-AI-Key': 'k' });
    const fetchSpy = vi.fn();
    const resAntes = await enviarPaginasRevisadasParaOCR(sessao, {
      obterHeaders,
      fetchFn: fetchSpy,
      validarContinuacao: () => false,
    });
    expect(resAntes.abortado).toBe(true);
    expect(obterHeaders).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();

    // 2. Invalidação após await fetchFn da página 1 -> interrompe antes de página 2 e 3
    let valido = true;
    const fetch2 = vi.fn().mockImplementation(async () => {
      valido = false;
      return new Response(JSON.stringify({ text: 'Pag 1' }), { status: 200 });
    });
    const resEntre = await enviarPaginasRevisadasParaOCR(sessao, {
      obterHeaders,
      fetchFn: fetch2,
      validarContinuacao: () => valido,
    });
    expect(resEntre.abortado).toBe(true);
    expect(resEntre.concluido).toBe(false);
    expect(fetch2).toHaveBeenCalledTimes(1);

    // 3. Uso legado B2.2 (sem validarContinuacao) continua funcionando normalmente
    const fetchLegacy = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ text: 'P1' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ text: 'P2' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ text: 'P3' }), { status: 200 }));
    const resLegacy = await enviarPaginasRevisadasParaOCR(sessao, {
      obterHeaders,
      fetchFn: fetchLegacy,
    });
    expect(resLegacy.concluido).toBe(true);
    expect(resLegacy.textoFinal).toBe('P1\n\nP2\n\nP3');
    expect(fetchLegacy).toHaveBeenCalledTimes(3);
  });
});
