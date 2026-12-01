// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  user: { uid: 'prof-fluxo-1', displayName: 'Prof. Fluxo' },
  perfil: { nome: 'Prof. Fluxo', modulos_permitidos: ['redacao-corretor', 'apresentacoes'] },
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
  default: ({ children, href, ...props }) => <a href={href} {...props}>{children}</a>,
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
  useAuth: () => ({ user: mocks.user, perfil: mocks.perfil, loading: false, logout: vi.fn() }),
  useOptionalAuth: () => ({ user: mocks.user }),
}));

vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (token === 'token-docente-fluxo' && checkRevoked === true) {
        return { uid: 'prof-fluxo-1', email: 'fluxo@escola.test' };
      }
      throw new Error('INVALID_TOKEN');
    },
  }),
}));
vi.mock('../../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (token === 'token-docente-fluxo' && checkRevoked === true) {
        return { uid: 'prof-fluxo-1', email: 'fluxo@escola.test' };
      }
      throw new Error('INVALID_TOKEN');
    },
  }),
}));

vi.mock('@/hooks/diario/usePersistenciaDiario', () => ({
  usePersistenciaDiario: () => mocks.diario,
}));

vi.mock('@/hooks/useAIConfig', () => ({
  useAIConfig: () => ({
    temChave: mocks.temChave,
    provider: 'openai',
    getAIHeaders: () => mocks.getClientAIHeaders(),
  }),
}));

