import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({
  user: {
    uid: 'primeiro'
  },
  callbacks: []
}));
vi.mock('@/lib/auth-context', () => ({
  useOptionalAuth: () => ({
    user: m.user
  })
}));
vi.mock('@/lib/firebase', () => ({
  db: {}
}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => null
}));
vi.mock('@/utils/atividades/correcaoIA', () => ({
  corrigirAtividade: vi.fn(),
  detectarRespostasSimilares: () => ({})
}));
vi.mock('@/infraestrutura/consumo/firestoreCliente', () => ({
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  doc: vi.fn(),
  setDoc: vi.fn(),
  serverTimestamp: vi.fn(),
  onSnapshot: (_q, options, callback) => {
    m.callbacks.push(callback);
    return vi.fn();
  }
}));
import { useEntregas } from '@/hooks/atividades/useEntregas';
afterEach(cleanup);
it('troca de conta não considera carregado o snapshot da conta anterior', () => {
  const {
    result,
    rerender
  } = renderHook(() => useEntregas('a'));
  expect(result.current.carregadas).toBe(false);
  act(() => m.callbacks.at(-1)({
    docs: [], metadata: {fromCache:false,hasPendingWrites:false}
  }));
  expect(result.current.carregadas).toBe(true);
  m.user = {
    uid: 'segundo'
  };
  rerender();
  expect(result.current.carregadas).toBe(false);
  act(() => m.callbacks.at(-1)({
    docs: [], metadata: {fromCache:false,hasPendingWrites:false}
  }));
  expect(result.current.carregadas).toBe(true);
});

it('cache e gravação local pendente não consomem novidades', () => {
  const {result} = renderHook(() => useEntregas('cache'));
  act(() => m.callbacks.at(-1)({docs:[],metadata:{fromCache:true,hasPendingWrites:false}}));
  expect(result.current.carregadas).toBe(false);
  act(() => m.callbacks.at(-1)({docs:[],metadata:{fromCache:false,hasPendingWrites:true}}));
  expect(result.current.carregadas).toBe(false);
  act(() => m.callbacks.at(-1)({docs:[],metadata:{fromCache:false,hasPendingWrites:false}}));
  expect(result.current.carregadas).toBe(true);
});
