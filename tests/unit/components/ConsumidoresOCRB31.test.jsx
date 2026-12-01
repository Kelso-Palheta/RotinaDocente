// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  render,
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

  it('domínio: respeita permitirImagens=false e extensoesPermitidas sem ampliar formatos silenciosamente', () => {
    const imgAnual = validarArquivoBrutoParaPreparacao({
      nome: 'foto.png',
      tipo: 'image/png',
      tamanhoBytes: 1024,
      permitirImagens: false,
      extensoesPermitidas: ['pdf', 'docx', 'txt', 'md'],
    });
    expect(imgAnual.valido).toBe(false);
    expect(imgAnual.codigo).toBe('FORMATO_NAO_SUPORTADO');

    const docAnual = validarArquivoBrutoParaPreparacao({
      nome: 'antigo.doc',
      tipo: 'application/msword',
      tamanhoBytes: 1024,
      permitirImagens: false,
      extensoesPermitidas: ['pdf', 'docx', 'txt', 'md'],
    });
    expect(docAnual.valido).toBe(false);
    expect(docAnual.codigo).toBe('FORMATO_NAO_SUPORTADO');

    const mdAtividade = validarArquivoBrutoParaPreparacao({
      nome: 'notas.md',
      tipo: 'text/markdown',
      tamanhoBytes: 1024,
      permitirImagens: true,
      extensoesPermitidas: ['pdf', 'docx', 'doc', 'txt', 'jpg', 'jpeg', 'png', 'webp'],
    });
    expect(mdAtividade.valido).toBe(false);
    expect(mdAtividade.codigo).toBe('FORMATO_NAO_SUPORTADO');

    const heicCalendario = validarArquivoBrutoParaPreparacao({
      nome: 'foto.heic',
      tipo: 'image/heic',
      tamanhoBytes: 1024,
      permitirImagens: true,
      extensoesPermitidas: ['pdf', 'docx', 'txt', 'md', 'jpg', 'jpeg', 'png', 'webp'],
    });
    expect(heicCalendario.valido).toBe(false);
    expect(heicCalendario.codigo).toBe('FORMATO_NAO_SUPORTADO');
  });

  describe('1. ImportPlanejamentoModal (Calendário)', () => {
    const baseProps = {
      isOpen: true,
      onClose: vi.fn(),
      onSalvar: vi.fn(),
      onImportSuccess: vi.fn(),
      turmaSelecionada: { id: 't1', nome: '1º Ano A', disciplina: 'História' },
      anoLetivo: 2027,
    };

    it('PDF digital curto fica 100% local (0 rede/credenciais) e não estrutura/salva automaticamente', async () => {
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce({
        tipoResultado: 'texto_local',
        textoLocal: 'Aula 1.',
        fonte: { nome: 'curto.pdf', tipo: 'pdf' },
      });

      render(<ImportPlanejamentoModal {...baseProps} />);
      fireEvent.change(screen.getByLabelText('Arquivo do planejamento'), {
        target: { files: [new File(['%PDF'], 'curto.pdf', { type: 'application/pdf' })] },
      });

      await waitFor(() => {
        expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Aula 1.');
      });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();
      expect(baseProps.onSalvar).not.toHaveBeenCalled();
    });

    it('abre painel visual com 0 rede, falha de tarja bloqueia anterior, parcial retoma pendente e envia finalidade documento', async () => {
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('CAL', 2),
      );
      mocks.regerarBitmapAchatadoPagina
        .mockRejectedValueOnce(new Error('Falha exportação tarja calendário'))
        .mockImplementationOnce(async (sessao, pagId) => {
          const pag = sessao.paginas.find((p) => p.id === pagId);
          return atualizarBitmapAchatadoPagina(sessao, pagId, {
            bitmapAchatadoBase64: 'FLAT_RECUPERADO_CAL_P1',
            mediaTypeSaida: 'image/jpeg',
            bitmapAchatadoPreviewUrl: 'data:image/jpeg;base64,FLAT_RECUPERADO_CAL_P1',
            revisaoEsperada: pag?.revisaoPagina,
          });
        });

      render(<ImportPlanejamentoModal {...baseProps} />);
      fireEvent.change(screen.getByLabelText('Arquivo do planejamento'), {
        target: { files: [new File(['img'], 'plano.pdf', { type: 'application/pdf' })] },
      });

      await screen.findByRole('region', { name: /Revisão local de arquivo antes do OCR/i });
      expect(mocks.prepararArquivoLocalParaRevisao).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
          permitirImagens: true,
          extensoesPermitidas: ['pdf', 'docx', 'txt', 'md', 'jpg', 'jpeg', 'png', 'webp'],
        }),
      );
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();

      // Desenha tarja e falha na geração
      const canvas = screen.getByTestId('canvas-revisao-arquivo');
      canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 500 });
      fireEvent.mouseDown(canvas, { clientX: 20, clientY: 20 });
      fireEvent.mouseUp(canvas, { clientX: 120, clientY: 120 });

      await screen.findByRole('alert');
      expect(
        screen.getByRole('button', { name: /Confirmar e extrair texto/i }),
      ).toBeDisabled();

      // Recupera página 1 explicitamente e confirma ambas páginas
      fireEvent.click(
        screen.getByRole('button', { name: /Tentar gerar prévia achatada novamente/i }),
      );
      await screen.findByAltText(/Prévia achatada da página 1/i);

      fireEvent.click(
        screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página \(1\)/i }),
      );
      fireEvent.click(screen.getByRole('tab', { name: /Pág\. 2/i }));
      fireEvent.click(
        screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página \(2\)/i }),
      );

      // OCR parcial: pag 1 passa, pag 2 falha -> reenviar manda somente pag 2
      fetchMock
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ text: 'Texto pág 1' }), { status: 200 }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ error: 'Timeout pag 2' }), { status: 500 }),
        );

      const btnOCR = screen.getByRole('button', { name: /Confirmar e extrair texto/i });
      fireEvent.click(btnOCR);
      fireEvent.click(btnOCR); // duplo clique ignorado

      await screen.findByText(/Timeout pag 2/);
      expect(fetchMock).toHaveBeenCalledTimes(2);

      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ text: 'Texto pág 2' }), { status: 200 }),
      );
      fireEvent.click(
        screen.getByRole('button', { name: /Reenviar páginas pendentes/i }),
      );

      await waitFor(() => {
        expect(screen.getByLabelText('Texto do planejamento')).toHaveValue(
          'Texto pág 1\n\nTexto pág 2',
        );
      });
      expect(fetchMock).toHaveBeenCalledTimes(3);
      const reqP1 = JSON.parse(fetchMock.mock.calls[0][1].body);
      const reqP2 = JSON.parse(fetchMock.mock.calls[2][1].body);
      expect(reqP1.imageBase64).toBe('FLAT_RECUPERADO_CAL_P1');
      expect(reqP1.revisaoArquivo.finalidade).toBe('documento');
      expect(reqP2.imageBase64).toBe('FLAT_P2_CAL');
      expect(baseProps.onSalvar).not.toHaveBeenCalled();
    });

    it('trocar turma/ano ou fechar modal durante OCR aborta e descarta resposta tardia', async () => {
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('CAL_TROCA', 1),
      );
      const dFetch = deferred();
      fetchMock.mockReturnValueOnce(dFetch.promise);

      const { rerender } = render(<ImportPlanejamentoModal {...baseProps} />);
      fireEvent.change(screen.getByLabelText('Arquivo do planejamento'), {
        target: { files: [new File(['img'], 'foto.png', { type: 'image/png' })] },
      });

      const cb = await screen.findByRole('checkbox', {
        name: /Confirmo a imagem achatada desta página/i,
      });
      fireEvent.click(cb);
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      // Troca turmaSelecionada no meio do OCR em voo
      rerender(
        <ImportPlanejamentoModal
          {...baseProps}
          turmaSelecionada={{ id: 't2', nome: '2º Ano B', disciplina: 'História' }}
        />,
      );

      await act(async () => {
        dFetch.resolve(
          new Response(JSON.stringify({ text: 'TEXTO_OBSOLETO_TURMA_ANTIGA' }), {
            status: 200,
          }),
        );
        await Promise.resolve();
      });

      expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('');
      expect(screen.queryByText(/TEXTO_OBSOLETO_TURMA_ANTIGA/)).toBeNull();
    });

    it('troca de conta ativa durante OCR em voo no modal sem re-render descarta resposta tardia', async () => {
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('CAL_CONTA', 1),
      );
      const dFetch = deferred();
      fetchMock.mockReturnValueOnce(dFetch.promise);

      render(<ImportPlanejamentoModal {...baseProps} />);
      fireEvent.change(screen.getByLabelText('Arquivo do planejamento'), {
        target: { files: [new File(['img'], 'foto.png', { type: 'image/png' })] },
      });

      const cb = await screen.findByRole('checkbox', {
        name: /Confirmo a imagem achatada desta página/i,
      });
      fireEvent.click(cb);
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      mocks.contaAtualIA = 'docente-b31-2';

      await act(async () => {
        dFetch.resolve(
          new Response(JSON.stringify({ text: 'TEXTO_CONTA_CAL_OBSOLETA' }), {
            status: 200,
          }),
        );
        await Promise.resolve();
      });

      expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('');
      expect(document.body.textContent).not.toContain('TEXTO_CONTA_CAL_OBSOLETA');
    });
  });

  describe('2. AtividadeForm (Diário / Atividades)', () => {
    const prepararCreateElementSpy = () => {
      const createOriginal = document.createElement.bind(document);
      let inputFile;
      vi.spyOn(document, 'createElement').mockImplementation((tag, ...args) => {
        const el = createOriginal(tag, ...args);
        if (tag === 'input') {
          inputFile = el;
          vi.spyOn(el, 'click').mockImplementation(() => {});
        }
        return el;
      });
      return () => inputFile;
    };

    it('abre revisão visual com 0 rede, envia OCR em modo documento e salva sem base64/bitmap interno', async () => {
      const onCreate = vi.fn().mockResolvedValue(undefined);
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('ATV1', 1),
      );

      render(
        <AtividadeForm
          turmas={[{ id: 't1', nome: 'Turma A', alunos: [] }]}
          onCreate={onCreate}
          onClose={vi.fn()}
        />,
      );

      const getInput = prepararCreateElementSpy();
      fireEvent.click(screen.getByRole('button', { name: /^PDF \/ imagem$/ }));
      const file = new File(['img'], 'folha.png', { type: 'image/png' });
      fireEvent.change(getInput(), { target: { files: [file] } });

      await screen.findByRole('region', { name: /Revisão local de arquivo antes do OCR/i });
      expect(mocks.prepararArquivoLocalParaRevisao).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
          permitirImagens: true,
          extensoesPermitidas: ['pdf', 'docx', 'doc', 'txt', 'jpg', 'jpeg', 'png', 'webp'],
        }),
      );
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();

      fireEvent.click(
        screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
      );
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

      const editor = await screen.findByRole('textbox', {
        name: 'Texto extraído de folha.png',
      });
      expect(editor).toHaveValue('Texto extraído com finalidade documento.');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(JSON.parse(fetchMock.mock.calls[0][1].body).revisaoArquivo.finalidade).toBe(
        'documento',
      );
      expect(mocks.gerarQuestoesComIA).not.toHaveBeenCalled();
      expect(onCreate).not.toHaveBeenCalled();

      // Preenche campos mínimos para salvar e confirma ausência de campos de revisão/bitmap no payload
      fireEvent.change(screen.getByPlaceholderText(/Ex: Redação/i), {
        target: { value: 'Atividade Teste' },
      });
      fireEvent.click(screen.getByLabelText(/Turma A/i));
      fireEvent.click(screen.getByRole('button', { name: /\+ Discursiva/i }));
      fireEvent.change(screen.getByPlaceholderText(/Enunciado da questão/i), {
        target: { value: 'Explique o texto.' },
      });
      fireEvent.submit(screen.getByPlaceholderText(/Ex: Redação/i).closest('form'));

      await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
      const salvo = onCreate.mock.calls[0][0];
      expect(JSON.stringify(salvo)).not.toContain('FLAT_P1_ATV1');
      expect(salvo.materiais[0]).not.toHaveProperty('_aguardandoRevisaoVisual');
    });

    it('remover material durante OCR em voo impede recriação e descarta resposta tardia', async () => {
      const dFetch = deferred();
      fetchMock.mockReturnValueOnce(dFetch.promise);
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('ATV_REM', 1),
      );

      render(
        <AtividadeForm
          turmas={[{ id: 't1', nome: 'Turma A', alunos: [] }]}
          onCreate={vi.fn()}
        />,
      );

      const getInput = prepararCreateElementSpy();
      fireEvent.click(screen.getByRole('button', { name: /^PDF \/ imagem$/ }));
      fireEvent.change(getInput(), {
        target: { files: [new File(['img'], 'removido.png', { type: 'image/png' })] },
      });

      const cb = await screen.findByRole('checkbox', {
        name: /Confirmo a imagem achatada desta página/i,
      });
      fireEvent.click(cb);
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      // Remove o material enquanto OCR está em andamento
      fireEvent.click(screen.getByRole('button', { name: /Remover material removido\.png/i }));
      expect(screen.queryByText('removido.png')).toBeNull();

      await act(async () => {
        dFetch.resolve(
          new Response(JSON.stringify({ text: 'TEXTO_ZUMBI_REMOVIDO' }), { status: 200 }),
        );
        await Promise.resolve();
      });

      expect(screen.queryByText('removido.png')).toBeNull();
      expect(document.body.textContent).not.toContain('TEXTO_ZUMBI_REMOVIDO');
    });

    it('falha na tarja impede envio da versão anterior em AtividadeForm e TXT fica local', async () => {
      mocks.prepararArquivoLocalParaRevisao
        .mockResolvedValueOnce({
          tipoResultado: 'texto_local',
          textoLocal: 'TXT digital local',
          fonte: { nome: 'notas.txt', tipo: 'txt' },
        })
        .mockResolvedValueOnce(criarPrepVisual('ATV_ERR', 1));
      mocks.regerarBitmapAchatadoPagina.mockRejectedValueOnce(
        new Error('Falha exportação tarja atividade'),
      );

      render(
        <AtividadeForm
          turmas={[{ id: 't1', nome: 'Turma A', alunos: [] }]}
          onCreate={vi.fn()}
        />,
      );

      const getInput = prepararCreateElementSpy();
      fireEvent.click(screen.getByRole('button', { name: /^PDF \/ imagem$/ }));
      fireEvent.change(getInput(), {
        target: { files: [new File(['abc'], 'notas.txt', { type: 'text/plain' })] },
      });
      const txtEditor = await screen.findByRole('textbox', {
        name: 'Texto extraído de notas.txt',
      });
      expect(txtEditor).toHaveValue('TXT digital local');
      expect(fetchMock).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: /^PDF \/ imagem$/ }));
      fireEvent.change(getInput(), {
        target: { files: [new File(['img'], 'foto.png', { type: 'image/png' })] },
      });

      const cb = await screen.findByRole('checkbox', {
        name: /Confirmo a imagem achatada desta página/i,
      });
      fireEvent.click(cb);
      const canvas = screen.getByTestId('canvas-revisao-arquivo');
      canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 500 });
      fireEvent.mouseDown(canvas, { clientX: 10, clientY: 10 });
      fireEvent.mouseUp(canvas, { clientX: 100, clientY: 100 });

      await screen.findByText(/Falha exportação tarja atividade/);
      expect(cb.checked).toBe(false);
      expect(
        screen.getByRole('button', { name: /Confirmar e extrair texto/i }),
      ).toBeDisabled();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('troca de atividade (initialData.id) limpa painel visual ativo e descarta OCR em voo', async () => {
      const dFetch = deferred();
      fetchMock.mockReturnValueOnce(dFetch.promise);
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('ATV_TROCA', 1),
      );

      const propsBase = {
        turmas: [{ id: 't1', nome: 'Turma A', alunos: [] }],
        onCreate: vi.fn(),
        onUpdate: vi.fn(),
        initialData: {
          id: 'atv-1',
          titulo: 'Atv 1',
          bimestre: 1,
          turmaIds: ['t1'],
          questoes: [{ id: 'q1', tipo: 'discursiva', enunciado: 'Q1', notaMaxima: 1, rubrica: '' }],
        },
      };

      const { rerender } = render(<AtividadeForm {...propsBase} />);
      const getInput = prepararCreateElementSpy();
      fireEvent.click(screen.getByRole('button', { name: /^PDF \/ imagem$/ }));
      fireEvent.change(getInput(), {
        target: { files: [new File(['img'], 'troca.png', { type: 'image/png' })] },
      });

      fireEvent.click(
        await screen.findByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
      );
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      rerender(
        <AtividadeForm
          {...propsBase}
          initialData={{
            ...propsBase.initialData,
            id: 'atv-2',
            titulo: 'Atv 2',
          }}
        />,
      );

      expect(
        screen.queryByRole('region', { name: /Revisão local de arquivo antes do OCR/i }),
      ).toBeNull();

      await act(async () => {
        dFetch.resolve(
          new Response(JSON.stringify({ text: 'TEXTO_ATV_ANTIGA_OBSOLETO' }), { status: 200 }),
        );
        await Promise.resolve();
      });

      expect(document.body.textContent).not.toContain('TEXTO_ATV_ANTIGA_OBSOLETO');
    });
  });

  describe('3. GeradorIAQuestoes (Aula Gamificada)', () => {
    it('abre revisão visual com 0 rede, devolve texto com confirmação textual desmarcada e descarta em troca de fonte/conta', async () => {
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('GAM1', 1),
      );

      const { rerender } = render(
        <GeradorIAQuestoes uid="prof-1" obterToken={async () => 'tok'} />,
      );

      fireEvent.click(screen.getByLabelText(/A partir de material anexado/i));
      fireEvent.change(
        screen.getByLabelText(/Anexar PDF, imagem, DOCX ou TXT/i),
        {
          target: { files: [new File(['img'], 'texto.jpg', { type: 'image/jpeg' })] },
        },
      );

      await screen.findByRole('region', { name: /Revisão local de arquivo antes do OCR/i });
      expect(mocks.prepararArquivoLocalParaRevisao).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
          permitirImagens: true,
          extensoesPermitidas: ['pdf', 'docx', 'doc', 'txt', 'md', 'jpg', 'jpeg', 'png', 'webp'],
        }),
      );
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();

      fireEvent.click(
        screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
      );
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

      const areaTexto = await screen.findByLabelText(/Texto extraído para revisão/i);
      expect(areaTexto).toHaveValue('Texto extraído com finalidade documento.');
      expect(
        screen.getByLabelText(/Confirmo que revisei o texto extraído/i),
      ).not.toBeChecked();
      expect(fetchMock).toHaveBeenCalledTimes(1); // somente /api/extrair, zero /api/aula-gamificada/gerar

      // Nova preparação em voo + troca de conta descarta resposta obsoleta
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('GAM2', 1),
      );
      const dFetch = deferred();
      fetchMock.mockReturnValueOnce(dFetch.promise);

      fireEvent.change(
        screen.getByLabelText(/Anexar PDF, imagem, DOCX ou TXT/i),
        {
          target: { files: [new File(['img2'], 'texto2.jpg', { type: 'image/jpeg' })] },
        },
      );
      fireEvent.click(
        await screen.findByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
      );
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

      rerender(<GeradorIAQuestoes uid="prof-2" obterToken={async () => 'tok2'} />);

      await act(async () => {
        dFetch.resolve(
          new Response(JSON.stringify({ text: 'TEXTO_CONTA_GAM_ANTIGA' }), { status: 200 }),
        );
        await Promise.resolve();
      });

      expect(document.body.textContent).not.toContain('TEXTO_CONTA_GAM_ANTIGA');
    });
  });

  describe('4. ImportarPlanoAnual (Planejamento Anual)', () => {
    it('rejeita imagem avulsa sem ampliar formatos, lê PDF escaneado com revisão sem auto-gerar e descarta ao trocar conta', async () => {
      mocks.prepararArquivoLocalParaRevisao
        .mockRejectedValueOnce(
          new Error('Este fluxo aceita apenas documentos (PDF, DOCX, DOC, TXT ou MD).'),
        )
        .mockResolvedValueOnce(criarPrepVisual('ANUAL', 1));

      const { rerender } = render(<ImportarPlanoAnual uid="prof-1" onCriado={vi.fn()} />);

      // Tenta enviar imagem PNG diretamente -> erro explícito sem chamar rede
      fireEvent.change(screen.getByLabelText('Arquivo do currículo'), {
        target: { files: [new File(['img'], 'foto.png', { type: 'image/png' })] },
      });
      fireEvent.click(screen.getByRole('button', { name: /Ler arquivo/i }));
      await screen.findByRole('alert');
      expect(fetchMock).not.toHaveBeenCalled();

      // Envia PDF escaneado -> abre painel visual com 0 fetch/chaves
      fireEvent.change(screen.getByLabelText('Arquivo do currículo'), {
        target: { files: [new File(['pdf'], 'curriculo.pdf', { type: 'application/pdf' })] },
      });
      expect(
        screen.queryByRole('region', { name: /Revisão local de arquivo antes do OCR/i }),
      ).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: /Ler arquivo/i }));

      await screen.findByRole('region', { name: /Revisão local de arquivo antes do OCR/i });
      expect(mocks.prepararArquivoLocalParaRevisao).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
          permitirImagens: false,
          extensoesPermitidas: ['pdf', 'docx', 'txt', 'md'],
        }),
      );
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mocks.obterHeadersAutenticadosIA).not.toHaveBeenCalled();

      fireEvent.click(
        screen.getByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
      );
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

      await waitFor(() => {
        expect(screen.getByLabelText('Texto do currículo')).toHaveValue(
          'Texto extraído com finalidade documento.',
        );
      });
      expect(screen.getByLabelText('Conferi o texto do currículo')).not.toBeChecked();
      expect(mocks.gerarPlanoAnualIA).not.toHaveBeenCalled();

      // Descartar durante novo OCR em voo impede resposta obsoleta
      mocks.prepararArquivoLocalParaRevisao.mockResolvedValueOnce(
        criarPrepVisual('ANUAL_DESC', 1),
      );
      const dFetch = deferred();
      fetchMock.mockReturnValueOnce(dFetch.promise);

      fireEvent.change(screen.getByLabelText('Arquivo do currículo'), {
        target: { files: [new File(['pdf2'], 'curriculo2.pdf', { type: 'application/pdf' })] },
      });
      fireEvent.click(screen.getByRole('button', { name: /Ler arquivo/i }));
      fireEvent.click(
        await screen.findByRole('checkbox', { name: /Confirmo a imagem achatada desta página/i }),
      );
      fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

      rerender(<ImportarPlanoAnual uid="prof-2" onCriado={vi.fn()} />);

      await act(async () => {
        dFetch.resolve(
          new Response(JSON.stringify({ text: 'CURRICULO_CONTA_ANTIGA' }), { status: 200 }),
        );
        await Promise.resolve();
      });
      expect(screen.getByLabelText('Texto do currículo')).toHaveValue('');
    });
  });
});
