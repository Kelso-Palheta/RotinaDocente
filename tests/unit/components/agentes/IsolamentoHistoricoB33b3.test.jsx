import React from 'react';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseMock = vi.hoisted(() => ({
  auth: { currentUser: null },
}));
const apiMock = vi.hoisted(() => ({
  api: { getTokens: vi.fn(() => ({ access: null })) },
}));

vi.mock('@/lib/firebase', () => firebaseMock);
vi.mock('@/lib/api-client', () => apiMock);

import { useAgentChat } from '@/hooks/agentes/useAgentChat';
import { AIConfig } from '@/dominio/ai/AIConfig';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import {
  encerrarContaIA,
  registrarContaDjangoIA,
  registrarContaFirebaseIA,
} from '@/infraestrutura/ai/sessaoClienteIA';

const msg = (role, content) => ({ role, content });
const respostaOk = (content) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

function autenticarFirebase(uid, { getIdTokenImpl, token = `tok-${uid}` } = {}) {
  const getIdToken = vi.fn(getIdTokenImpl || (async () => token));
  firebaseMock.auth.currentUser = { uid, getIdToken };
  apiMock.api.getTokens.mockReturnValue({ access: null });
  registrarContaFirebaseIA(uid);
  new AIConfigContaRepository().salvarLocal(
    new AIConfig({ provider: 'gemini', apiKey: `AIzaSintetica_${uid}_1234`, model: 'gemini-2.5-flash' }),
    `firebase:${uid}`,
  );
  return { getIdToken };
}

function autenticarDjango(uid, access = `jwt-sintetico-${uid}`) {
  firebaseMock.auth.currentUser = null;
  apiMock.api.getTokens.mockReturnValue({ access });
  registrarContaDjangoIA(uid, access);
  new AIConfigContaRepository().salvarLocal(
    new AIConfig({ provider: 'gemini', apiKey: `AIzaSinteticaDj_${uid}_1234`, model: 'gemini-2.5-flash' }),
    `django:${uid}`,
  );
}

