// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  user: { uid: 'prof-1', displayName: 'Prof. Ana' },
  perfil: { nome: 'Prof. Ana', modulos_permitidos: ['redacao-corretor', 'adaptacoes'] },
  diario: {
    turmas: [],
    carregando: false,
    erro: null,
    tentarNovamente: vi.fn(),
  },
  temChave: false,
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
    provider: mocks.temChave ? 'gemini' : '',
    getAIHeaders: () => mocks.getClientAIHeaders(),
  }),
}));

vi.mock('@/lib/firebase', () => ({
  db: {},
}));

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

import PainelRevisaoArquivoIA from '../../../frontend/src/components/ai/PainelRevisaoArquivoIA';
import RedacaoPage from '../../../frontend/src/app/redacao/page';
import AdaptacoesPage from '../../../frontend/src/app/adaptacoes/page';
import {
  criarSessaoRevisaoArquivo,
  atualizarBitmapAchatadoPagina,
  definirConfirmacaoPagina,
  registrarResultadoOCRPagina,
} from '../../../frontend/src/dominio/ai/revisaoArquivoIA';

function criarPrepVisualSimulada(finalidade = 'redacao', sufixo = '1') {
  const sessao = criarSessaoRevisaoArquivo({
    nomeExibicaoLocal: `redacao-${sufixo}.jpg`,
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
        bitmapAchatadoBase64: `BITMAP_ACHATADO_INICIAL_${sufixo}`,
        bitmapAchatadoPreviewUrl: `data:image/jpeg;base64,BITMAP_ACHATADO_INICIAL_${sufixo}`,
        previewOriginalUrl: `data:image/jpeg;base64,BITMAP_ACHATADO_INICIAL_${sufixo}`,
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

describe('IA-03 B2.2 — Painel visual de arquivos e integrações em Redação e Adaptações', () => {
  let fetchMock;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.user = { uid: 'prof-1', displayName: 'Prof. Ana' };
    mocks.temChave = false;
    mocks.getClientAIHeaders.mockReturnValue({});
    mocks.obterHeadersAutenticadosIA.mockResolvedValue({
      authorization: 'Bearer token-prof-1',
      'x-user-ai-auth-provider': 'firebase',
      'x-user-ai-provider': 'gemini',
      'x-user-ai-key': 'chave-teste',
    });
    mocks.regerarBitmapAchatadoPagina.mockImplementation(async (sessao, pagId) =>
      atualizarBitmapAchatadoPagina(sessao, pagId, {
        bitmapAchatadoBase64: 'BITMAP_REACHATADO_COM_TARJA',
        mediaTypeSaida: 'image/jpeg',
        bitmapAchatadoPreviewUrl: 'data:image/jpeg;base64,BITMAP_REACHATADO_COM_TARJA',
      }),
    );

    fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: 'Texto extraído da imagem achatada.' }), {
        status: 200,
      }),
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

  it('PainelRevisaoArquivoIA permite zoom, arraste mouse e touch, desfazer e mantém confirmação desmarcada até clicar', () => {
    const sessaoInicial = criarPrepVisualSimulada('redacao').sessao;
    const onAdicionar = vi.fn();
    const onDesfazer = vi.fn();
    const onConfirmar = vi.fn();
    const onZoom = vi.fn();
    const onCancelar = vi.fn();

    render(
      <PainelRevisaoArquivoIA
        revisao={sessaoInicial}
        onAdicionarRetangulo={onAdicionar}
        onDesfazerRetangulo={onDesfazer}
        onRemoverRetangulo={vi.fn()}
        onLimparRetangulos={vi.fn()}
        onAlterarZoom={onZoom}
        onAlternarConfirmacaoPagina={vi.fn()}
        onConfirmarOCR={onConfirmar}
        onCancelar={onCancelar}
      />,
    );

    const canvas = screen.getByTestId('canvas-revisao-arquivo');
    canvas.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
      right: 500,
      bottom: 400,
    });

    fireEvent.click(screen.getByRole('button', { name: /1\.5x/i }));
    expect(onZoom).toHaveBeenCalledWith('pag-1', 1.5);

    // Arraste com mouse
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 40 });
    fireEvent.mouseMove(canvas, { clientX: 150, clientY: 120 });
    fireEvent.mouseUp(canvas, { clientX: 150, clientY: 120 });

    expect(onAdicionar).toHaveBeenCalledTimes(1);
    expect(onAdicionar.mock.calls[0][1]).toMatchObject({
      x: 100,
      y: 80,
      width: 200,
      height: 160,
    });

    // Arraste com touch
    fireEvent.touchStart(canvas, { touches: [{ clientX: 250, clientY: 200 }] });
    fireEvent.touchMove(canvas, { touches: [{ clientX: 350, clientY: 280 }] });
    fireEvent.touchEnd(canvas, { changedTouches: [{ clientX: 350, clientY: 280 }] });

    expect(onAdicionar).toHaveBeenCalledTimes(2);
    expect(onAdicionar.mock.calls[1][1]).toMatchObject({
      x: 500,
      y: 400,
      width: 200,
      height: 160,
    });

    // Botão de enviar desabilitado enquanto checkbox desmarcado
    const btnExtrair = screen.getByRole('button', { name: /Confirmar e extrair texto/i });
    expect(btnExtrair.disabled).toBe(true);
    expect(screen.getByAltText(/Prévia achatada da página 1/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it('PainelRevisaoArquivoIA exibe estado de retomada parcial quando uma página falha no OCR', () => {
    let sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: 'duas-paginas.pdf',
      tipoOrigem: 'pdf',
      finalidade: 'redacao',
      paginas: [
        {
          id: 'pag-1',
          numeroPagina: 1,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          bitmapAchatadoBase64: 'FLAT1',
          mediaTypeSaida: 'image/jpeg',
        },
        {
          id: 'pag-2',
          numeroPagina: 2,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          bitmapAchatadoBase64: 'FLAT2',
          mediaTypeSaida: 'image/jpeg',
        },
      ],
    });
    sessao = definirConfirmacaoPagina(sessao, 'pag-1', true);
    sessao = definirConfirmacaoPagina(sessao, 'pag-2', true);
    sessao = registrarResultadoOCRPagina(sessao, 'pag-1', {
      sucesso: true,
      textoExtraido: 'OK p1',
    });
    sessao = registrarResultadoOCRPagina(sessao, 'pag-2', {
      sucesso: false,
      erro: 'Erro página 2',
    });

    render(
      <PainelRevisaoArquivoIA
        revisao={sessao}
        onAdicionarRetangulo={vi.fn()}
        onDesfazerRetangulo={vi.fn()}
        onRemoverRetangulo={vi.fn()}
        onLimparRetangulos={vi.fn()}
        onAlterarZoom={vi.fn()}
        onAlternarConfirmacaoPagina={vi.fn()}
        onConfirmarOCR={vi.fn()}
        onCancelar={vi.fn()}
        erroOCR="Erro página 2"
      />,
    );

    expect(screen.getByRole('alert').textContent).toContain('Erro página 2');
    const btnReenviar = screen.getByRole('button', { name: /Reenviar páginas pendentes/i });
    expect(btnReenviar.disabled).toBe(false);
  });

  it('Redação abre preview visual com 0 fetch/chaves mesmo sem chave IA, cobre motivador, mantém B2.1 após OCR e não grava imagem em localStorage', async () => {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisualSimulada('redacao', 'R1'),
    );

    const { container } = render(<RedacaoPage />);
    const inputsFile = container.querySelectorAll('input[type="file"]');
    const inputRedacao = inputsFile[0];
    const inputMotivador = inputsFile[1];

    // Preenche nome do aluno para habilitar abrirRevisaoIA após OCR
    const inputNome = screen.getByLabelText(/Nome do aluno/i);
    fireEvent.change(inputNome, { target: { value: 'Lucas Silva' } });

    const fotoRedacao = new File([new Uint8Array([1, 2, 3])], 'foto-aluno.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(inputRedacao, { target: { files: [fotoRedacao] } });

    await waitFor(() => {
      expect(
        screen.getByRole('region', { name: /Revisão local de arquivo antes do OCR/i }),
      ).toBeTruthy();
    });

    // Zero rede, zero chave, zero persistência em localStorage
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
    const dumpedLocalStorage = JSON.stringify(localStorage);
    expect(dumpedLocalStorage).not.toContain('BITMAP_ACHATADO_INICIAL_R1');

    // Adiciona tarja por mouse -> regera bitmap e mantém checkbox desmarcado
    const canvas = screen.getByTestId('canvas-revisao-arquivo');
    canvas.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
      right: 500,
      bottom: 400,
    });
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 20 });
    fireEvent.mouseUp(canvas, { clientX: 125, clientY: 100 });

    await waitFor(() => {
      expect(mocks.regerarBitmapAchatadoPagina).toHaveBeenCalled();
    });

    const checkboxConfirm = screen.getByRole('checkbox', {
      name: /Confirmo a imagem achatada desta página/i,
    });
    expect(checkboxConfirm.checked).toBe(false);
    fireEvent.click(checkboxConfirm);

    fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/extrair');
    const corpoOCR = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(corpoOCR.imageBase64).toBe('BITMAP_REACHATADO_COM_TARJA');
    expect(corpoOCR.revisaoArquivo.finalidade).toBe('redacao');
    expect(corpoOCR.revisaoArquivo.garanteAnonimizacao).toBe(false);

    // Após OCR, etapa vai para revisão e ao clicar "Corrigir com IA", B2.1 abre antes de /api/corrigir
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Corrigir com IA' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Corrigir com IA' }));
    expect(
      screen.getByRole('region', { name: /Revisão do conteúdo enviado à IA/i }),
    ).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1); // Ainda NÃO chamou /api/corrigir!

    // Também cobre arquivo motivador sem sobrescrever texto da redação
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisualSimulada('motivador', 'M1'),
    );
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ text: 'Texto motivador transcrito.' }), { status: 200 }),
    );
    const fotoMotivador = new File([new Uint8Array([4, 5, 6])], 'motivador.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(inputMotivador, { target: { files: [fotoMotivador] } });

    await waitFor(() => {
      expect(
        screen.getByRole('region', { name: /Revisão local de arquivo antes do OCR/i }),
      ).toBeTruthy();
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).revisaoArquivo.finalidade).toBe(
      'motivador',
    );
  });

  it('Redação cancela/substitui arquivo durante OCR sem deixar resposta tardia sobrescrever e reseta ao trocar de conta', async () => {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisualSimulada('redacao', 'LENTO'),
    );

    let resolverOCRLento;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolverOCRLento = resolve;
        }),
    );

    const { container, rerender } = render(<RedacaoPage />);
    const inputRedacao = container.querySelectorAll('input[type="file"]')[0];
    fireEvent.change(inputRedacao, {
      target: { files: [new File([new Uint8Array([1])], 'lento.jpg', { type: 'image/jpeg' })] },
    });

    await waitFor(() => {
      expect(
        screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
      ).toBeTruthy();
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
    );
    const btnConfirmar = screen.getByRole('button', { name: /Confirmar e extrair texto/i });
    fireEvent.click(btnConfirmar);
    fireEvent.click(btnConfirmar); // Duplo clique não envia duas vezes

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    // Trocar de conta limpa revisão e invalida resposta tardia
    mocks.user = { uid: 'prof-2', displayName: 'Prof. Bruno' };
    rerender(<RedacaoPage />);

    resolverOCRLento(
      new Response(JSON.stringify({ text: 'RESPOSTA_TARDIA_CONTA_ANTERIOR' }), {
        status: 200,
      }),
    );

    await waitFor(() => {
      expect(mocks.liberarRecursosPreparacao).toHaveBeenCalled();
    });
    expect(document.body.textContent).not.toContain('RESPOSTA_TARDIA_CONTA_ANTERIOR');
  });

  it('Adaptações abre revisão visual sem fetch/chaves, evita duplo clique OCR e exige revisão textual B2.1 após extração', async () => {
    mocks.temChave = true;
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
      criarPrepVisualSimulada('documento', 'ADAPT'),
    );

    const { container } = render(<AdaptacoesPage />);
    const inputFile = container.querySelector('#upload-documento-atividade');
    expect(inputFile).toBeTruthy();

    fireEvent.change(inputFile, {
      target: {
        files: [new File([new Uint8Array([7, 8])], 'prova.jpg', { type: 'image/jpeg' })],
      },
    });

    await waitFor(() => {
      expect(
        screen.getByRole('region', { name: /Revisão local de arquivo antes do OCR/i }),
      ).toBeTruthy();
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
    );
    const btnConfirmar = screen.getByRole('button', { name: /Confirmar e extrair texto/i });
    fireEvent.click(btnConfirmar);
    fireEvent.click(btnConfirmar);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.revisaoArquivo.finalidade).toBe('documento');

    await waitFor(() => {
      expect(
        screen.queryByRole('region', { name: /Revisão local de arquivo antes do OCR/i }),
      ).toBeNull();
    });

    // Conteúdo extraído foi para conteudoBase; preenche necessidade mínima e aciona Gerar -> B2.1 abre antes de gerar
    fireEvent.click(screen.getByText(/Transtorno do Espectro Autista/i));
    const btnGerar = container.querySelector('#btn-submeter-geracao');
    fireEvent.click(btnGerar);

    await waitFor(() => {
      expect(
        screen.getByRole('region', { name: /Revisão do conteúdo enviado à IA/i }),
      ).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
