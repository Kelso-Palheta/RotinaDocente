import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  contaAtual: 'firebase:prof-eco-erro',
  snapshotCb: null,
  docs: [],
  setDoc: vi.fn(),
  corrigirAtividade: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => state.contaAtual,
}));
vi.mock('@/utils/atividades/correcaoIA', () => ({
  corrigirAtividade: (...args) => state.corrigirAtividade(...args),
  detectarRespostasSimilares: () => ({ clusters: [], grupos: [] }),
}));
vi.mock('../../../../frontend/node_modules/firebase/firestore/dist/index.mjs', () => ({
  collection: () => ({}),
  query: () => ({}),
  where: () => ({}),
  doc: (_db, col, id) => ({ path: `${col}/${id}` }),
  serverTimestamp: () => 'SERVER_TS',
  setDoc: (...args) => state.setDoc(...args),
  onSnapshot: (_q, opcoes, cb) => {
    state.snapshotCb = cb;
    cb({
      docs: state.docs.map((d) => ({ id: d.id, data: () => ({ ...d }) })),
    });
    return () => {};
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

function publicarSnapshot(docs) {
  state.docs = docs.map((d) => ({ ...d }));
  act(() => {
    state.snapshotCb?.({
      docs: state.docs.map((d) => ({ id: d.id, data: () => ({ ...d }) })),
    });
  });
}

describe('IA-03 B3.3b4a Correção P2 — Eco do próprio erro_correcao vs alterações concorrentes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.contaAtual = 'firebase:prof-eco-erro';
    state.snapshotCb = null;
    state.docs = [
      {
        id: 'ent-1',
        activityId: 'atv-1',
        alunoId: 'al-1',
        turmaId: 't-1',
        bimestre: 1,
        status: 'entregue',
        respostaTexto: 'Resposta sintética do aluno',
      },
    ];
    state.setDoc.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('eco legítimo de status erro_correcao (com metadado irrelevante de UI) antes de setDoc resolver preserva propagação do erro corrente', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onNotaChanged = vi.fn();
    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 1 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(1));

    const falha = new Error('Falha controlada de IA');
    falha.code = 'AI_UPSTREAM_TIMEOUT';
    state.corrigirAtividade.mockRejectedValueOnce(falha);
    state.setDoc.mockImplementationOnce(async (_ref, patch) => {
      publicarSnapshot([{ ...state.docs[0], ...patch, atualizadoEmUI: 123 }]);
    });

    let erroRecebido;
    await act(async () => {
      try {
        await result.current.corrigirEntrega('ent-1', {
          id: 'atv-1',
          enunciado: 'Questão sintética',
          gabarito: 'Critério sintético',
          notaMaxima: 10,
        });
      } catch (err) {
        erroRecebido = err;
      }
    });

    expect(state.setDoc).toHaveBeenCalledTimes(1);
    expect(state.setDoc.mock.calls[0][1]).toEqual({ status: 'erro_correcao' });
    expect(onNotaChanged).not.toHaveBeenCalled();
    expect(erroRecebido).toBe(falha);
    expect(result.current.corrigindo).toBeNull();
  });

  it('atualização humana concorrente ou edição da resposta durante await setDoc({ status: erro_correcao }) descarta erro obsoleto sem propagar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onNotaChanged = vi.fn();
    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 1 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(1));

    // Caso 2a: Professor grava revisão humana concorrente enquanto await setDoc(erro_correcao) aguarda
    const writeErr1 = deferred();
    state.corrigirAtividade.mockRejectedValueOnce(new Error('Falha IA tardia 1'));
    state.setDoc.mockImplementationOnce(() => writeErr1.promise);

    let op1;
    act(() => {
      op1 = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'Questão sintética',
        gabarito: 'Critério',
        notaMaxima: 10,
      });
    });

    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(1));

    publicarSnapshot([
      {
        ...state.docs[0],
        status: 'revisado',
        tipoCorrecao: 'manual',
        notaRevisada: 9,
        notaFinal: 9,
        revisadaPorId: 'prof-humano',
      },
    ]);

    let erro1;
    let retorno1;
    await act(async () => {
      writeErr1.resolve(undefined);
      try {
        retorno1 = await op1;
      } catch (err) {
        erro1 = err;
      }
    });

    expect(erro1).toBeUndefined();
    expect(retorno1).toBeUndefined();
    expect(onNotaChanged).not.toHaveBeenCalled();

    // Caso 2b: Mesmo que snapshot venha com status 'erro_correcao', alteração em respostaTexto ou notaRevisada impede aceitar como eco próprio
    publicarSnapshot([
      {
        id: 'ent-1',
        activityId: 'atv-1',
        alunoId: 'al-1',
        turmaId: 't-1',
        bimestre: 1,
        status: 'entregue',
        respostaTexto: 'Resposta base 2',
      },
    ]);

    const writeErr2 = deferred();
    state.corrigirAtividade.mockRejectedValueOnce(new Error('Falha IA tardia 2'));
    state.setDoc.mockImplementationOnce(() => writeErr2.promise);

    let op2;
    act(() => {
      op2 = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'Questão sintética',
        gabarito: 'Critério',
        notaMaxima: 10,
      });
    });

    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(2));

    publicarSnapshot([
      {
        ...state.docs[0],
        status: 'erro_correcao',
        respostaTexto: 'Resposta alterada pelo aluno durante espera de erro',
        notaRevisada: 8,
      },
    ]);

    let erro2;
    let retorno2;
    await act(async () => {
      writeErr2.resolve(undefined);
      try {
        retorno2 = await op2;
      } catch (err) {
        erro2 = err;
      }
    });

    expect(erro2).toBeUndefined();
    expect(retorno2).toBeUndefined();
    expect(onNotaChanged).not.toHaveBeenCalled();
  });

  it('logout sem rerender ou mudança de recorte durante await setDoc({ status: erro_correcao }) descarta erro mesmo com eco exato do snapshot', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onNotaChanged = vi.fn();

    // Caso 3a: Logout sem rerender durante await setDoc(erro_correcao)
    const { result, rerender } = renderHook(
      ({ bimestre }) => useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre }),
      { initialProps: { bimestre: 1 } },
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(1));

    const writeErr1 = deferred();
    state.corrigirAtividade.mockRejectedValueOnce(new Error('Falha IA antes do logout'));
    state.setDoc.mockImplementationOnce((_ref, patch) => {
      publicarSnapshot([{ ...state.docs[0], ...patch }]);
      return writeErr1.promise;
    });

    let op1;
    act(() => {
      op1 = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'Questão sintética',
        gabarito: 'Critério',
        notaMaxima: 10,
      });
    });

    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(1));
    state.contaAtual = null;

    let erro1;
    let retorno1;
    await act(async () => {
      writeErr1.resolve(undefined);
      try {
        retorno1 = await op1;
      } catch (err) {
        erro1 = err;
      }
    });

    expect(erro1).toBeUndefined();
    expect(retorno1).toBeUndefined();

    // Caso 3b: Mudança de recorte durante await setDoc(erro_correcao)
    state.contaAtual = 'firebase:prof-eco-erro';
    publicarSnapshot([
      {
        id: 'ent-1',
        activityId: 'atv-1',
        alunoId: 'al-1',
        turmaId: 't-1',
        bimestre: 1,
        status: 'entregue',
        respostaTexto: 'Resposta sintética do aluno',
      },
    ]);
    await waitFor(() => expect(result.current.entregas).toHaveLength(1));

    const writeErr2 = deferred();
    state.corrigirAtividade.mockRejectedValueOnce(new Error('Falha IA antes de trocar bimestre'));
    state.setDoc.mockImplementationOnce((_ref, patch) => {
      publicarSnapshot([{ ...state.docs[0], ...patch }]);
      return writeErr2.promise;
    });

    let op2;
    act(() => {
      op2 = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'Questão sintética',
        gabarito: 'Critério',
        notaMaxima: 10,
      });
    });

    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(2));
    rerender({ bimestre: 2 });

    let erro2;
    let retorno2;
    await act(async () => {
      writeErr2.resolve(undefined);
      try {
        retorno2 = await op2;
      } catch (err) {
        erro2 = err;
      }
    });

    expect(erro2).toBeUndefined();
    expect(retorno2).toBeUndefined();
    expect(onNotaChanged).not.toHaveBeenCalled();
  });

  it('falha quando entrega já estava corrigida/revisada antes do clique não grava erro_correcao, preserva nota e propaga erro apenas se snapshot não divergir externamente', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onNotaChanged = vi.fn();

    // Subcaso 4a: Entrega já revisada antes do clique; falha propaga erro original sem chamar setDoc
    publicarSnapshot([
      {
        id: 'ent-1',
        activityId: 'atv-1',
        alunoId: 'al-1',
        turmaId: 't-1',
        bimestre: 1,
        status: 'revisado',
        tipoCorrecao: 'manual',
        notaFinal: 8.5,
        notaRevisada: 8.5,
        revisadaPorId: 'prof-anterior',
        respostaTexto: 'Resposta revisada previamente',
      },
    ]);

    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 1 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(1));

    const falhaPreExistente = new Error('Erro de rede ao reprocessar revisada');
    state.corrigirAtividade.mockRejectedValueOnce(falhaPreExistente);

    let erroRecebido;
    await act(async () => {
      try {
        await result.current.corrigirEntrega('ent-1', {
          id: 'atv-1',
          enunciado: 'Questão sintética',
          gabarito: 'Critério',
          notaMaxima: 10,
        });
      } catch (err) {
        erroRecebido = err;
      }
    });

    expect(state.setDoc).not.toHaveBeenCalled();
    expect(erroRecebido).toBe(falhaPreExistente);
    expect(result.current.entregas[0].status).toBe('revisado');
    expect(result.current.entregas[0].notaFinal).toBe(8.5);
    expect(onNotaChanged).not.toHaveBeenCalled();

    // Subcaso 4b: Entrega já 'corrigido' antes do clique (não escreve erro_correcao), mas snapshot externo muda status para 'erro_correcao' durante a chamada -> não tolerar como eco próprio
    publicarSnapshot([
      {
        id: 'ent-1',
        activityId: 'atv-1',
        alunoId: 'al-1',
        turmaId: 't-1',
        bimestre: 1,
        status: 'corrigido',
        tipoCorrecao: 'ia',
        notaFinal: 7.5,
        respostaTexto: 'Resposta já corrigida',
      },
    ]);

    const iaPromise = deferred();
    state.corrigirAtividade.mockReturnValueOnce(iaPromise.promise);

    let opExterna;
    act(() => {
      opExterna = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'Questão sintética',
        gabarito: 'Critério',
        notaMaxima: 10,
      });
    });

    publicarSnapshot([
      {
        ...state.docs[0],
        status: 'erro_correcao',
      },
    ]);

    let erroExterno;
    let retornoExterno;
    await act(async () => {
      iaPromise.reject(new Error('Falha posterior a mudança externa de status'));
      try {
        retornoExterno = await opExterna;
      } catch (err) {
        erroExterno = err;
      }
    });

    expect(state.setDoc).not.toHaveBeenCalled();
    expect(erroExterno).toBeUndefined();
    expect(retornoExterno).toBeUndefined();
  });

  it('controle positivo: correção bem-sucedida com eco imediato do próprio setDoc preserva callback e retorno normal', async () => {
    const onNotaChanged = vi.fn();
    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 1 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(1));

    const respostaIA = {
      notaIA: 9,
      notaFinal: 9,
      feedback: 'Excelente desenvolvimento sintético',
      criterios: [{ nome: 'Clareza', nota: 9, comentario: 'Consistente' }],
      modelo: 'gemini',
    };
    state.corrigirAtividade.mockResolvedValueOnce(respostaIA);
    state.setDoc.mockImplementationOnce(async (_ref, patch) => {
      publicarSnapshot([{ ...state.docs[0], ...patch, corrigidoEm: { toMillis: () => 1700000000000 } }]);
    });

    let retorno;
    await act(async () => {
      retorno = await result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'Questão sintética',
        gabarito: 'Critério',
        notaMaxima: 10,
      });
    });

    expect(retorno).toEqual(respostaIA);
    expect(onNotaChanged).toHaveBeenCalledTimes(1);
    expect(onNotaChanged).toHaveBeenCalledWith({
      turmaId: 't-1',
      bimestre: 1,
      alunoId: 'al-1',
      notaFinal: 9,
    });
  });
});
