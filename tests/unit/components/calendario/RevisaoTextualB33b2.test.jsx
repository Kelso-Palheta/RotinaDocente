import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseMock = vi.hoisted(() => ({
  auth: { currentUser: null },
}));
const apiMock = vi.hoisted(() => ({
  api: { getTokens: vi.fn(() => ({ access: null })) },
}));
const hookMock = vi.hoisted(() => ({
  salvarPlanejamento: vi.fn(),
  prepararArquivoLocalParaRevisao: vi.fn(),
  regerarBitmapAchatadoPagina: vi.fn(),
  liberarRecursosPreparacao: vi.fn(),
  enviarPaginasRevisadasParaOCR: vi.fn(),
}));

vi.mock('@/lib/firebase', () => firebaseMock);
vi.mock('@/lib/api-client', () => apiMock);
vi.mock('@/hooks/calendario/useCalendarioPedagogico', () => ({
  useCalendarioPedagogico: () => ({ salvarPlanejamento: hookMock.salvarPlanejamento }),
}));
vi.mock('@/infraestrutura/documentos/preparacaoLocalArquivo', () => ({
  prepararArquivoLocalParaRevisao: hookMock.prepararArquivoLocalParaRevisao,
  regerarBitmapAchatadoPagina: hookMock.regerarBitmapAchatadoPagina,
  liberarRecursosPreparacao: hookMock.liberarRecursosPreparacao,
}));
vi.mock('@/aplicacao/ai/orquestradorOCRRevisado', () => ({
  enviarPaginasRevisadasParaOCR: hookMock.enviarPaginasRevisadasParaOCR,
}));

