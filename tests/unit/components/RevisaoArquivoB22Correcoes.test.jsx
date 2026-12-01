// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  user: { uid: 'prof-1', displayName: 'Prof. Ana' },
  perfil: { nome: 'Prof. Ana', modulos_permitidos: ['redacao-corretor', 'adaptacoes'] },
  diario: {
    turmas: [],
    carregando: false,
    erro: null,
    tentarNovamente: vi.fn(),
  },
  temChave: true,
  obterHeadersAutenticadosIA: vi.fn(),
  getClientAIHeaders: vi.fn(),
  prepararArquivoLocalParaRevisao: vi.fn(),
  regerarBitmapAchatadoPagina: vi.fn(),
  liberarRecursosPreparacao: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({
    user: mocks.user,
    perfil: mocks.perfil,
    loading: false,
    logout: vi.fn(),
  }),
  useOptionalAuth: () => ({ user: mocks.user }),
}));

vi.mock('@/hooks/diario/usePersistenciaDiario', () => ({
  usePersistenciaDiario: () => mocks.diario,
}));

vi.mock('@/hooks/useAIConfig', () => ({
  useAIConfig: () => ({
    temChave: mocks.temChave,
    provider: 'gemini',
    getAIHeaders: () => mocks.getClientAIHeaders(),
  }),
}));

vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(() => ({ id: 'doc-1' })),
  setDoc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  getDocs: vi.fn(async () => ({ docs: [] })),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  serverTimestamp: vi.fn(),
}));

vi.mock('@/infraestrutura/alunos/registroCliente', () => ({
  resolverAcessoAluno: vi.fn(),
}));

vi.mock('@/lib/redacao/repositorio', () => ({
  salvarRedacao: vi.fn(async (_uid, id, data) => ({ ...data, id, revision: 1 })),
}));

vi.mock('@/lib/redacao/renderFeedback', () => ({
  renderFeedbackText: (txt) => <div>{txt}</div>,
}));

vi.mock('@/lib/redacao/pdf-generator', () => ({
  generatePDF: vi.fn(),
}));

vi.mock('@/components/redacao/NavegacaoRedacao', () => ({
  NavegacaoRedacao: ({ onNova }) => (
    <nav>
      <button type="button" onClick={onNova}>
        Nova redação mock
      </button>
    </nav>
  ),
}));

vi.mock('@/components/redacao/RevisaoRedacao', () => ({
  default: () => <div>RevisaoRedacao Mock</div>,
}));

vi.mock('@/components/adaptacoes/VisualizadorAtividadeAdaptada', () => ({
  VisualizadorAtividadeAdaptada: () => <div>Visualizador Mock</div>,
}));

vi.mock('@/components/adaptacoes/PainelBancoQuestoes', () => ({
  PainelBancoQuestoes: () => null,
}));

vi.mock('@/components/adaptacoes/PainelMontadorProvas', () => ({
  PainelMontadorProvas: () => null,
}));

vi.mock('@/components/adaptacoes/ModalAlunoPEI', () => ({
  ModalAlunoPEI: () => null,
}));

vi.mock('@/components/adaptacoes/ModalBancoAtividades', () => ({
  ModalBancoAtividades: () => null,
}));

vi.mock('@/components/adaptacoes/ModalImportarAtividadeTurma', () => ({
  ModalImportarAtividadeTurma: () => null,
}));

vi.mock('@/components/ai/ModalConectarIA', () => ({
  ModalConectarIA: () => null,
}));

vi.mock('@/infraestrutura/adaptacoes/AlunoAdaptadoRepository', () => ({
  AlunoAdaptadoRepository: class {
    async listarAlunos() {
      return [];
    }
  },
}));

vi.mock('@/infraestrutura/adaptacoes/AtividadeAdaptadaRepository', () => ({
  AtividadeAdaptadaRepository: class {
    async listarAtividades() {
      return [];
    }
  },
}));

