import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseMock = vi.hoisted(() => ({
  auth: { currentUser: null },
}));
const apiMock = vi.hoisted(() => ({
  api: { getTokens: vi.fn(() => ({ access: null })) },
}));
const arquivoMock = vi.hoisted(() => ({
  obterPixelsReferencia: vi.fn(),
}));

vi.mock('@/lib/firebase', () => firebaseMock);
vi.mock('@/lib/api-client', () => apiMock);
vi.mock('@/aplicacao/adaptacoes/arquivoVisual', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    obterPixelsReferencia: (...args) => arquivoMock.obterPixelsReferencia(...args),
  };
});

import { EditorVisualQuestao } from '@/components/adaptacoes/EditorVisualQuestao';
import { AIConfig } from '@/dominio/ai/AIConfig';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import {
  encerrarContaIA,
  registrarContaDjangoIA,
  registrarContaFirebaseIA,
} from '@/infraestrutura/ai/sessaoClienteIA';

const PNG_SINTETICO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PNG_NOVA = 'data:image/png;base64,bm92YV9pbWFnZW1fc2ludGV0aWNh';

function criarQuestaoBase(overrides = {}) {
  return {
    id: 'q-b33b1',
    numero: 1,
    enunciado: 'Observe a ilustração da balança.',
    apoioVisualDescricao: 'Balança com dois pratos equilibrados.',
    planoVisual: {
      tipo: 'ilustracao',
      descricao: 'Balança simples de dois pratos',
      elementosObrigatorios: 'dois pratos em equilíbrio',
      restricoes: 'sem números',
      larguraCm: 10,
    },
    ...overrides,
  };
}

function autenticarFirebase(uid, { apiKey = 'AIzaSinteticaFirebase12345', token = `token-${uid}`, getIdTokenImpl } = {}) {
  const getIdToken = vi.fn(getIdTokenImpl || (async () => token));
  firebaseMock.auth.currentUser = { uid, getIdToken };
  registrarContaFirebaseIA(uid);
  const repo = new AIConfigContaRepository();
  repo.salvarLocal(
    new AIConfig({ provider: 'gemini', apiKey, model: 'gemini-2.5-flash' }),
    `firebase:${uid}`,
  );
  return { getIdToken };
}