import { ImportPlanejamentoModal } from '@/components/calendario/ImportPlanejamentoModal';
import { AIConfig } from '@/dominio/ai/AIConfig';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import { encerrarContaIA, registrarContaFirebaseIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { LIMITE_TEXTO_CALENDARIO, VERSAO_REVISAO_CALENDARIO, ESCOPO_REVISAO_CALENDARIO } from '@/dominio/calendario/revisaoImportacaoIA';
import { criarSessaoRevisaoArquivo, atualizarBitmapAchatadoPagina } from '@/dominio/ai/revisaoArquivoIA';

function autenticarFirebase(uid, { apiKey = 'AIzaSinteticaCal123456', token = `tok-${uid}`, getIdTokenImpl } = {}) {
  const getIdToken = vi.fn(getIdTokenImpl || (async () => token));
  firebaseMock.auth.currentUser = { uid, getIdToken };
  registrarContaFirebaseIA(uid);
  new AIConfigContaRepository().salvarLocal(
    new AIConfig({ provider: 'gemini', apiKey, model: 'gemini-2.5-flash' }),
    `firebase:${uid}`,
  );
  return { getIdToken };
}

function propsBase(overrides = {}) {
  return {
    isOpen: true,
    onClose: vi.fn(),
    onImportSuccess: vi.fn(),
    onSalvar: vi.fn(),
    turmaSelecionada: {
      id: 'turma-sigilo-99',
      nome: 'TURMA_SIGILOSA_3B',
      disciplina: 'História',
    },
    anoLetivo: 2027,
    ...overrides,
  };
}

describe('IA-03 B3.3b2 — Revisão textual no ImportPlanejamentoModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hookMock.prepararArquivoLocalParaRevisao.mockReset();
    hookMock.regerarBitmapAchatadoPagina.mockReset();
    hookMock.enviarPaginasRevisadasParaOCR.mockReset();
    hookMock.salvarPlanejamento.mockReset();
    sessionStorage.clear();
    localStorage.clear();
    encerrarContaIA();
    firebaseMock.auth.currentUser = null;
    apiMock.api.getTokens.mockReturnValue({ access: null });
  });

  afterEach(() => {
    cleanup();
    encerrarContaIA();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('Extrair conteúdos abre cópia externa editável sem chamar credenciais ou rede e cancelar preserva fonte', async () => {
    const { getIdToken } = autenticarFirebase('prof-a');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const props = propsBase();

    render(<ImportPlanejamentoModal {...props} />);
    const textareaFonte = screen.getByLabelText('Texto do planejamento');
    fireEvent.change(textareaFonte, { target: { value: 'Texto ORIGINAL com NomeAlunoLocal' } });

    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));

    const regiao = await screen.findByRole('region', { name: /Revisão da cópia textual/i });
    expect(regiao).toBeInTheDocument();
    expect(getIdToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(props.onSalvar).not.toHaveBeenCalled();

    const copyArea = screen.getByLabelText('Cópia do planejamento enviada à IA');
    fireEvent.change(copyArea, { target: { value: 'Cópia externa sanitizada' } });
    // Fonte original continua intacta
    expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Texto ORIGINAL com NomeAlunoLocal');

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar revisão' }));
    expect(screen.queryByRole('region', { name: /Revisão da cópia textual/i })).toBeNull();
    expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Texto ORIGINAL com NomeAlunoLocal');
    expect(getIdToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('exige confirmação inicialmente desmarcada, invalida ao editar, permite recorte manual de texto >60000 e envia só cópia conferida', async () => {
    autenticarFirebase('prof-a', { apiKey: 'AIzaChaveCalProfA123', token: 'tok-prof-a' });
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        topicos: [{ ordem: 1, titulo: 'Tópico 1', descricao: 'Desc 1', duracaoEstimadaAulas: 2 }],
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    const props = propsBase();

    render(<ImportPlanejamentoModal {...props} />);
    const textoLongo = `${'A'.repeat(LIMITE_TEXTO_CALENDARIO + 25)} TEXTO_ORIGINAL_LONGO`;
    fireEvent.change(screen.getByLabelText('Texto do planejamento'), { target: { value: textoLongo } });
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));

    const checkbox = await screen.findByRole('checkbox', { name: /Confirmo que conferi esta cópia textual/i });
    const btnConfirmar = screen.getByRole('button', { name: 'Confirmar e organizar com IA' });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeDisabled();
    expect(btnConfirmar).toBeDisabled();
    // Não truncou silenciosamente o original nem a cópia
    expect(screen.getByLabelText('Texto do planejamento')).toHaveValue(textoLongo);
    expect(screen.getByLabelText('Cópia do planejamento enviada à IA')).toHaveValue(textoLongo);

    // Recorta manualmente na cópia
    fireEvent.change(screen.getByLabelText('Cópia do planejamento enviada à IA'), {
      target: { value: 'Ementa revisada da Revolução' },
    });
    expect(checkbox).not.toBeDisabled();
    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(btnConfirmar).not.toBeDisabled();

    // Editar disciplina invalida confirmação
    fireEvent.change(screen.getByLabelText('Disciplina enviada à IA'), { target: { value: 'História Geral' } });
    expect(checkbox).not.toBeChecked();
    expect(btnConfirmar).toBeDisabled();

    fireEvent.click(checkbox);
    fireEvent.click(btnConfirmar);

    expect(await screen.findByLabelText('Título do conteúdo 1')).toHaveValue('Tópico 1');
    expect(props.onSalvar).not.toHaveBeenCalled();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/calendario/importar');
    expect(init.headers.authorization).toBe('Bearer tok-prof-a');
    const body = JSON.parse(init.body);
    expect(body).toEqual({
      text: 'Ementa revisada da Revolução',
      disciplina: 'História Geral',
      anoLetivo: 2027,
      revisaoConteudo: {
        versao: VERSAO_REVISAO_CALENDARIO,
        escopo: ESCOPO_REVISAO_CALENDARIO,
        confirmado: true,
        impressaoDigital: expect.stringMatching(/^[a-f0-9]{64}$/),
      },
    });
    expect(init.body).not.toContain('TEXTO_ORIGINAL_LONGO');
    expect(init.body).not.toContain('TURMA_SIGILOSA_3B');
    expect(init.body).not.toContain('turma-sigilo-99');
  });

  it('troca de fonte/arquivo (mesmo texto idêntico), edição original ou troca de contexto invalida revisão', async () => {
    autenticarFirebase('prof-a');
    hookMock.prepararArquivoLocalParaRevisao
      .mockResolvedValueOnce({ tipoResultado: 'texto_local', textoLocal: 'Mesmo texto', fonte: { nome: 'a1.txt' } })
      .mockResolvedValueOnce({ tipoResultado: 'texto_local', textoLocal: 'Mesmo texto', fonte: { nome: 'a2.txt' } });

    const { rerender } = render(<ImportPlanejamentoModal {...propsBase()} />);
    const inputFile = screen.getByLabelText('Arquivo do planejamento');

    fireEvent.change(inputFile, { target: { files: [new File(['Mesmo texto'], 'a1.txt', { type: 'text/plain' })] } });
    await waitFor(() => expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Mesmo texto'));
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    const checkbox = await screen.findByRole('checkbox', { name: /Confirmo/i });
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    // Editar fonte original invalida revisão
    fireEvent.change(screen.getByLabelText('Texto do planejamento'), { target: { value: 'Mesmo texto editado' } });
    expect(screen.queryByRole('region', { name: /Revisão da cópia textual/i })).toBeNull();

    // Novo upload com conteúdo idêntico invalida revisão aberta
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    await screen.findByRole('region', { name: /Revisão da cópia textual/i });
    fireEvent.change(inputFile, { target: { files: [new File(['Mesmo texto'], 'a2.txt', { type: 'text/plain' })] } });
    await waitFor(() => expect(screen.queryByRole('region', { name: /Revisão da cópia textual/i })).toBeNull());

    // Trocar anoLetivo limpa tudo
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    await screen.findByRole('region', { name: /Revisão da cópia textual/i });
    rerender(<ImportPlanejamentoModal {...propsBase({ anoLetivo: 2028 })} />);
    expect(screen.queryByRole('region', { name: /Revisão da cópia textual/i })).toBeNull();
    expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('');
  });

  it('troca de conta SEM rerender durante headers, fetch e res.json() descarta resposta e trava operação obsoleta', async () => {
    let resolverToken;
    let resolverFetch;
    let resolverJson;

    // 1) Troca durante getIdToken
    autenticarFirebase('prof-a', {
      getIdTokenImpl: () => new Promise((r) => { resolverToken = r; }),
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const props = propsBase();
    const { unmount } = render(<ImportPlanejamentoModal {...props} />);
    fireEvent.change(screen.getByLabelText('Texto do planejamento'), { target: { value: 'Ementa A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: /Confirmo/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
    await waitFor(() => expect(resolverToken).toBeTypeOf('function'));

    autenticarFirebase('prof-b');
    await act(async () => {
      resolverToken('tok-antigo');
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão|conta/i);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Título do conteúdo 1')).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirmar e organizar com IA' })).toBeDisabled();
    unmount();

    // 2) Troca durante fetch
    autenticarFirebase('prof-a');
    vi.stubGlobal('fetch', vi.fn(() => new Promise((r) => { resolverFetch = r; })));
    const { unmount: unmount2 } = render(<ImportPlanejamentoModal {...props} />);
    fireEvent.change(screen.getByLabelText('Texto do planejamento'), { target: { value: 'Ementa A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: /Confirmo/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
    await waitFor(() => expect(resolverFetch).toBeTypeOf('function'));

    encerrarContaIA();
    await act(async () => {
      resolverFetch({
        ok: true,
        json: async () => ({ topicos: [{ ordem: 1, titulo: 'Tópico A Obsoleto', descricao: 'd', duracaoEstimadaAulas: 1 }] }),
      });
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão|conta/i);
    expect(screen.queryByLabelText('Título do conteúdo 1')).toBeNull();
    unmount2();

    // 3) Troca durante res.json()
    autenticarFirebase('prof-a');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: () => new Promise((r) => { resolverJson = r; }) })));
    render(<ImportPlanejamentoModal {...props} />);
    fireEvent.change(screen.getByLabelText('Texto do planejamento'), { target: { value: 'Ementa A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: /Confirmo/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
    await waitFor(() => expect(resolverJson).toBeTypeOf('function'));

    autenticarFirebase('prof-b');
    await act(async () => {
      resolverJson({ topicos: [{ ordem: 1, titulo: 'Tópico A Obsoleto', descricao: 'd', duracaoEstimadaAulas: 1 }] });
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão|conta/i);
    expect(screen.queryByLabelText('Título do conteúdo 1')).toBeNull();
  });

  it('evita duplo clique, aborta ao cancelar/fechar, mantém fonte/cópia no erro com retry e salva separado sem cópia externa', async () => {
    autenticarFirebase('prof-a');
    let primeiroSignal;
    let resolverAbort;
    const fetchMock = vi
      .fn()
      .mockImplementationOnce((_u, init) => {
        primeiroSignal = init.signal;
        return new Promise((_res, rej) => {
          resolverAbort = rej;
          init.signal?.addEventListener('abort', () => rej(Object.assign(new Error('Aborted'), { name: 'AbortError' })));
        });
      })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'Falha momentânea' }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ topicos: [{ ordem: 1, titulo: 'Tópico Salvo', descricao: 'D', duracaoEstimadaAulas: 2 }] }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const props = propsBase();

    const { rerender } = render(<ImportPlanejamentoModal {...props} />);
    fireEvent.change(screen.getByLabelText('Texto do planejamento'), { target: { value: 'Fonte original' } });
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    fireEvent.change(await screen.findByLabelText('Cópia do planejamento enviada à IA'), {
      target: { value: 'Cópia ajustada' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /Confirmo/i }));

    // Duplo clique dispara somente 1 fetch
    const btn = screen.getByRole('button', { name: 'Confirmar e organizar com IA' });
    fireEvent.click(btn);
    fireEvent.click(btn);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    // Cancelar revisão aborta sinal e preserva fonte
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar revisão' }));
    expect(primeiroSignal.aborted).toBe(true);
    expect(resolverAbort).toBeTypeOf('function');
    expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Fonte original');

    // Reabre revisão e falha no fetch -> preserva fonte e cópia ajustada para retry explícito
    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    fireEvent.change(await screen.findByLabelText('Cópia do planejamento enviada à IA'), {
      target: { value: 'Cópia ajustada' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /Confirmo/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Falha momentânea');
    expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Fonte original');
    expect(screen.getByLabelText('Cópia do planejamento enviada à IA')).toHaveValue('Cópia ajustada');

    // Retry explícito funciona e salva só tópicos validados
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
    expect(await screen.findByLabelText('Título do conteúdo 1')).toHaveValue('Tópico Salvo');

    props.onSalvar.mockRejectedValueOnce(new Error('Erro de rede ao salvar'));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Erro de rede ao salvar');
    expect(screen.getByLabelText('Título do conteúdo 1')).toHaveValue('Tópico Salvo');

    // Troca conta durante salvar não chama callbacks obsoletos
    let liberarSave;
    props.onSalvar.mockImplementationOnce(() => new Promise((r) => { liberarSave = r; }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
    await waitFor(() => expect(liberarSave).toBeTypeOf('function'));
    expect(props.onSalvar).toHaveBeenLastCalledWith(
      [expect.objectContaining({ titulo: 'Tópico Salvo', ordem: 1, duracaoEstimadaAulas: 2, associado: false })],
      { modo: 'mesclar' },
    );
    expect(JSON.stringify(props.onSalvar.mock.calls.at(-1))).not.toContain('Cópia ajustada');
    expect(JSON.stringify(props.onSalvar.mock.calls.at(-1))).not.toContain('revisaoConteudo');

    encerrarContaIA();
    await act(async () => {
      liberarSave();
    });
    expect(props.onImportSuccess).not.toHaveBeenCalled();

    rerender(<ImportPlanejamentoModal {...props} isOpen={false} />);
  });

  it('OCR visual B3.1 concluído preenche fonte sem organizar nem salvar automaticamente', async () => {
    autenticarFirebase('prof-a');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: 'scan.pdf',
      tipoOrigem: 'pdf',
      finalidade: 'documento',
      paginas: [
        {
          id: 'pag-1',
          numeroPagina: 1,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          mediaTypeSaida: 'image/jpeg',
          bitmapAchatadoBase64: 'FLAT',
          bitmapAchatadoPreviewUrl: 'data:image/jpeg;base64,FLAT',
          previewOriginalUrl: 'data:image/jpeg;base64,FLAT',
        },
      ],
    });
    hookMock.prepararArquivoLocalParaRevisao.mockResolvedValueOnce({
      tipoResultado: 'requer_revisao_visual',
      sessao,
      contextoLocal: { fontesPorPaginaId: new Map(), urlsObjeto: new Set(), revogadores: new Set() },
    });
    hookMock.regerarBitmapAchatadoPagina.mockImplementation(async (s, id) =>
      atualizarBitmapAchatadoPagina(s, id, {
        bitmapAchatadoBase64: 'FLAT',
        mediaTypeSaida: 'image/jpeg',
        bitmapAchatadoPreviewUrl: 'data:image/jpeg;base64,FLAT',
      }),
    );
    hookMock.enviarPaginasRevisadasParaOCR.mockResolvedValueOnce({
      concluido: true,
      abortado: false,
      textoFinal: 'Texto vindo do OCR B3.1',
    });

    const props = propsBase();
    render(<ImportPlanejamentoModal {...props} />);
    fireEvent.change(screen.getByLabelText('Arquivo do planejamento'), {
      target: { files: [new File(['%PDF'], 'scan.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.click(await screen.findByRole('checkbox', { name: /Confirmo a imagem achatada/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar e extrair texto/i }));

    await waitFor(() => expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Texto vindo do OCR B3.1'));
    expect(screen.queryByRole('region', { name: /Revisão da cópia textual/i })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(props.onSalvar).not.toHaveBeenCalled();
  });
});
