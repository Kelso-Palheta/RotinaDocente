import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ snapshot: null, setDoc: vi.fn(), corrigir: vi.fn() }));
vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({ obterContaAtualIA: () => 'firebase:eco-erro' }));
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

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); });

it('propaga erro corrente da IA mesmo se snapshot ecoar seu próprio erro_correcao antes de setDoc resolver', async () => {
  const entrega = { id: 'e', activityId: 'at', turmaId: 't', bimestre: 1,
    alunoId: 'aluno-sintetico', status: 'entregue', respostaTexto: 'Resposta sintética' };
  const publicar = dados => state.snapshot({ docs: [{ id: dados.id, data: () => dados }] });
  const falha = new Error('Falha sintética do corretor');
  state.corrigir.mockRejectedValueOnce(falha);
  state.setDoc.mockImplementationOnce(async (_ref, patch) => { publicar({ ...entrega, ...patch }); });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { result } = renderHook(() => useEntregas('at', undefined, { turmaId: 't', bimestre: 1 }));
  act(() => { publicar(entrega); });
  let erroRecebido;
  await act(async () => {
    try { await result.current.corrigirEntrega('e', { notaMaxima: 10, enunciado: 'Questão', gabarito: 'Critério' }); }
    catch (err) { erroRecebido = err; }
  });
  expect(state.setDoc).toHaveBeenCalledTimes(1);
  expect(erroRecebido).toBe(falha);
});
