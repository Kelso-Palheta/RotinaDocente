import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const sessao = vi.hoisted(() => ({ conta: 'firebase:revisao-a' }));
const clipboardOriginal = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => sessao.conta,
}));
vi.mock('@/utils/aiHeaders', () => ({ obterHeadersAutenticadosIA: vi.fn() }));

import ChatWindow from '@/components/agentes/ChatWindow';

beforeEach(() => {
  sessao.conta = 'firebase:revisao-a';
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup(); localStorage.clear(); vi.restoreAllMocks();
  if (clipboardOriginal) Object.defineProperty(navigator, 'clipboard', clipboardOriginal);
  else delete navigator.clipboard;
});

it.each([
  ['conta original ativa', 'firebase:revisao-a', true],
  ['troca para B sem rerender', 'firebase:revisao-b', false],
  ['logout sem rerender', null, false],
])('cópia respeita propriedade: %s', async (_, contaAoClicar, permitida) => {
  const copiar = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: copiar } });
  localStorage.setItem('agente_history_v2:firebase%3Arevisao-a:ensino-medio', JSON.stringify([
    { role: 'assistant', content: 'Resposta sintética exclusiva da conta A' },
  ]));
  render(<ChatWindow agente={{ id: 'ensino-medio', name: 'Agente EM', cor: '#6315d9' }} onBack={vi.fn()} />);
  await screen.findByText('Resposta sintética exclusiva da conta A');
  sessao.conta = contaAoClicar;
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copiar resposta' })); });
  if (permitida) expect(copiar).toHaveBeenCalledExactlyOnceWith('Resposta sintética exclusiva da conta A');
  else expect(copiar).not.toHaveBeenCalled();
});