vi.mock('@/infraestrutura/adaptacoes/QuestaoAdaptadaRepository', () => ({
  QuestaoAdaptadaRepository: class {
    async listarQuestoes() {
      return [];
    }
  },
}));

vi.mock('@/infraestrutura/adaptacoes/ProvaAdaptadaRepository', () => ({
  ProvaAdaptadaRepository: class {
    async listarProvas() {
      return [];
    }
  },
}));

vi.mock('@/utils/aiHeaders', () => ({
  obterHeadersAutenticadosIA: mocks.obterHeadersAutenticadosIA,
  getClientAIHeaders: mocks.getClientAIHeaders,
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

import RedacaoPage from '../../../frontend/src/app/redacao/page';
import AdaptacoesPage from '../../../frontend/src/app/adaptacoes/page';
import {
  criarSessaoRevisaoArquivo,
  atualizarBitmapAchatadoPagina,
  construirPedidoOCRRevisado,
} from '../../../frontend/src/dominio/ai/revisaoArquivoIA';
import { criarHandlerExtrair } from '../../../frontend/src/infraestrutura/ai/handlerExtrairOCR';

function criarPrepVisual(finalidade = 'documento', sufixo = 'CORR') {
  const sessao = criarSessaoRevisaoArquivo({
    nomeExibicaoLocal: `arquivo-${sufixo}.jpg`,
    tipoOrigem: 'imagem',
    finalidade,
    paginas: [
      {
        id: 'pag-1',
        numeroPagina: 1,
        tipo: 'visual',
        larguraNatural: 1000,
        alturaNatural: 800,
        mediaTypeSaida: 'image/jpeg',
        bitmapAchatadoBase64: `BITMAP_INICIAL_${sufixo}`,
        bitmapAchatadoPreviewUrl: `data:image/jpeg;base64,BITMAP_INICIAL_${sufixo}`,
        previewOriginalUrl: `data:image/jpeg;base64,BITMAP_INICIAL_${sufixo}`,
      },
    ],
  });
  return {
    tipoResultado: 'requer_revisao_visual',
    sessao,
    contextoLocal: {
      fontesPorPaginaId: new Map([['pag-1', { width: 1000, height: 800 }]]),
      urlsObjeto: new Set(),
      revogadores: new Set(),
    },
  };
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

describe('IA-03 B2.2 Correções P1 e P2 — Regressões adicionais', () => {
  let fetchMock;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.user = { uid: 'prof-1', displayName: 'Prof. Ana' };
    mocks.temChave = true;
    mocks.getClientAIHeaders.mockReturnValue({});
    mocks.obterHeadersAutenticadosIA.mockResolvedValue({
      authorization: 'Bearer token-prof-1',
      'x-user-ai-auth-provider': 'firebase',
      'x-user-ai-provider': 'gemini',
      'x-user-ai-key': 'chave-teste',
    });

    fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: 'Texto extraído seguro.' }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('confirm', vi.fn(() => true));

    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      drawImage: vi.fn(),
      set fillStyle(_) {},
      set strokeStyle(_) {},
      set lineWidth(_) {},
      set globalAlpha(_) {},
    }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('P1 Adaptações: falha da tarja invalida confirmação imediatamente, preserva retângulo e exige recuperação explícita segura antes de liberar OCR', async () => {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisual('documento', 'ADAPT_ERR'),
    );
    mocks.regerarBitmapAchatadoPagina
      .mockRejectedValueOnce(new Error('Falha ao achatar cobertura em Adaptações'))
      .mockImplementationOnce(async (sessao, pagId) =>
        atualizarBitmapAchatadoPagina(sessao, pagId, {
          bitmapAchatadoBase64: 'BITMAP_RECUPERADO_ADAPT',
          mediaTypeSaida: 'image/jpeg',
          bitmapAchatadoPreviewUrl: 'data:image/jpeg;base64,BITMAP_RECUPERADO_ADAPT',
          revisaoEsperada: sessao.paginas[0].revisaoPagina,
        }),
      );

    const { container } = render(<AdaptacoesPage />);
    const input = container.querySelector('#upload-documento-atividade');
    fireEvent.change(input, {
      target: { files: [new File(['img'], 'prova.jpg', { type: 'image/jpeg' })] },
    });

    const checkbox = await screen.findByRole('checkbox', {
      name: /Confirmo a imagem achatada desta página/i,
    });
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);

    const canvas = screen.getByTestId('canvas-revisao-arquivo');
    canvas.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
      right: 500,
      bottom: 400,
    });
    fireEvent.mouseDown(canvas, { clientX: 20, clientY: 20 });
    fireEvent.mouseUp(canvas, { clientX: 120, clientY: 100 });

    // Invalidação imediata antes mesmo de resolver ou rejeitar
    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(true);

    await screen.findByText(/Falha ao achatar cobertura em Adaptações/i);
    expect(screen.getByText(/Cobertura 1:/i)).toBeTruthy();
    expect(screen.queryByAltText(/Prévia achatada da página 1/i)).toBeNull();
    expect(
      screen.getByRole('button', { name: /Confirmar e extrair texto/i }),
    ).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));
    expect(fetchMock).not.toHaveBeenCalled();

    // Recuperação explícita gera novo bitmap sem confirmar sozinho
    const btnRecuperar = screen.getByRole('button', {
      name: /Tentar gerar prévia achatada novamente/i,
    });
    fireEvent.click(btnRecuperar);

    const previaRecuperada = await screen.findByAltText(/Prévia achatada da página 1/i);
    expect(previaRecuperada.getAttribute('src')).toContain('BITMAP_RECUPERADO_ADAPT');
    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(false);

    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const enviado = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(enviado.imageBase64).toBe('BITMAP_RECUPERADO_ADAPT');
    expect(enviado.revisaoArquivo.quantidadeCoberturas).toBe(1);
  });

  it('P1 Redação: conclusão obsoleta de edição #1 não sobrescreve edição #2 com falha nem revalida OCR', async () => {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisual('redacao', 'RACE'),
    );
    const d1 = deferred();
    const d2 = deferred();
    mocks.regerarBitmapAchatadoPagina
      .mockReturnValueOnce(d1.promise)
      .mockReturnValueOnce(d2.promise);

    const { container } = render(<RedacaoPage />);
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['img'], 'redacao.jpg', { type: 'image/jpeg' })] },
    });

    const checkbox = await screen.findByRole('checkbox', {
      name: /Confirmo a imagem achatada desta página/i,
    });
    const canvas = screen.getByTestId('canvas-revisao-arquivo');
    canvas.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
      right: 500,
      bottom: 400,
    });

    // Edição #1 (fica pendente)
    fireEvent.mouseDown(canvas, { clientX: 20, clientY: 20 });
    fireEvent.mouseUp(canvas, { clientX: 100, clientY: 80 });
    // Edição #2 (sucessiva antes de #1 terminar)
    fireEvent.mouseDown(canvas, { clientX: 150, clientY: 120 });
    fireEvent.mouseUp(canvas, { clientX: 250, clientY: 200 });

    // Edição #2 falha primeiro
    await act(async () => {
      d2.reject(new Error('Falha na cobertura 2'));
      await d2.promise.catch(() => {});
    });
    await screen.findByText(/Falha na cobertura 2/i);

    // Edição #1 tenta concluir tardiamente com bitmap antigo — deve ser ignorada!
    await act(async () => {
      const sessao1Chamada = mocks.regerarBitmapAchatadoPagina.mock.calls[0][0];
      d1.resolve(
        atualizarBitmapAchatadoPagina(sessao1Chamada, 'pag-1', {
          bitmapAchatadoBase64: 'BITMAP_OBSOLETO_DA_EDICAO_1',
          mediaTypeSaida: 'image/jpeg',
          bitmapAchatadoPreviewUrl: 'data:image/jpeg;base64,BITMAP_OBSOLETO_DA_EDICAO_1',
        }),
      );
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(screen.getByText(/Cobertura 1:/i)).toBeTruthy();
    expect(screen.getByText(/Cobertura 2:/i)).toBeTruthy();
    expect(screen.queryByAltText(/Prévia achatada da página 1/i)).toBeNull();
    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(true);
    expect(
      screen.getByRole('button', { name: /Confirmar e extrair texto/i }),
    ).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('P1 Redação: troca de conta durante exportação em voo descarta conclusão obsoleta sem vazar para nova conta', async () => {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisual('redacao', 'CONTA'),
    );
    const d1 = deferred();
    mocks.regerarBitmapAchatadoPagina.mockReturnValueOnce(d1.promise);

    const { container, rerender } = render(<RedacaoPage />);
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['img'], 'redacao.jpg', { type: 'image/jpeg' })] },
    });

    await screen.findByTestId('canvas-revisao-arquivo');
    const canvas = screen.getByTestId('canvas-revisao-arquivo');
    canvas.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
      right: 500,
      bottom: 400,
    });

    fireEvent.mouseDown(canvas, { clientX: 20, clientY: 20 });
    fireEvent.mouseUp(canvas, { clientX: 120, clientY: 100 });

    mocks.user = { uid: 'prof-2', displayName: 'Prof. Carlos' };
    rerender(<RedacaoPage />);

    await act(async () => {
      d1.reject(new Error('Erro obsoleto da conta 1'));
      await d1.promise.catch(() => {});
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(document.body.textContent).not.toContain('Erro obsoleto da conta 1');
    expect(screen.queryByTestId('canvas-revisao-arquivo')).toBeNull();
  });

  it('P2 Handler: redação continua no modo próprio (3 args) enquanto motivador executa OCR em modo de documento preservando finalidade motivador no snapshot', async () => {
    const executarOCR = vi.fn(async () => 'Texto extraído');
    const handler = criarHandlerExtrair({
      exigirRevisaoArquivo: true,
      autenticarDocente: async () => ({ autenticado: true }),
      extrairConfigUsuario: () => ({ provider: 'gemini', apiKey: 'chave-teste' }),
      executarOCR,
    });

    const pedidoRedacao = construirPedidoOCRRevisado({
      imageBase64: 'QklUTUFQX1JFRA==',
      mediaType: 'image/jpeg',
      finalidade: 'redacao',
      numeroPagina: 1,
      totalPaginasVisao: 1,
      quantidadeCoberturas: 1,
      confirmadoPeloDocente: true,
    });
    const resRedacao = await handler(
      new Request('http://localhost/api/extrair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pedidoRedacao),
      }),
    );
    expect(resRedacao.status).toBe(200);
    expect(executarOCR).toHaveBeenNthCalledWith(
      1,
      pedidoRedacao.imageBase64,
      'image/jpeg',
      { provider: 'gemini', apiKey: 'chave-teste' },
    );

    const pedidoMotivador = construirPedidoOCRRevisado({
      imageBase64: 'QklUTUFQX01PVA==',
      mediaType: 'image/png',
      finalidade: 'motivador',
      numeroPagina: 1,
      totalPaginasVisao: 1,
      quantidadeCoberturas: 0,
      confirmadoPeloDocente: true,
    });
    const resMotivador = await handler(
      new Request('http://localhost/api/extrair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pedidoMotivador),
      }),
    );
    expect(resMotivador.status).toBe(200);
    expect(executarOCR).toHaveBeenNthCalledWith(
      2,
      pedidoMotivador.imageBase64,
      'image/png',
      { provider: 'gemini', apiKey: 'chave-teste' },
      { finalidade: 'documento' },
    );
  });
});
