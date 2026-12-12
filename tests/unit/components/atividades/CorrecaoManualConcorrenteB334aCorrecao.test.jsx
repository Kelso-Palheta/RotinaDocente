import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  contaAtual: 'firebase:prof-concorrencia',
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

describe('IA-03 B3.3b4a Correção P1 — Versão de correção/entrada e eco do próprio setDoc', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.contaAtual = 'firebase:prof-concorrencia';
    state.snapshotCb = null;
    state.docs = [
      {
        id: 'ent-1',
        activityId: 'atv-1',
        alunoId: 'al-1',
        turmaId: 't-1',
        bimestre: 2,
        status: 'entregue',
        respostaTexto: 'Resposta original do aluno',
        respostas: { q1: 'Resposta Q1 original' },
      },
      {
        id: 'ent-2',
        activityId: 'atv-1',
        alunoId: 'al-2',
        turmaId: 't-1',
        bimestre: 2,
        status: 'entregue',
        respostaTexto: 'Outra entrega',
      },
    ];
    state.setDoc.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('alteração da resposta do aluno durante await corrigirAtividade descarta resultado e erro sem setDoc ou callback', async () => {
    const onNotaChanged = vi.fn();
    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 2 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    // Caso 1: respostaTexto alterada e IA resolve depois
    const p1 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p1.promise);
    let op1;
    act(() => {
      op1 = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E1',
        gabarito: 'G1',
        notaMaxima: 10,
      });
    });

    publicarSnapshot([
      { ...state.docs[0], respostaTexto: 'Resposta editada depois do clique' },
      state.docs[1],
    ]);

    let res1;
    await act(async () => {
      p1.resolve({ notaIA: 4, notaFinal: 4, feedback: 'Velho', criterios: [], modelo: 'gemini' });
      res1 = await op1;
    });
    expect(res1).toBeUndefined();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaChanged).not.toHaveBeenCalled();

    // Caso 2: respostas multiquestão alteradas e IA rejeita depois -> sem erro_correcao
    const p2 = deferred();
    state.corrigirAtividade.mockReturnValueOnce(p2.promise);
    let op2;
    act(() => {
      op2 = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        questoes: [{ id: 'q1', tipo: 'discursiva', notaMaxima: 10 }],
      });
    });

    publicarSnapshot([
      { ...state.docs[0], respostas: { q1: 'Resposta Q1 atualizada pelo aluno' } },
      state.docs[1],
    ]);

    let erroCapturado = null;
    await act(async () => {
      p2.reject(new Error('Falha após alteração de resposta'));
      try {
        await op2;
      } catch (err) {
        erroCapturado = err;
      }
    });
    expect(erroCapturado).toBeNull();
    expect(state.setDoc).not.toHaveBeenCalled();
    expect(onNotaChanged).not.toHaveBeenCalled();
  });

  it('sucesso normal com eco do próprio setDoc publicado em onSnapshot antes de setDoc resolver preserva callback e retorno', async () => {
    const pSetLegado = deferred();
    state.corrigirAtividade.mockResolvedValueOnce({
      notaIA: 8.5,
      notaFinal: 8.5,
      feedback: 'Bom argumento',
      criterios: [{ nome: 'Coesão', nota: 8.5 }],
      modelo: 'gemini-sintetico',
    });
    state.setDoc.mockReturnValueOnce(pSetLegado.promise);

    const onNotaChanged = vi.fn();
    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 2 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let opLegado;
    await act(async () => {
      opLegado = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 10,
      });
    });
    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(1));

    // Firestore publica eco local do próprio setDoc enquanto promise de rede ainda está pendente
    publicarSnapshot([
      {
        ...state.docs[0],
        status: 'corrigido',
        tipoCorrecao: 'ia',
        notaIA: 8.5,
        notaOriginal: 8.5,
        notaFinal: 8.5,
        feedback: 'Bom argumento',
        feedbackGeral: '',
        criterios: [{ nome: 'Coesão', nota: 8.5 }],
        modeloIA: 'gemini-sintetico',
        avisosCorrecao: [],
        penalidadePlagio: false,
        notaRevisada: null,
        revisadaPorId: null,
        corrigidoEm: null, // serverTimestamp pendente no cache local
        correcaoAnterior: { nota: null, tipoCorrecao: 'ia', feedback: '', resultados: {} },
      },
      state.docs[1],
    ]);

    let outLegado;
    await act(async () => {
      pSetLegado.resolve(undefined);
      outLegado = await opLegado;
    });

    expect(outLegado?.notaFinal).toBe(8.5);
    expect(onNotaChanged).toHaveBeenCalledTimes(1);
    expect(onNotaChanged).toHaveBeenCalledWith({
      turmaId: 't-1',
      bimestre: 2,
      alunoId: 'al-1',
      notaFinal: 8.5,
    });

    // Também valida modo multiquestão com eco de timestamp resolvido
    const pSetMulti = deferred();
    state.corrigirAtividade.mockResolvedValueOnce({
      notaFinal: 9,
      resultados: { q1: { notaObtida: 9 } },
      feedback: 'Multi OK',
      modelo: 'gemini-sintetico',
      avisos: [],
    });
    state.setDoc.mockReturnValueOnce(pSetMulti.promise);

    let opMulti;
    await act(async () => {
      opMulti = result.current.corrigirEntrega('ent-2', {
        id: 'atv-1',
        questoes: [{ id: 'q1', tipo: 'discursiva', notaMaxima: 10 }],
      });
    });
    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(2));

    publicarSnapshot([
      state.docs[0],
      {
        ...state.docs[1],
        status: 'corrigido',
        tipoCorrecao: 'ia',
        resultados: { q1: { notaObtida: 9 } },
        notaOriginal: 9,
        notaFinal: 9,
        modeloIA: 'gemini-sintetico',
        avisosCorrecao: [],
        corrigidoEm: { seconds: 1700000000, nanoseconds: 0 },
        penalidadePlagio: false,
        notaRevisada: null,
        revisadaPorId: null,
        correcaoAnterior: { nota: null, tipoCorrecao: 'ia', feedback: '', resultados: {} },
        feedback: 'Multi OK',
        feedbackGeral: '',
      },
    ]);

    let outMulti;
    await act(async () => {
      pSetMulti.resolve(undefined);
      outMulti = await opMulti;
    });
    expect(outMulti?.notaFinal).toBe(9);
    expect(onNotaChanged).toHaveBeenCalledTimes(2);
  });

  it('permite reprocessamento IA intencional sobre correção manual pré-existente e não cancela com mudanças irrelevantes', async () => {
    state.docs[0] = {
      ...state.docs[0],
      status: 'revisado',
      tipoCorrecao: 'manual',
      notaFinal: 7,
      notaRevisada: 7,
      revisadaPorId: 'prof-anterior',
      feedback: 'Manual prévia',
    };
    const pCorr = deferred();
    state.corrigirAtividade.mockReturnValueOnce(pCorr.promise);

    const onNotaChanged = vi.fn();
    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 2 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let op;
    act(() => {
      op = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 10,
      });
    });

    // Mudança em outra entrega e metadado irrelevante na entrega atual não devem cancelar a IA
    publicarSnapshot([
      { ...state.docs[0], visualizadoPeloAluno: true, ultimaVisualizacaoEm: 999 },
      { ...state.docs[1], status: 'corrigido', notaFinal: 6 },
    ]);

    let res;
    await act(async () => {
      pCorr.resolve({ notaIA: 8, notaFinal: 8, feedback: 'Reprocessada IA', criterios: [], modelo: 'gemini' });
      res = await op;
    });

    expect(res?.notaFinal).toBe(8);
    expect(state.setDoc).toHaveBeenCalledTimes(1);
    expect(state.setDoc).toHaveBeenCalledWith(
      { path: 'entregas/ent-1' },
      expect.objectContaining({
        status: 'corrigido',
        tipoCorrecao: 'ia',
        notaFinal: 8,
        notaRevisada: null,
        correcaoAnterior: expect.objectContaining({ nota: 7, tipoCorrecao: 'manual', feedback: 'Manual prévia' }),
      }),
      { merge: true },
    );
    expect(onNotaChanged).toHaveBeenCalledTimes(1);
  });

  it('atualização humana na mesma instância (corrigirManualmente/overrideNota) ou durante await setDoc bloqueia aplicação tardia da IA', async () => {
    const pCorr = deferred();
    state.corrigirAtividade.mockReturnValueOnce(pCorr.promise);
    const onNotaChanged = vi.fn();

    const { result } = renderHook(() =>
      useEntregas('atv-1', onNotaChanged, { turmaId: 't-1', bimestre: 2 }),
    );
    await waitFor(() => expect(result.current.entregas).toHaveLength(2));

    let op;
    act(() => {
      op = result.current.corrigirEntrega('ent-1', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 10,
      });
    });

    // Professor aplica correção manual na mesma instância antes da IA voltar
    await act(async () => {
      await result.current.corrigirManualmente(
        'ent-1',
        { notaMaxima: 10 },
        { nota: '9.5', feedback: 'Correção humana imediata' },
        'prof-concorrencia',
      );
    });
    expect(state.setDoc).toHaveBeenCalledTimes(1);
    expect(onNotaChanged).toHaveBeenCalledTimes(1);

    // IA resolve depois: deve ser descartada sem setDoc adicional nem callback extra
    let out;
    await act(async () => {
      pCorr.resolve({ notaIA: 3, notaFinal: 3, feedback: 'IA atrasada', criterios: [], modelo: 'gemini' });
      out = await op;
    });
    expect(out).toBeUndefined();
    expect(state.setDoc).toHaveBeenCalledTimes(1);
    expect(onNotaChanged).toHaveBeenCalledTimes(1);

    // Corrida durante await setDoc da IA (outra aba grava nota manual 9 enquanto setDoc da IA aguarda rede):
    // bloqueia onNotaChanged e retorno de sucesso da IA
    const pSet = deferred();
    state.corrigirAtividade.mockResolvedValueOnce({
      notaIA: 4,
      notaFinal: 4,
      feedback: 'IA em voo',
      criterios: [],
      modelo: 'gemini',
    });
    state.setDoc.mockReturnValueOnce(pSet.promise);

    let opSet;
    await act(async () => {
      opSet = result.current.corrigirEntrega('ent-2', {
        id: 'atv-1',
        enunciado: 'E',
        gabarito: 'G',
        notaMaxima: 10,
      });
    });
    await waitFor(() => expect(state.setDoc).toHaveBeenCalledTimes(2));

    publicarSnapshot([
      state.docs[0],
      {
        ...state.docs[1],
        status: 'revisado',
        tipoCorrecao: 'manual',
        notaFinal: 9,
        notaRevisada: 9,
        revisadaPorId: 'prof-2',
        feedback: 'Manual gravada antes da resposta final',
      },
    ]);

    let outSet;
    await act(async () => {
      pSet.resolve(undefined);
      outSet = await opSet;
    });
    expect(outSet).toBeUndefined();
    expect(onNotaChanged).toHaveBeenCalledTimes(1);
  });
});
