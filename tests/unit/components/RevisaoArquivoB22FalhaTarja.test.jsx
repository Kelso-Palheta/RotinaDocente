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


  it('não permite enviar bitmap antigo confirmado quando gerar a nova tarja falha', async () => {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(criarPrepVisualSimulada('redacao','falha-tarja'));
    mocks.regerarBitmapAchatadoPagina.mockRejectedValueOnce(new Error('Falha sintética ao exportar tarja'));
    const {container}=render(<RedacaoPage />);
    fireEvent.change(container.querySelector('input[type="file"]'),{target:{files:[new File(['img'],'foto.jpg',{type:'image/jpeg'})]}});
    const checkbox=await screen.findByRole('checkbox',{name:/Confirmo a imagem achatada desta página/i});
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
    const canvas=screen.getByTestId('canvas-revisao-arquivo');
    canvas.getBoundingClientRect=()=>({left:0,top:0,width:500,height:400,right:500,bottom:400});
    fireEvent.mouseDown(canvas,{clientX:20,clientY:20});
    fireEvent.mouseUp(canvas,{clientX:120,clientY:100});
    await screen.findByText(/Falha sintética ao exportar tarja/);
    await act(async () => {
      fireEvent.click(screen.getByRole('button',{name:/Confirmar e extrair texto/i}));
      await new Promise(r=>setTimeout(r,20));
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(checkbox.checked).toBe(false);
    expect(screen.getByRole('button',{name:/Confirmar e extrair texto/i})).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
