import { useRevisaoArquivoOCR } from '@/hooks/ai/useRevisaoArquivoOCR';
// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  render,
  renderHook,
  screen,
  fireEvent,
  waitFor,
  cleanup,
  act,
} from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  user: { uid: 'docente-b31-1', displayName: 'Prof. B3.1' },
  contaAtualIA: 'docente-b31-1',
  temChave: true,
  obterHeadersAutenticadosIA: vi.fn(),
  getClientAIHeaders: vi.fn(),
  salvarPlanejamento: vi.fn(),
  gerarQuestoesComIA: vi.fn(),
  sugerirRubrica: vi.fn(),
  gerarPlanoAnualIA: vi.fn(),
  prepararArquivoLocalParaRevisao: vi.fn(),
  regerarBitmapAchatadoPagina: vi.fn(),
  liberarRecursosPreparacao: vi.fn(),
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: mocks.user, loading: false }),
  useOptionalAuth: () => ({ user: mocks.user }),
}));

vi.mock('@/hooks/useAIConfig', () => ({
  useAIConfig: () => ({
    temChave: mocks.temChave,
    config: { provider: 'gemini', model: 'gemini-2.5-flash' },
    getAIHeaders: () => mocks.getClientAIHeaders(),
  }),
}));

vi.mock('@/hooks/calendario/useCalendarioPedagogico', () => ({
  useCalendarioPedagogico: () => ({
    salvarPlanejamento: mocks.salvarPlanejamento,
  }),
}));

vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => mocks.contaAtualIA,
}));

vi.mock('@/utils/aiHeaders', () => ({
  obterHeadersAutenticadosIA: mocks.obterHeadersAutenticadosIA,
  getClientAIHeaders: mocks.getClientAIHeaders,
}));

vi.mock('@/components/ai/ModalConectarIA', () => ({
  ModalConectarIA: ({ isOpen, onClose }) =>
    isOpen ? (
      <button type="button" onClick={onClose}>
        Conectar IA Mock
      </button>
    ) : null,
}));

vi.mock('@/components/ui/RichTextEditor', () => ({
  RichTextEditor: ({ value, onChange }) => (
    <textarea
      aria-label="RichTextMock"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

vi.mock('@/utils/atividades/correcaoIA', () => ({
  gerarQuestoesComIA: mocks.gerarQuestoesComIA,
  sugerirRubrica: mocks.sugerirRubrica,
}));

vi.mock('@/components/aula-gamificada/api', async (original) => {
  const real = await original();
  return {
    ...real,
    gerarPlanoAnualIA: mocks.gerarPlanoAnualIA,
  };
});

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
  validarArquivoBrutoParaPreparacao,
  criarSessaoRevisaoArquivo,
  atualizarBitmapAchatadoPagina,
} from '../../../frontend/src/dominio/ai/revisaoArquivoIA';
import { ImportPlanejamentoModal } from '../../../frontend/src/components/calendario/ImportPlanejamentoModal';
import AtividadeForm from '../../../frontend/src/components/atividades/AtividadeForm';
import { GeradorIAQuestoes } from '../../../frontend/src/components/aula-gamificada/GeradorIAQuestoes';
import { ImportarPlanoAnual } from '../../../frontend/src/components/planejamento/ImportarPlanoAnual';

function criarPrepVisual(sufixo = '1', numPaginasVisuais = 1) {
  const paginas = Array.from({ length: numPaginasVisuais }, (_, idx) => ({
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
      fontesPorPaginaId: new Map(
        paginas.map((p) => [p.id, { width: 800, height: 1000 }]),
      ),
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

describe('IA-03 B3.1 — Consumidores pedagógicos de OCR com revisão visual local', () => {
  let fetchMock;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { uid: 'docente-b31-1', displayName: 'Prof. B3.1' };
    mocks.contaAtualIA = 'docente-b31-1';
    mocks.temChave = true;
    mocks.getClientAIHeaders.mockReturnValue({});
    mocks.obterHeadersAutenticadosIA.mockResolvedValue({
      authorization: 'Bearer token-b31',
      'x-user-ai-auth-provider': 'firebase',
      'x-user-ai-provider': 'gemini',
      'x-user-ai-key': 'chave-b31',
    });
    mocks.regerarBitmapAchatadoPagina.mockImplementation(async (sessao, pagId) => {
      const pag = sessao.paginas.find((p) => p.id === pagId);
      return atualizarBitmapAchatadoPagina(sessao, pagId, {
        bitmapAchatadoBase64: `FLAT_TARJA_${pagId}`,
        mediaTypeSaida: 'image/jpeg',
        bitmapAchatadoPreviewUrl: `data:image/jpeg;base64,FLAT_TARJA_${pagId}`,
        revisaoEsperada: pag?.revisaoPagina,
      });
    });

    fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: 'Texto extraído com finalidade documento.' }), {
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
    mocks.contaAtualIA = null;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });


  async function prepararDuasPaginas() {
    mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(criarPrepVisual('SIGILOSO_CONTA_A',2));
    const view=renderHook(()=>useRevisaoArquivoOCR());
    await act(async()=>{await view.result.current.prepararArquivo(new File(['pdf'],'material.pdf',{type:'application/pdf'}));});
    act(()=>{
      view.result.current.propsPainel.onAlternarConfirmacaoPagina('pag-1',true);
      view.result.current.propsPainel.onAlternarConfirmacaoPagina('pag-2',true);
    });
    return view;
  }
  it('não envia arquivo da conta A se a sessão ativa mudou antes da confirmação, sem rerender',async()=>{
    const view=await prepararDuasPaginas();
    mocks.contaAtualIA='docente-b31-2';
    await act(async()=>{await view.result.current.confirmarOCR();});
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('não envia a segunda página se a conta mudou enquanto a primeira estava pendente, sem rerender',async()=>{
    const view=await prepararDuasPaginas();
    const pendente=deferred();
    fetchMock.mockReturnValueOnce(pendente.promise);
    let operacao;
    act(()=>{operacao=view.result.current.confirmarOCR();});
    await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(1));
    mocks.contaAtualIA='docente-b31-2';
    await act(async()=>{
      pendente.resolve(new Response(JSON.stringify({text:'Texto página 1'}),{status:200}));
      await operacao;
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
