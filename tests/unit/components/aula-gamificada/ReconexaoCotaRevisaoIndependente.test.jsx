import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useSalaGamificada } from '@/components/aula-gamificada/useSalaGamificada';

const visibilidadeOriginal = Object.getOwnPropertyDescriptor(document, 'visibilityState');
afterEach(() => {
  cleanup(); vi.useRealTimers(); vi.unstubAllGlobals();
  if (visibilidadeOriginal) Object.defineProperty(document, 'visibilityState', visibilidadeOriginal);
  else delete document.visibilityState;
});

it('reconectar manualmente não ignora Retry-After de cota com resposta HTTP rápida', async () => {
  vi.useFakeTimers();
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({
    error: 'SERVICE_QUOTA_EXCEEDED', message: 'Cota temporariamente esgotada',
  }), { status: 503, headers: { 'retry-after': '60' } }));
  vi.stubGlobal('fetch', fetchMock);
  const { result } = renderHook(() => useSalaGamificada({ codigo: 'TESTE', papel: 'docente' }));
  await act(async () => {});
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(result.current.conexao).toBe('indisponivel');

  await act(async () => { result.current.reconectar(); });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(59999); });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
