import React from 'react';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  contaAtual: 'firebase:prof-a',
  authValue: {},
  snapCallback: null,
  unsubSpy: vi.fn(),
  docsByActivity: {},
  setDoc: vi.fn(),
  corrigirAtividade: vi.fn(),
  detectarRespostasSimilares: vi.fn(() => ({ clusters: [], grupos: [] })),
}));

vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('@/lib/auth-context', () => ({
  useOptionalAuth: () => state.authValue,
}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => state.contaAtual,
}));
vi.mock('@/utils/atividades/correcaoIA', () => ({
  corrigirAtividade: (...args) => state.corrigirAtividade(...args),
  detectarRespostasSimilares: (...args) => state.detectarRespostasSimilares(...args),
}));
vi.mock('../../../../frontend/node_modules/firebase/firestore/dist/index.mjs', () => ({
  collection: (_db, name) => ({ collection: name }),
  where: (field, op, value) => ({ field, op, value }),
  query: (col, filter) => ({ col, filter }),
  doc: (_db, col, id) => ({ path: `${col}/${id}` }),
  serverTimestamp: () => 'SERVER_TS',
  setDoc: (...args) => state.setDoc(...args),
  onSnapshot: (q, opcoes, onData) => {
    state.snapCallback = onData;
    const actId = q?.filter?.value;
    const docs = state.docsByActivity[actId] || [];
    onData({
      docs: docs.map((d) => ({
        id: d.id,
        data: () => ({ ...d }),
      })),
    });
    return () => {
      state.unsubSpy(actId);
    };
  },
}));

import { useEntregas } from '@/hooks/atividades/useEntregas';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function emitirSnapshot(docs) {
  act(() => {
    state.snapCallback?.({
      docs: docs.map((d) => ({
        id: d.id,
        data: () => ({ ...d }),
      })),
    });
  });
}

