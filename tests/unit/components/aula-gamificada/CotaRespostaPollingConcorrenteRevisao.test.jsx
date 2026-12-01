import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useSalaGamificada } from '@/components/aula-gamificada/useSalaGamificada';

const visibilidadeOriginal = Object.getOwnPropertyDescriptor(document, 'visibilityState');
afterEach(() => {
  cleanup(); vi.useRealTimers(); vi.unstubAllGlobals();
  if (visibilidadeOriginal) Object.defineProperty(document, 'visibilityState', visibilidadeOriginal);
  else delete document.visibilityState;
});

it('consulta antiga bem-sucedida não remove cooldown mais recente recebido ao enviar resposta', async () => {
  vi.useFakeTimers();
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  const ok = () => new Response(JSON.stringify({ estado: {
    codigo: 'TESTE', rodada: 1, revision: 1, fase: 'pergunta', servidorAgora: Date.now(),
  } }));
  let concluirConsulta;
  let consultas = 0;
  vi.stubGlobal('fetch', vi.fn(async url => {
    if (url.endsWith('/respostas')) return new Response(JSON.stringify({
      error: 'SERVICE_QUOTA_EXCEEDED', message: 'Cota esgotada',
    }), { status: 503, headers: { 'retry-after': '60' } });
    consultas += 1;
    if (consultas === 2) return new Promise(resolve => { concluirConsulta = resolve; });
    return ok();
  }));
  const { result } = renderHook(() => useSalaGamificada({ codigo: 'TESTE', papel: 'aluno' }));
  await act(async () => {});
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(consultas).toBe(2);
  expect(concluirConsulta).toBeTypeOf('function');
  await act(async () => { await result.current.enviarResposta({ alternativaId: 'A' }, 'req-sintetica').catch(() => undefined); });
  expect(result.current.conexao).toBe('indisponivel');

  // Resposta do polling iniciado ANTES da falha chega DEPOIS do novo cooldown.
  await act(async () => { concluirConsulta(ok()); });
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(consultas).toBe(2);
  expect(result.current.conexao).toBe('indisponivel');
});