describe('IA-03 B3.3b1 — EditorVisualQuestao autenticado com origem imutável', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    encerrarContaIA();
    firebaseMock.auth.currentUser = null;
    apiMock.api.getTokens.mockReturnValue({ access: null });
    arquivoMock.obterPixelsReferencia.mockImplementation(async (url) => url);
  });

  afterEach(() => {
    cleanup();
    encerrarContaIA();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('produzir (IA) envia headers autenticados assíncronos da sessão ativa e preserva payload pedagógico', async () => {
    const { getIdToken } = autenticarFirebase('prof-1', { apiKey: 'AIzaChaveProfUm123456', token: 'tok-prof-1' });
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        imagemUrl: PNG_NOVA,
        metadados: { width: 1500, height: 1500, mime: 'image/png' },
        modelo: 'gemini-3.1-flash-image',
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase()}
        onChange={onChange}
        professorId="prof-1"
        temChave={true}
        getAIHeaders={() => ({ 'x-user-ai-key': 'LEGADO_NAO_USAR' })}
        disciplina="Ciências"
        anoEscolar="5º ano"
        necessidades={['tea']}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(getIdToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/adaptacoes/imagem');
    expect(init.headers.authorization).toBe('Bearer tok-prof-1');
    expect(init.headers['x-user-ai-auth-provider']).toBe('firebase');
    expect(init.headers['x-user-ai-key']).toBe('AIzaChaveProfUm123456');

    const payload = JSON.parse(init.body);
    expect(payload).toMatchObject({
      versaoVisual: 2,
      modoVisual: 'criar',
      enunciado: 'Observe a ilustração da balança.',
      descricaoApoio: 'Balança com dois pratos equilibrados.',
      disciplina: 'Ciências',
      anoEscolar: '5º ano',
      necessidades: ['tea'],
    });
  });

  it('verificar (IA) envia headers autenticados assíncronos inclusive para sessão Django', async () => {
    apiMock.api.getTokens.mockReturnValue({ access: 'dj-access-77' });
    registrarContaDjangoIA(77, 'dj-access-77');
    new AIConfigContaRepository().salvarLocal(
      new AIConfig({ provider: 'gemini', apiKey: 'AIzaChaveDjango771234', model: 'gemini-2.5-flash' }),
      'django:77',
    );
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        status: 'pendente',
        parecer: 'sem_problemas_detectados',
        problemas: [],
        descricaoObservada: 'Balança alinhada.',
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="77"
        temChave={true}
        getAIHeaders={() => ({})}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Conferir coerência com IA' }));

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/adaptacoes/verificar-imagem');
    expect(init.headers.authorization).toBe('Bearer dj-access-77');
    expect(init.headers['x-user-ai-auth-provider']).toBe('django');
    expect(init.headers['x-user-ai-key']).toBe('AIzaChaveDjango771234');
    expect(JSON.parse(init.body)).toMatchObject({
      imagemUrl: PNG_SINTETICO,
      enunciado: 'Observe a ilustração da balança.',
      descricaoApoio: 'Balança com dois pratos equilibrados.',
    });
  });

  it('falha fechado sem sessão ativa mesmo se prop temChave=true ou getAIHeaders tentar injetar chave', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="prof-sem-sessao"
        temChave={true}
        getAIHeaders={() => ({ 'x-user-ai-provider': 'gemini', 'x-user-ai-key': 'AIzaBypassProibido' })}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão/i);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Conferir coerência com IA' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão/i);
    expect(arquivoMock.obterPixelsReferencia).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('descarta operação se a sessão mudar SEM rerender durante espera dos headers', async () => {
    let resolverToken;
    autenticarFirebase('prof-a', {
      getIdTokenImpl: () => new Promise((resolve) => { resolverToken = resolve; }),
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="prof-a"
        temChave={true}
        getAIHeaders={() => ({})}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    await waitFor(() => expect(resolverToken).toBeTypeOf('function'));

    // Troca de conta SEM rerender do componente
    autenticarFirebase('prof-b', { token: 'tok-prof-b' });
    await act(async () => {
      resolverToken('tok-prof-a-velho');
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/conta|sessão|mudou/i);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Produzir imagem' })).toBeDisabled();
  });

  it('descarta operação se a sessão mudar SEM rerender durante obtenção de pixels de referência', async () => {
    let resolverPixels;
    autenticarFirebase('prof-a');
    arquivoMock.obterPixelsReferencia.mockImplementationOnce(
      () => new Promise((resolve) => { resolverPixels = resolve; }),
    );
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="prof-a"
        temChave={true}
        getAIHeaders={() => ({})}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Conferir coerência com IA' }));
    await waitFor(() => expect(resolverPixels).toBeTypeOf('function'));

    autenticarFirebase('prof-b');
    await act(async () => {
      resolverPixels(PNG_SINTETICO);
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão/i);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Conferir coerência com IA' })).toBeDisabled();
  });

  it('descarta resposta se a sessão mudar SEM rerender durante fetch ou res.json()', async () => {
    let resolverFetch;
    let resolverJson;
    autenticarFirebase('prof-a');
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => { resolverFetch = resolve; }))
      .mockImplementationOnce(async () => ({
        ok: true,
        json: () => new Promise((resolve) => { resolverJson = resolve; }),
      }));
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    const { unmount } = render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="prof-a"
        temChave={true}
        getAIHeaders={() => ({})}
      />,
    );

    // 1. Troca durante fetch
    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    await waitFor(() => expect(resolverFetch).toBeTypeOf('function'));
    encerrarContaIA();
    await act(async () => {
      resolverFetch({ ok: true, json: async () => ({ imagemUrl: PNG_NOVA, metadados: { width: 1500, height: 1500 } }) });
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão/i);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Produzir imagem' })).toBeDisabled();
    unmount();

    // 2. Nova instância: troca durante res.json()
    autenticarFirebase('prof-a');
    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="prof-a"
        temChave={true}
        getAIHeaders={() => ({})}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    await waitFor(() => expect(resolverJson).toBeTypeOf('function'));
    autenticarFirebase('prof-b');
    await act(async () => {
      resolverJson({ imagemUrl: PNG_NOVA, metadados: { width: 1500, height: 1500 } });
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessão/i);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Produzir imagem' })).toBeDisabled();
  });

  it('evita chamadas duplicadas no duplo clique síncrono e aborta na desmontagem/cancelamento', async () => {
    let capturarSignal;
    autenticarFirebase('prof-a');
    const fetchMock = vi.fn((_url, init) => {
      capturarSignal = init.signal;
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })));
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    const { unmount } = render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="prof-a"
        temChave={true}
        getAIHeaders={() => ({})}
      />,
    );

    const btn = screen.getByRole('button', { name: 'Produzir imagem' });
    fireEvent.click(btn);
    fireEvent.click(btn);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    unmount();
    expect(capturarSignal.aborted).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('preserva imagem anterior na falha e permite retry explícito bem-sucedido', async () => {
    autenticarFirebase('prof-a');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'Falha temporária' }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          imagemUrl: PNG_NOVA,
          metadados: { width: 1500, height: 1500, mime: 'image/png' },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({ imagemUrl: PNG_SINTETICO })}
        onChange={onChange}
        professorId="prof-a"
        temChave={true}
        getAIHeaders={() => ({})}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Falha temporária');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: 'Balança com dois pratos equilibrados.' })).toHaveAttribute('src', PNG_SINTETICO);

    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(onChange.mock.calls[0][0].imagemUrl).toBe(PNG_NOVA);
  });

  it('desenho exato local e manter original funcionam sem sessão ou chave de IA (0 chamadas)', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const onChange = vi.fn();

    render(
      <EditorVisualQuestao
        questao={criarQuestaoBase({
          planoVisual: { tipo: 'contagem', quantidade: 4, larguraCm: 10 },
          visual: { original: { imagemUrl: PNG_SINTETICO, metadados: { width: 1500, height: 1500, mime: 'image/png' } } },
        })}
        onChange={onChange}
        professorId={undefined}
        temChave={false}
        getAIHeaders={() => ({})}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].imagemUrl).toContain('data:image/svg+xml');

    fireEvent.change(screen.getByLabelText('Ação'), { target: { value: 'manter' } });
    fireEvent.click(screen.getByRole('button', { name: 'Produzir imagem' }));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange.mock.calls[1][0].imagemUrl).toBe(PNG_SINTETICO);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