describe('IA-03 B3.3b4a — Origem, concorrência e isolamento em useEntregas.corrigirEntrega', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.contaAtual = 'firebase:prof-a';
    state.authValue = {};
    state.snapCallback = null;
    state.docsByActivity = {
      'atv-1': [
        {
          id: 'ent-1',
          activityId: 'atv-1',
          alunoId: 'al-1',
          turmaId: 't-1',
          bimestre: 3,
          status: 'entregue',
          respostaTexto: 'Resposta secreta do estudante X',
          respostas: { q1: 'Texto do estudante' },
        },
        {
          id: 'ent-2',
          activityId: 'atv-1',
          alunoId: 'al-2',
          turmaId: 't-1',
          bimestre: 3,
          status: 'revisado',
          tipoCorrecao: 'manual',
          notaRevisada: 1.5,
          feedback: 'Feedback manual anterior',
        },
      ],
      'atv-2': [
        {
          id: 'ent-9',
          activityId: 'atv-2',
          alunoId: 'al-9',
          turmaId: 't-2',
          bimestre: 4,
          status: 'entregue',
          respostaTexto: 'Resposta da atividade 2',
        },
      ],
    };
    state.setDoc.mockResolvedValue(undefined);
    state.corrigirAtividade.mockResolvedValue({
      notaFinal: 2,
      notaIA: 2,
      feedback: 'Bom trabalho',
      criterios: [],
      resultados: { q1: { notaObtida: 2 } },
      modelo: 'gemini-sintetico',
      avisos: [],
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('sucesso válido multiquestão e legado preserva payload Firestore, normalização de bimestre, histórico e manual independente', async () => {
    const onNotaChanged = vi.fn();
    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: '3' }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let resMulti;
    await act(async () => {
      resMulti = await result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        questoes: [{ id: 'q1', tipo: 'discursiva', notaMaxima: 2 }],
      });
    });

    expect(resMulti.notaFinal).toBe(2);
    expect(state.setDoc).toHaveBeenNthCalledWith(
      1,
      { path: 'entregas/ent-1' },
      expect.objectContaining({
        status: 'corrigido',
        tipoCorrecao: 'ia',
        penalidadePlagio: false,
        notaFinal: 2,
        notaRevisada: null,
      }),
      { mergeFields: expect.arrayContaining(['resultados', 'notaFinal', 'correcaoAnterior']) },
    );
    expect(onNotaChanged).toHaveBeenNthCalledWith(1, {
      turmaId: 't-1',
      bimestre: 3,
      alunoId: 'al-1',
      notaFinal: 2,
    });

    await act(async () => {
      await result.current.corrigirEntrega('ent-2', {
        id: 'atv-1',
        enunciado: 'Enunciado',
        gabarito: 'Gabarito',
        notaMaxima: 2,
      });
    });

    expect(state.setDoc).toHaveBeenNthCalledWith(
      2,
      { path: 'entregas/ent-2' },
      expect.objectContaining({
        status: 'corrigido',
        tipoCorrecao: 'ia',
        notaFinal: 2,
        correcaoAnterior: expect.objectContaining({ nota: 1.5, tipoCorrecao: 'manual' }),
      }),
      { merge: true },
    );
    expect(result.current.corrigindo).toBeNull();

    // Correção manual permanece independente e preservada
    await act(async () => {
      await result.current.corrigirManualmente(
        'ent-1',
        { notaMaxima: 2 },
        { nota: '1.5', feedback: 'Ajuste manual' },
        'prof-a',
      );
    });
    expect(state.setDoc).toHaveBeenCalledTimes(3);
  });

  it('bloqueia sem bypass quando conta está ausente, deslogada, divergente ou atividade/recorte diverge', async () => {
    const onNotaChanged = vi.fn();

    // 1. Conta ausente no getter
    state.contaAtual = null;
    const { result, rerender } = renderHook(
      ({ actId, recorte }) => useEntregas(actId, onNotaChanged, recorte),
      { initialProps: { actId: 'atv-1', recorte: { turmaId: 't-1', bimestre: 3 } } },
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let res = await act(async () =>
      result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      }),
    );
    expect(res).toBeUndefined();
    expect(state.corrigirAtividade).not.toHaveBeenCalled();

    // 2. AuthProvider indica deslogado (user: null) mesmo se getter ainda estiver sujo
    state.contaAtual = 'firebase:prof-a';
    state.authValue = { user: null };
    rerender({ actId: 'atv-1', recorte: { turmaId: 't-1', bimestre: 3 } });
    res = await act(async () =>
      result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      }),
    );
    expect(res).toBeUndefined();
    expect(state.corrigirAtividade).not.toHaveBeenCalled();

    // 3. AuthProvider divergente do getter
    state.authValue = { user: { uid: 'prof-b', isDjango: false } };
    rerender({ actId: 'atv-1', recorte: { turmaId: 't-1', bimestre: 3 } });
    res = await act(async () =>
      result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      }),
    );
    expect(res).toBeUndefined();
    expect(state.corrigirAtividade).not.toHaveBeenCalled();

    // 4. atividade.id explícito diverge do activityId do hook
    state.authValue = { user: { uid: 'prof-a', isDjango: false } };
    rerender({ actId: 'atv-1', recorte: { turmaId: 't-1', bimestre: 3 } });
    res = await act(async () =>
      result.current.corrigirEntrega('ent-1', {
        id: 'atv-outra',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      }),
    );
    expect(res).toBeUndefined();
    expect(state.corrigirAtividade).not.toHaveBeenCalled();

    // 5. Entrega fora do recorte atual
    res = await act(async () =>
      result.current.corrigirEntrega('ent-9', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      }),
    );
    expect(res).toBeUndefined();
    expect(state.corrigirAtividade).not.toHaveBeenCalled();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaChanged).not.toHaveBeenCalled();
  });

  it('troca de conta e logout sem rerender durante await corrigirAtividade bloqueiam setDoc, erro_correcao e onNotaChanged', async () => {
    const p1 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p1.promise);
    const onNotaChanged = vi.fn();

    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 3 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let prom;
    act(() => {
      prom = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    expect(result.current.corrigindo).toBe('ent-1');

    // Troca silenciosa no getter sem rerender
    state.contaAtual = 'firebase:prof-b';
    let out;
    await act(async () => {
      p1.resolve({ notaFinal: 1.8, notaIA: 1.8, feedback: 'Tardio', modelo: 'gemini' });
      out = await prom;
    });

    expect(out).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaChanged).not.toHaveBeenCalled();
    expect(result.current.corrigindo).toBeNull();

    // Agora logout sem rerender com erro tardio
    state.contaAtual = 'firebase:prof-a';
    const p2 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p2.promise);
    act(() => {
      prom = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    state.contaAtual = null;
    await act(async () => {
      p2.reject(new Error('Falha tardia'));
      out = await prom;
    });

    expect(out).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaChanged).not.toHaveBeenCalled();
  });

  it('troca de conta/logout pelo AuthProvider (A -> B -> A) invalida operação em voo e rejeita callback antigo', async () => {
    const p1 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p1.promise);
    state.authValue = { user: { uid: 'prof-a', isDjango: false } };
    const onNotaChanged = vi.fn();

    const { result, rerender } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 3 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    const callbackAntigo = result.current.corrigirEntrega;
    let prom;
    act(() => {
      prom = callbackAntigo('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });

    // A -> B -> logout -> A
    state.contaAtual = 'firebase:prof-b';
    state.authValue = { user: { uid: 'prof-b', isDjango: false } };
    rerender();
    expect(result.current.corrigindo).toBeNull();

    state.contaAtual = null;
    state.authValue = { user: null };
    rerender();

    state.contaAtual = 'firebase:prof-a';
    state.authValue = { user: { uid: 'prof-a', isDjango: false } };
    rerender();

    // Mesmo após retornar para A, a operação iniciada antes da troca é obsoleta
    let out;
    await act(async () => {
      p1.resolve({ notaFinal: 1.9, notaIA: 1.9, feedback: 'De volta', modelo: 'gemini' });
      out = await prom;
    });
    expect(out).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaChanged).not.toHaveBeenCalled();

    // Closure antiga capturada antes das transições também não dispara nova correção
    let chamadoAntigo;
    await act(async () => {
      chamadoAntigo = await callbackAntigo('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    expect(chamadoAntigo).toBeUndefined();
    expect(state.corrigirAtividade).toHaveBeenCalledTimes(1);
  });

  it('mudança de activityId/turmaId/bimestre, callback antigo e snapshot tardio que remove ou reatribui entrega bloqueiam persistência e onNotaChanged', async () => {
    const p1 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p1.promise);
    const onNotaAntigo = vi.fn();
    const onNotaNovo = vi.fn();

    const { result, rerender } = renderHook(
      ({ actId, cb, rec }) => useEntregas(actId, cb, rec),
      {
        initialProps: {
          actId: 'atv-1',
          cb: onNotaAntigo,
          rec: { turmaId: 't-1', bimestre: 3 },
        },
      },
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    const corrigirRecorteAntigo = result.current.corrigirEntrega;
    let prom;
    act(() => {
      prom = corrigirRecorteAntigo('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });

    // Muda para outra turma/bimestre/callback
    rerender({
      actId: 'atv-1',
      cb: onNotaNovo,
      rec: { turmaId: 't-2', bimestre: 4 },
    });
    expect(result.current.corrigindo).toBeNull();

    let out;
    await act(async () => {
      p1.resolve({ notaFinal: 1.7, notaIA: 1.7, feedback: 'Obs', modelo: 'gemini' });
      out = await prom;
    });
    expect(out).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaAntigo).not.toHaveBeenCalled();
    expect(onNotaNovo).not.toHaveBeenCalled();

    // Rejeita chamada via closure antiga após mudança de recorte
    let outAntigo;
    await act(async () => {
      outAntigo = await corrigirRecorteAntigo('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    expect(outAntigo).toBeUndefined();
    expect(state.corrigirAtividade).toHaveBeenCalledTimes(1);

    // Volta ao recorte original e testa snapshot tardio reatribuindo alunoId de ent-1
    rerender({
      actId: 'atv-1',
      cb: onNotaAntigo,
      rec: { turmaId: 't-1', bimestre: 3 },
    });
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    const p2 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p2.promise);
    act(() => {
      prom = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });

    // Snapshot tardio troca o alunoId da entrega em voo
    emitirSnapshot([
      {
        id: 'ent-1',
        activityId: 'atv-1',
        alunoId: 'al-outro',
        turmaId: 't-1',
        bimestre: 3,
        status: 'entregue',
      },
    ]);

    await act(async () => {
      p2.resolve({ notaFinal: 1.6, notaIA: 1.6, feedback: 'Reatribuída', modelo: 'gemini' });
      out = await prom;
    });
    expect(out).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaAntigo).not.toHaveBeenCalled();

    // Snapshot tardio que remove a entrega em voo também bloqueia
    emitirSnapshot(state.docsByActivity['atv-1']);
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));
    const p3 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p3.promise);
    act(() => {
      prom = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    emitirSnapshot([]);
    await act(async () => {
      p3.resolve({ notaFinal: 1.4, notaIA: 1.4, feedback: 'Removida', modelo: 'gemini' });
      out = await prom;
    });
    expect(out).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaAntigo).not.toHaveBeenCalled();

    // Alteração apenas da prop callback no mesmo recorte preserva o callback capturado da operação
    emitirSnapshot(state.docsByActivity['atv-1']);
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));
    const p4 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p4.promise);
    act(() => {
      prom = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    rerender({
      actId: 'atv-1',
      cb: onNotaNovo,
      rec: { turmaId: 't-1', bimestre: 3 },
    });
    await act(async () => {
      p4.resolve({ notaFinal: 1.9, notaIA: 1.9, feedback: 'Callback original', modelo: 'gemini' });
      out = await prom;
    });
    expect(out?.notaFinal).toBe(1.9);
    expect(onNotaAntigo).toHaveBeenCalledTimes(1);
    expect(onNotaNovo).not.toHaveBeenCalled();
  });

  it('desmontagem invalida aplicação tardia e StrictMode mantém instância legítima operacional', async () => {
    const p1 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p1.promise);
    const onNotaChanged = vi.fn();

    const { result, unmount } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 3 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let prom;
    act(() => {
      prom = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });

    unmount();
    let out;
    await act(async () => {
      p1.resolve({ notaFinal: 2, notaIA: 2, feedback: 'Após desmontagem', modelo: 'gemini' });
      out = await prom;
    });
    expect(out).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaChanged).not.toHaveBeenCalled();

    // StrictMode: efeito monta -> desmonta -> remonta e deve operar normalmente
    state.corrigirAtividade.mockResolvedValueOnce({
      notaFinal: 1.9,
      notaIA: 1.9,
      feedback: 'Strict OK',
      modelo: 'gemini',
    });
    const onNotaStrict = vi.fn();
    const { result: strictRes } = renderHook(
      () => useEntregas('atv-1', onNotaStrict, { turmaId: 't-1', bimestre: 3 }),
      {
        wrapper: ({ children }) => <React.StrictMode>{children}</React.StrictMode>,
      },
    );
    await waitFor(() => expect(strictRes.current.entregas).toHaveLength(2));
    await act(async () => {
      out = await strictRes.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    expect(out?.notaFinal).toBe(1.9);
    expect(state.setDoc).toHaveBeenCalledTimes(1);
    expect(onNotaStrict).toHaveBeenCalledTimes(1);
  });

  it('corrida após await setDoc bloqueia onNotaChanged/sucesso e erro corrente propaga sem vazar resposta em log', async () => {
    const pSet = deferred();
    state.setDoc.mockReturnValueOnce(pSet.promise);
    const onNotaChanged = vi.fn();

    const { result, rerender } = renderHook(
      ({ actId, rec }) => useEntregas(actId, onNotaChanged, rec),
      { initialProps: { actId: 'atv-1', rec: { turmaId: 't-1', bimestre: 3 } } },
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let prom;
    await act(async () => {
      prom = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });
    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(1));

    // Origem muda enquanto setDoc já está em andamento
    rerender({ actId: 'atv-2', rec: { turmaId: 't-2', bimestre: 4 } });

    let out;
    await act(async () => {
      pSet.resolve(undefined);
      out = await prom;
    });
    expect(out).toBeUndefined();
    expect(onNotaChanged).not.toHaveBeenCalled();

    // Erro corrente mantém propagação e registra diagnóstico controlado sem resposta do aluno ou chave
    const erroSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const errSensivel = new Error('Falha AIzaSySegredoRespostaAlunoSecreto');
    errSensivel.code = 'UPSTREAM_502';
    state.corrigirAtividade.mockRejectedValueOnce(errSensivel);
    state.setDoc.mockResolvedValue(undefined);

    await waitFor(() => expect(result.current.entregas).toHaveLength(1));
    await act(async () => {
      await expect(
        result.current.corrigirEntrega('ent-9', {
          id: 'atv-2',
          enunciado: 'E2',
          gabarito: 'G2',
          notaMaxima: 2,
        }),
      ).rejects.toThrow('Falha AIzaSySegredoRespostaAlunoSecreto');
    });

    expect(state.setDoc).toHaveBeenLastCalledWith(
      { path: 'entregas/ent-9' },
      { status: 'erro_correcao' },
      { merge: true },
    );
    const serializadoLogs = erroSpy.mock.calls.flat().map((v) => String(v)).join(' ');
    expect(serializadoLogs).not.toContain('AIzaSy');
    expect(serializadoLogs).not.toContain('Resposta da atividade 2');
    expect(erroSpy.mock.calls[0].some((arg) => arg === errSensivel)).toBe(false);
  });

  it('trava síncrona impede duplo clique e finally antigo não limpa corrigindo da operação nova', async () => {
    const pOp1 = deferred();
    const pOp2 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(pOp1.promise).mockReturnValueOnce(pOp2.promise);
    const onNotaChanged = vi.fn();

    const { result, rerender } = renderHook(
      ({ rec }) => useEntregas('atv-1', onNotaChanged, rec),
      { initialProps: { rec: { turmaId: 't-1', bimestre: 3 } } },
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let prom1;
    let promDupla;
    act(() => {
      prom1 = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
      promDupla = result.current.corrigirEntrega('ent-2', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 2,
      });
    });

    expect(state.corrigirAtividade).toHaveBeenCalledTimes(1);
    expect(result.current.corrigindo).toBe('ent-1');
    await expect(promDupla).resolves.toBeUndefined();

    // Troca de contexto (outra conta) inicia nova operação legítima enquanto pOp1 ainda está pendente
    state.docsByActivity['atv-1'].push({
      id: 'ent-3',
      activityId: 'atv-1',
      alunoId: 'al-3',
      turmaId: 't-2',
      bimestre: 3,
      status: 'entregue',
    });
    emitirSnapshot(state.docsByActivity['atv-1']);
    rerender({ rec: { turmaId: 't-2', bimestre: 3 } });
    await waitFor(() => expect(result.current.entregas.some((e) => e.id === 'ent-3')).toBe(true));

    let prom2;
    act(() => {
      prom2 = result.current.corrigirEntrega('ent-3', {
        id: 'atv-1',
        enunciado: 'E3',
        gabarito: 'G3',
        notaMaxima: 2,
      });
    });
    expect(state.corrigirAtividade).toHaveBeenCalledTimes(2);
    expect(result.current.corrigindo).toBe('ent-3');

    // Quando op1 termina depois, seu finally NÃO pode apagar o estado da op2
    await act(async () => {
      pOp1.resolve({ notaFinal: 1.1, notaIA: 1.1, feedback: 'Antiga', modelo: 'gemini' });
      await prom1;
    });
    expect(result.current.corrigindo).toBe('ent-3');
    expect(state.setDoc).not.toHaveBeenCalled();

    // Agora op2 conclui normalmente
    await act(async () => {
      pOp2.resolve({ notaFinal: 2, notaIA: 2, feedback: 'Nova OK', modelo: 'gemini' });
      await prom2;
    });
    expect(result.current.corrigindo).toBeNull();
    expect(state.setDoc).toHaveBeenCalledTimes(1);
    expect(onNotaChanged).toHaveBeenCalledTimes(1);
  });
});