describe('IA-03 B3.3b3a — Isolamento por conta no useAgentChat real', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    encerrarContaIA();
    firebaseMock.auth.currentUser = null;
    apiMock.api.getTokens.mockReturnValue({ access: null });
  });

  afterEach(() => {
    cleanup();
    encerrarContaIA();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('isola A vs B e Firebase vs Django com mesmo UID, sem apagar conversas alheias e recarregando ao retornar', async () => {
    const chaveFb123 = 'agente_history_v2:firebase%3A123:ensino-medio';
    const chaveDj123 = 'agente_history_v2:django%3A123:ensino-medio';
    const chaveFbOther = 'agente_history_v2:firebase%3Aprof-b:ensino-medio';

    localStorage.setItem(chaveFb123, JSON.stringify([msg('user', 'Conversa Firebase 123')]));
    localStorage.setItem(chaveDj123, JSON.stringify([msg('user', 'Conversa Django 123')]));
    localStorage.setItem(chaveFbOther, JSON.stringify([msg('user', 'Conversa Prof B')]));

    autenticarFirebase('123');
    const { result, unmount } = renderHook(() => useAgentChat('ensino-medio'));
    expect(result.current.hasValidSession).toBe(true);
    expect(result.current.messages).toEqual([msg('user', 'Conversa Firebase 123')]);
    unmount();

    autenticarDjango('123');
    const dj = renderHook(() => useAgentChat('ensino-medio'));
    expect(dj.result.current.messages).toEqual([msg('user', 'Conversa Django 123')]);

    vi.stubGlobal('fetch', vi.fn(async () => respostaOk('Resposta Django 123')));
    act(() => {
      dj.result.current.sendMessage('Nova pergunta Django');
      dj.result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      await dj.result.current.confirmarEnvioRevisado();
    });
    expect(JSON.parse(localStorage.getItem(chaveDj123))).toEqual([
      msg('user', 'Conversa Django 123'),
      msg('user', 'Nova pergunta Django'),
      msg('assistant', 'Resposta Django 123'),
    ]);
    // Firebase:123 e Prof B permaneceram intactos
    expect(JSON.parse(localStorage.getItem(chaveFb123))).toEqual([msg('user', 'Conversa Firebase 123')]);
    expect(JSON.parse(localStorage.getItem(chaveFbOther))).toEqual([msg('user', 'Conversa Prof B')]);
    dj.unmount();

    // Logout não apaga nenhuma conta; ao voltar para Firebase:123 recarrega apenas a dele
    encerrarContaIA();
    firebaseMock.auth.currentUser = null;
    apiMock.api.getTokens.mockReturnValue({ access: null });
    const semSessao = renderHook(() => useAgentChat('ensino-medio'));
    expect(semSessao.result.current.hasValidSession).toBe(false);
    expect(semSessao.result.current.messages).toEqual([]);
    semSessao.unmount();

    autenticarFirebase('123');
    const retornoFb = renderHook(() => useAgentChat('ensino-medio'));
    expect(retornoFb.result.current.messages).toEqual([msg('user', 'Conversa Firebase 123')]);
  });

  it('sem sessão válida bloqueia leitura, gravação, limpeza e envio sem criar namespace vazio/null', async () => {
    localStorage.setItem('agente_history_ensino-medio', JSON.stringify([msg('user', 'Legado')]));
    localStorage.setItem('agente_history_v2:null:ensino-medio', JSON.stringify([msg('user', 'Lixo')]));

    const getSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');
    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAgentChat('ensino-medio'));

    expect(result.current.hasValidSession).toBe(false);
    expect(result.current.messages).toEqual([]);
    expect(getSpy).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.sendMessage('Pergunta sem login');
      await result.current.retryLastMessage();
      result.current.clearHistory();
    });

    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem('agente_history_v2::ensino-medio')).toBeNull();
  });

  it('mantém histórico e backup legados globais byte a byte intactos e INATIVOS durante envio, limpeza e corrupção', async () => {
    const legadoBruto = JSON.stringify([msg('user', 'Dado legado global secreto')]);
    const legadoBackupBruto = '{"bruto":"legado_invalido"}';
    localStorage.setItem('agente_history_ensino-medio', legadoBruto);
    localStorage.setItem('agente_history_backup_ensino-medio', legadoBackupBruto);

    const chaveCorrompida = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const backupNovo = 'agente_history_backup_v2:firebase%3Aprof-a:ensino-medio';
    localStorage.setItem(chaveCorrompida, '{json quebrado');

    autenticarFirebase('prof-a');
    const fetchMock = vi.fn(async () => respostaOk('Resposta nova'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAgentChat('ensino-medio'));

    // Não lê nem envia legado; corrupção da conta A vai apenas para backup_v2 de A
    expect(result.current.messages).toEqual([]);
    expect(localStorage.getItem(backupNovo)).toBe('{json quebrado');

    act(() => {
      result.current.sendMessage('Pergunta da conta A');
      result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });

    const corpo = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(JSON.stringify(corpo)).not.toContain('Dado legado global secreto');
    expect(corpo.messages).toEqual([msg('user', 'Pergunta da conta A')]);

    act(() => result.current.clearHistory());
    expect(localStorage.getItem(chaveCorrompida)).toBeNull();
    // clearHistory afeta somente chave ativa da conta/agente; preserva backup_v2 e chaves legadas
    expect(localStorage.getItem(backupNovo)).toBe('{json quebrado');
    expect(localStorage.getItem('agente_history_ensino-medio')).toBe(legadoBruto);
    expect(localStorage.getItem('agente_history_backup_ensino-medio')).toBe(legadoBackupBruto);
  });

  it('troca ou encerramento de sessão SEM rerender bloqueia sendMessage, retryLastMessage e clearHistory sem I/O ou fetch', async () => {
    autenticarFirebase('prof-a');
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const chaveB = 'agente_history_v2:firebase%3Aprof-b:ensino-medio';
    localStorage.setItem(chaveA, JSON.stringify([msg('user', 'Pergunta anterior A')]));
    localStorage.setItem(chaveB, JSON.stringify([msg('user', 'Conversa B intacta')]));

    const fetchMock = vi.fn(async () => respostaOk('Nao deve enviar'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    expect(result.current.messages).toEqual([msg('user', 'Pergunta anterior A')]);

    // Troca para B sem rerender do hook
    autenticarFirebase('prof-b');

    const getSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');
    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem');

    await act(async () => {
      await result.current.sendMessage('Pergunta na instancia obsoleta');
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(getSpy).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
    expect(result.current.error).toMatch(/sessão|recarregue/i);

    // Nova instancia também bloqueia retryLastMessage e clearHistory após troca
    cleanup();
    autenticarFirebase('prof-a');
    localStorage.setItem(chaveA, JSON.stringify([msg('user', 'Pendente A')]));
    const inst2 = renderHook(() => useAgentChat('ensino-medio'));
    autenticarFirebase('prof-b');
    removeSpy.mockClear();
    setSpy.mockClear();
    await act(async () => {
      await inst2.result.current.retryLastMessage();
      inst2.result.current.clearHistory();
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem(chaveA))).toEqual([msg('user', 'Pendente A')]);
    expect(JSON.parse(localStorage.getItem(chaveB))).toEqual([msg('user', 'Conversa B intacta')]);
  });

  it('troca de sessão durante await de headers, fetch e res.json() descarta operação sem gravar nem misturar contas', async () => {
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const chaveB = 'agente_history_v2:firebase%3Aprof-b:ensino-medio';

    // 1) Durante await de getIdToken/headers
    let resolverToken;
    autenticarFirebase('prof-a', {
      getIdTokenImpl: () => new Promise((resolve) => { resolverToken = resolve; }),
    });
    const fetchMock1 = vi.fn();
    vi.stubGlobal('fetch', fetchMock1);

    const h1 = renderHook(() => useAgentChat('ensino-medio'));
    let p1;
    act(() => {
      h1.result.current.sendMessage('Pergunta 1');
      h1.result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      p1 = h1.result.current.confirmarEnvioRevisado();
    });
    await waitFor(() => expect(resolverToken).toBeTypeOf('function'));

    autenticarFirebase('prof-b');
    await act(async () => {
      resolverToken('tok-prof-a-antigo');
      await p1;
    });

    expect(fetchMock1).not.toHaveBeenCalled();
    expect(localStorage.getItem(chaveB)).toBeNull();
    expect(h1.result.current.messages).toEqual([]);
    h1.unmount();
    localStorage.clear();

    // 2) Durante await de fetch
    let resolverFetch;
    autenticarFirebase('prof-a');
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((resolve) => { resolverFetch = resolve; })),
    );

    const h2 = renderHook(() => useAgentChat('ensino-medio'));
    let p2;
    act(() => {
      h2.result.current.sendMessage('Pergunta 2');
      h2.result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      p2 = h2.result.current.confirmarEnvioRevisado();
    });
    await waitFor(() => expect(resolverFetch).toBeTypeOf('function'));

    autenticarFirebase('prof-b');
    await act(async () => {
      resolverFetch(respostaOk('Resposta tardia fetch'));
      await p2;
    });

    expect(JSON.parse(localStorage.getItem(chaveA))).toEqual([msg('user', 'Pergunta 2')]);
    expect(localStorage.getItem(chaveB)).toBeNull();
    expect(h2.result.current.messages).toEqual([]);
    h2.unmount();
    localStorage.clear();

    // 3) Durante await de res.json()
    let resolverJson;
    autenticarFirebase('prof-a');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: () => new Promise((resolve) => { resolverJson = resolve; }),
      })),
    );

    const h3 = renderHook(() => useAgentChat('ensino-medio'));
    let p3;
    act(() => {
      h3.result.current.sendMessage('Pergunta 3');
      h3.result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      p3 = h3.result.current.confirmarEnvioRevisado();
    });
    await waitFor(() => expect(resolverJson).toBeTypeOf('function'));

    autenticarFirebase('prof-b');
    await act(async () => {
      resolverJson({ choices: [{ message: { content: 'Resposta tardia JSON' } }] });
      await p3;
    });

    expect(JSON.parse(localStorage.getItem(chaveA))).toEqual([msg('user', 'Pergunta 3')]);
    expect(localStorage.getItem(chaveB)).toBeNull();
    expect(h3.result.current.messages).toEqual([]);
  });

  it('bloqueia duplo clique síncrono antes do rerender e preserves backup/quota/StrictMode isolados', async () => {
    autenticarFirebase('prof-a');
    let resolverFetch;
    const fetchMock = vi.fn(() => new Promise((resolve) => { resolverFetch = resolve; }));
    vi.stubGlobal('fetch', fetchMock);

    const wrapper = ({ children }) => <React.StrictMode>{children}</React.StrictMode>;
    const { result } = renderHook(() => useAgentChat('ensino-medio'), { wrapper });

    act(() => {
      result.current.sendMessage('Clique duplo');
      result.current.alternarConfirmacaoRevisao(true);
    });
    let p1;
    let p2;
    await act(async () => {
      p1 = result.current.confirmarEnvioRevisado();
      p2 = result.current.confirmarEnvioRevisado();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolverFetch(respostaOk('Resposta única'));
      await Promise.all([p1, p2]);
    });

    expect(result.current.messages).toEqual([
      msg('user', 'Clique duplo'),
      msg('assistant', 'Resposta única'),
    ]);
  });

  it('isola corrupção, falha de backup e falta de quota exclusivamente na conta ativa', async () => {
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const backupA = 'agente_history_backup_v2:firebase%3Aprof-a:ensino-medio';
    const chaveB = 'agente_history_v2:firebase%3Aprof-b:ensino-medio';
    const backupB = 'agente_history_backup_v2:firebase%3Aprof-b:ensino-medio';

    localStorage.setItem(chaveA, '{"invalido"');
    localStorage.setItem(chaveB, JSON.stringify([msg('user', 'Histórico B íntegro')]));
    localStorage.setItem(backupB, 'backup-b-original');

    // Falha no backup de A preserva original em A e não toca em B
    const originalSetItem = Storage.prototype.setItem;
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (k, v) {
      if (k === backupA || k === chaveA) {
        throw new DOMException('Quota excedida', 'QuotaExceededError');
      }
      return originalSetItem.call(this, k, v);
    });

    autenticarFirebase('prof-a');
    vi.stubGlobal('fetch', vi.fn(async () => respostaOk('Resposta em memória')));
    const { result } = renderHook(() => useAgentChat('ensino-medio'));

    expect(result.current.messages).toEqual([]);
    expect(localStorage.getItem(chaveA)).toBe('{"invalido"');
    expect(result.current.storageNotice?.type).toBe('recovery');
    expect(localStorage.getItem(backupB)).toBe('backup-b-original');
    expect(JSON.parse(localStorage.getItem(chaveB))).toEqual([msg('user', 'Histórico B íntegro')]);

    // Envio sob quota ainda funciona em memória sem corromper B
    setSpy.mockRestore();
    const setSpy2 = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (k, v) {
      if (k === chaveA) {
        throw new DOMException('Quota excedida', 'QuotaExceededError');
      }
      return originalSetItem.call(this, k, v);
    });
    act(() => {
      result.current.sendMessage('Em memória A');
      result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });
    expect(result.current.messages).toEqual([
      msg('user', 'Em memória A'),
      msg('assistant', 'Resposta em memória'),
    ]);
    expect(JSON.parse(localStorage.getItem(chaveB))).toEqual([msg('user', 'Histórico B íntegro')]);
    setSpy2.mockRestore();
  });

  it('clearHistory e falha tardia de operação anterior não recriam chave apagada nem liberam loading de envio mais novo', async () => {
    autenticarFirebase('prof-a');
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const rejeicoes = [];
    const sinais = [];
    let resolverSegunda;

    const fetchMock = vi
      .fn()
      .mockImplementationOnce((_url, init) => {
        sinais.push(init?.signal);
        return new Promise((_resolve, reject) => {
          rejeicoes.push(reject);
        });
      })
      .mockImplementationOnce((_url, init) => {
        sinais.push(init?.signal);
        return new Promise((resolve) => {
          resolverSegunda = resolve;
        });
      });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAgentChat('ensino-medio'));

    let p1;
    act(() => {
      result.current.sendMessage('Envio 1 abortado');
      result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      p1 = result.current.confirmarEnvioRevisado();
    });
    expect(sinais[0]?.aborted).toBe(false);

    act(() => result.current.clearHistory());
    expect(sinais[0]?.aborted).toBe(true);
    expect(localStorage.getItem(chaveA)).toBeNull();
    expect(result.current.isLoading).toBe(false);

    let p2;
    act(() => {
      result.current.sendMessage('Envio 2 vigente');
      result.current.alternarConfirmacaoRevisao(true);
    });
    await act(async () => {
      p2 = result.current.confirmarEnvioRevisado();
    });
    expect(result.current.isLoading).toBe(true);

    // Erro/finally tardio do envio 1 não destrava envio 2 nem polui estado
    await act(async () => {
      rejeicoes[0](new Error('Falha tardia do envio 1'));
      await p1;
    });
    expect(result.current.isLoading).toBe(true);
    expect(result.current.error).toBeNull();

    await act(async () => {
      resolverSegunda(respostaOk('Resposta 2 válida'));
      await p2;
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.messages).toEqual([
      msg('user', 'Envio 2 vigente'),
      msg('assistant', 'Resposta 2 válida'),
    ]);
  });
});