vi.mock('@/hooks/useApresentacoes', () => ({
  useApresentacoes: () => ({
    planos: [],
    biblioteca: [],
    criarNova: vi.fn(),
    salvarProjeto: vi.fn(),
    removerProjeto: vi.fn(),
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
vi.mock('@/infraestrutura/alunos/registroCliente', () => ({ resolverAcessoAluno: vi.fn() }));
vi.mock('@/lib/redacao/repositorio', () => ({
  salvarRedacao: vi.fn(async (_uid, id, data) => ({ ...data, id, revision: 1 })),
}));
vi.mock('@/lib/redacao/renderFeedback', () => ({
  renderFeedbackText: (txt) => <div>{txt}</div>,
}));
vi.mock('@/lib/redacao/pdf-generator', () => ({ generatePDF: vi.fn() }));
vi.mock('@/components/redacao/NavegacaoRedacao', () => ({
  NavegacaoRedacao: ({ onNova }) => <nav><button type="button" onClick={onNova}>Nova</button></nav>,
}));
vi.mock('@/components/redacao/RevisaoRedacao', () => ({
  default: () => <div>RevisaoRedacao</div>,
}));
vi.mock('@/components/ai/ModalConectarIA', () => ({ ModalConectarIA: () => null }));
vi.mock('@/components/apresentacoes/ModalExportacao', () => ({ default: () => null }));
vi.mock('@/components/apresentacoes/ApresentacaoPlayer', () => ({ default: () => null }));
vi.mock('@/components/apresentacoes/SlideEditor', () => ({ default: () => null }));
vi.mock('@/utils/aiHeaders', () => ({
  obterHeadersAutenticadosIA: mocks.obterHeadersAutenticadosIA,
  getClientAIHeaders: mocks.getClientAIHeaders,
}));
vi.mock('@/infraestrutura/documentos/preparacaoLocalArquivo', () => ({
  prepararArquivoLocalParaRevisao: mocks.prepararArquivoLocalParaRevisao,
  regerarBitmapAchatadoPagina: mocks.regerarBitmapAchatadoPagina,
  liberarRecursosPreparacao: mocks.liberarRecursosPreparacao,
  exportarBitmapAchatado: vi.fn(),
}));
vi.mock('@/utils/atividades/pdfExtractor', async (orig) => {
  const actual = await orig();
  return {
    ...actual,
    getPdfjsLib: async () => ({
      getDocument: () => ({
        destroy: vi.fn(async () => {}),
        promise: Promise.resolve({
          numPages: 1,
          destroy: vi.fn(async () => {}),
          getPage: async () => ({
            cleanup: vi.fn(),
            getTextContent: async () => ({ items: [] }),
            getViewport: () => ({ width: 200, height: 300 }),
            render: () => ({ promise: Promise.resolve() }),
          }),
        }),
      }),
    }),
  };
});

import RedacaoPage from '../../../frontend/src/app/redacao/page';
import { EstudioApresentacoesConteudo } from '../../../frontend/src/components/apresentacoes/EstudioApresentacoesConteudo';
import { POST as postExtrair } from '../../../frontend/src/app/api/extrair/route';
import { POST as postCorrigir } from '../../../frontend/src/app/api/corrigir/route';
import { criarSessaoRevisaoArquivo } from '../../../frontend/src/dominio/ai/revisaoArquivoIA';

describe('IA-03 B3.3a — Fluxos de consumidores frente às rotas estritas reais', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('confirm', vi.fn(() => true));
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      drawImage: vi.fn(),
      fillStyle: '#000',
      strokeStyle: '#6315d9',
      lineWidth: 2,
    }));
    HTMLCanvasElement.prototype.toDataURL = vi.fn(() => 'data:image/jpeg;base64,QklUTUFQ');
    mocks.obterHeadersAutenticadosIA.mockResolvedValue({
      authorization: 'Bearer token-docente-fluxo',
      'x-user-ai-auth-provider': 'firebase',
      'x-user-ai-provider': 'openai',
      'x-user-ai-key': 'sk-chave-fluxo-123',
      'x-user-ai-model': 'gpt-4o-mini',
    });
    mocks.getClientAIHeaders.mockReturnValue({
      'x-user-ai-provider': 'openai',
      'x-user-ai-key': 'sk-chave-fluxo-123',
      'x-user-ai-model': 'gpt-4o-mini',
    });
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    cleanup();
  });

  it('RedacaoPage conclui fluxo foto -> revisão visual B2.2 -> /api/extrair estrito -> revisão textual B2.1 -> /api/corrigir estrito sem imageBase64 direto', async () => {
    const sessaoPrep = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: 'manuscrito.jpg',
      tipoOrigem: 'imagem',
      finalidade: 'redacao',
      paginas: [
        {
          id: 'pag-1',
          numeroPagina: 1,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          mediaTypeSaida: 'image/jpeg',
          bitmapAchatadoBase64: 'QklUTUFQX0FDSEFUQURPX1JFREFDQU8=',
          bitmapAchatadoPreviewUrl: 'data:image/jpeg;base64,QklUTUFQX0FDSEFUQURPX1JFREFDQU8=',
          previewOriginalUrl: 'data:image/jpeg;base64,QklUTUFQX0FDSEFUQURPX1JFREFDQU8=',
        },
      ],
    });
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValue({
      tipoResultado: 'requer_revisao_visual',
      sessao: sessaoPrep,
      contextoLocal: {
        fontesPorPaginaId: new Map([['pag-1', { width: 800, height: 1000 }]]),
        urlsObjeto: new Set(),
        revogadores: new Set(),
      },
    });

    const chamadasExternas = [];
    globalThis.fetch = vi.fn(async (url, init = {}) => {
      if (url === '/api/extrair') {
        const reqReal = new Request('http://localhost:3000/api/extrair', {
          method: 'POST',
          headers: {
            host: 'localhost:3000',
            origin: 'http://localhost:3000',
            ...(init.headers || {}),
          },
          body: init.body,
        });
        return postExtrair(reqReal);
      }
      if (url === '/api/corrigir') {
        const parsedBody = JSON.parse(init.body);
        expect(parsedBody.imageBase64).toBeUndefined();
        expect(parsedBody.revisaoConteudo).toBeTruthy();
        const reqReal = new Request('http://localhost:3000/api/corrigir', {
          method: 'POST',
          headers: {
            host: 'localhost:3000',
            origin: 'http://localhost:3000',
            ...(init.headers || {}),
          },
          body: init.body,
        });
        return postCorrigir(reqReal);
      }
      chamadasExternas.push({ url, body: init.body });
      if (chamadasExternas.length === 1) {
        return Response.json({
          choices: [{ message: { content: 'SENTINELA_NAO_REVISADA Texto manuscrito sobre educação digital.' } }],
        });
      }
      return Response.json({
        choices: [{
          message: {
            content: '```json\n{"c1":160,"c2":160,"c3":160,"c4":160,"c5":160,"total":800,"anulada":false}\n```\n### Avaliação\nExcelente.',
          },
          finish_reason: 'stop',
        }],
      });
    });

    const { container } = render(<RedacaoPage />);
    fireEvent.change(screen.getByLabelText(/Nome do aluno/i), {
      target: { value: 'SENTINELA_NOME_ALUNO' },
    });

    const inputFoto = container.querySelectorAll('input[type="file"]')[0];
    const foto = new File([new Uint8Array([1, 2, 3])], 'manuscrito.jpg', { type: 'image/jpeg' });
    fireEvent.change(inputFoto, { target: { files: [foto] } });

    await waitFor(() => {
      expect(screen.getByRole('region', { name: /Revisão local de arquivo antes do OCR/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Corrigir com IA' })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Corrigir manualmente/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Corrigir com IA' }));
    await waitFor(() => {
      expect(screen.getByRole('region', { name: /Revisão do conteúdo enviado à IA/i })).toBeInTheDocument();
    });

    // Edita cópia B2.1 removendo sentinela antes de enviar ao POST /api/corrigir estrito
    const textareaCopia = screen.getByLabelText(/Cópia da redação enviada à IA/i);
    fireEvent.change(textareaCopia, {
      target: { value: 'Texto manuscrito revisado sobre educação digital.' },
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Conferi a cópia textual/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Enviar cópia revisada para IA/i }));

    await waitFor(() => {
      expect(chamadasExternas).toHaveLength(2);
    });
    expect(chamadasExternas[1].body).toContain('Texto manuscrito revisado sobre educação digital.');
    expect(chamadasExternas[1].body).not.toContain('SENTINELA_NAO_REVISADA');
    expect(chamadasExternas[1].body).not.toContain('SENTINELA_NOME_ALUNO');
  });

  it('EstudioApresentacoesConteudo mantém bloqueio de visão com headers vazios em PDF escaneado e nunca chama /api/extrair', async () => {
    const fetchSpy = vi.fn(async (url) => {
      if (String(url).includes('/api/aula-gamificada/planos')) {
        return Response.json({ planos: [] }, { status: 200 });
      }
      throw new Error(`Chamada indevida: ${url}`);
    });
    globalThis.fetch = fetchSpy;

    const { container } = render(<EstudioApresentacoesConteudo />);
    const inputDoc = container.querySelector('input[type="file"][accept*=".pdf"]');
    expect(inputDoc).toBeTruthy();

    const bytesPdf = new Uint8Array([37, 80, 68, 70]);
    const arquivoPdf = new File([bytesPdf], 'escaneado.pdf', {
      type: 'application/pdf',
    });
    arquivoPdf.arrayBuffer = async () => bytesPdf.buffer;
    fireEvent.change(inputDoc, { target: { files: [arquivoPdf] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/PDF escaneado: cole a transcrição manualmente/i);
    });
    const urlsChamadas = fetchSpy.mock.calls.map(([u]) => String(u));
    expect(urlsChamadas.some((u) => u.includes('/api/extrair'))).toBe(false);
    expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
  });
});
