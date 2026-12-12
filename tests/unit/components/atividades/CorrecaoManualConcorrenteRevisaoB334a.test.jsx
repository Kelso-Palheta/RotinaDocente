import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ snapshot: null, setDoc: vi.fn(), corrigir: vi.fn() }));
vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({ obterContaAtualIA: () => 'firebase:revisao-concorrencia' }));
vi.mock('@/utils/atividades/correcaoIA', () => ({
  corrigirAtividade: (...args) => state.corrigir(...args),
  detectarRespostasSimilares: () => ({ clusters: [], grupos: [] }),
}));
vi.mock('../../../../frontend/node_modules/firebase/firestore/dist/index.mjs', () => ({
  collection: () => ({}), query: () => ({}), where: () => ({}),
  doc: (_db, col, id) => ({ path: `${col}/${id}` }), serverTimestamp: () => 1,
  setDoc: (...args) => state.setDoc(...args),
  onSnapshot: (_q, opcoes, cb) => { state.snapshot = cb; return () => {}; },
}));

import { useEntregas } from '@/hooks/atividades/useEntregas';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it.each(['resultado', 'erro'])('descarta %s IA após correção manual mais recente da mesma entrega', async (desfecho) => {
  const entrega = { id: 'entrega-teste', activityId: 'atividade-teste', turmaId: 'turma-teste',
    bimestre: 1, alunoId: 'aluno-sintetico', status: 'entregue', respostaTexto: 'Resposta sintética' };
  const publicar = dados => state.snapshot({ docs: [{ id: dados.id, data: () => dados }] });
  let concluir;
  let rejeitar;
  state.corrigir.mockImplementation(() => new Promise((resolve, reject) => { concluir = resolve; rejeitar = reject; }));
  state.setDoc.mockResolvedValue(undefined);
  const onNotaChanged = vi.fn();
  const { result } = renderHook(() => useEntregas('atividade-teste', onNotaChanged, { turmaId: 'turma-teste', bimestre: 1 }));
  act(() => { publicar(entrega); });
  await waitFor(() => expect(result.current.entregas).toHaveLength(1));
  let operacao;
  act(() => { operacao = result.current.corrigirEntrega('entrega-teste', { enunciado: 'Questão sintética', gabarito: 'Critério sintético', notaMaxima: 10 }); });
  await waitFor(() => expect(concluir).toBeTypeOf('function'));

  // Outro fluxo/aba conclui correção manual durante a espera da IA.
  act(() => { publicar({ ...entrega, status: 'revisado', tipoCorrecao: 'manual',
    notaFinal: 9, notaRevisada: 9, feedback: 'Correção humana mais recente' }); });
  await act(async () => {
    if (desfecho === 'erro') rejeitar(new Error('Falha sintética tardia'));
    else concluir({ notaIA: 3, notaFinal: 3, feedback: 'Resultado IA antigo', criterios: [], modelo: 'sintetico' });
    await operacao.catch(() => undefined);
  });
  expect(state.setDoc).not.toHaveBeenCalled();
  expect(onNotaChanged).not.toHaveBeenCalled();
});
