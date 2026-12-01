import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sessao = vi.hoisted(() => ({ conta: 'firebase:copia-a' }));
const clipboardOriginal = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

vi.mock('@/lib/auth-context', () => ({ useOptionalAuth: () => undefined }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => sessao.conta,
}));
vi.mock('@/utils/aiHeaders', () => ({ obterHeadersAutenticadosIA: vi.fn() }));

import ChatWindow from '@/components/agentes/ChatWindow';
import CopiarRespostaBotao from '@/components/agentes/CopiarRespostaBotao';

const agenteEm = {
  id: 'ensino-medio',
  name: 'Agente EM',
  segmento: 'Ensino Médio',
  descricao: 'Apoio pedagógico.',
  cor: '#6315d9',
};

describe('IA-03 B3.3b3a Correção P2 — Cópia e feedback assíncrono com guarda de origem', () => {
  beforeEach(() => {
    sessao.conta = 'firebase:copia-a';
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
    if (clipboardOriginal) Object.defineProperty(navigator, 'clipboard', clipboardOriginal);
    else delete navigator.clipboard;
  });

  it('cópia bloqueada por sessão obsoleta exibe alerta controlado e cópia válida normal continua exibindo confirmação', async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: escrever },
    });
    localStorage.setItem(
      'agente_history_v2:firebase%3Acopia-a:ensino-medio',
      JSON.stringify([{ role: 'assistant', content: 'Resposta válida da conta A' }]),
    );

    render(<ChatWindow agente={agenteEm} onBack={vi.fn()} />);
    await screen.findByText('Resposta válida da conta A');

    // Cópia normal na conta A ativa
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar resposta' }));
    });
    expect(escrever).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('Resposta copiada');

    // Troca de conta sem rerender: tentativa subsequente bloqueia clipboard e exibe alerta
    sessao.conta = 'firebase:copia-b';
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar resposta' }));
    });
    expect(escrever).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Resposta copiada')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent(/sessão|recarregue/i);
  });

  it.each([
    ['resolve após troca para B', 'firebase:copia-b', true],
    ['reject após troca para B', 'firebase:copia-b', false],
    ['resolve após logout (null)', null, true],
    ['reject após logout (null)', null, false],
  ])(
    'descarta feedback assíncrono de clipboard quando origem fica obsoleta durante espera (%s)',
    async (_rotulo, contaDepois, resolverOk) => {
      let concluirClipboard;
      let rejeitarClipboard;
      const escrever = vi.fn(
        () =>
          new Promise((resolve, reject) => {
            concluirClipboard = resolve;
            rejeitarClipboard = reject;
          }),
      );
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: escrever },
      });
      localStorage.setItem(
        'agente_history_v2:firebase%3Acopia-a:ensino-medio',
        JSON.stringify([{ role: 'assistant', content: 'Texto conta A' }]),
      );

      render(<ChatWindow agente={agenteEm} onBack={vi.fn()} />);
      await screen.findByText('Texto conta A');

      fireEvent.click(screen.getByRole('button', { name: 'Copiar resposta' }));
      await waitFor(() => expect(escrever).toHaveBeenCalledTimes(1));

      // Origem torna-se obsoleta enquanto writeText ainda está pendente
      sessao.conta = contaDepois;

      await act(async () => {
        if (resolverOk) concluirClipboard();
        else rejeitarClipboard(new Error('Falha tardia de clipboard'));
      });

      expect(screen.queryByText('Resposta copiada')).toBeNull();
      expect(screen.queryByText(/Não foi possível copiar/i)).toBeNull();
    },
  );

  it('descarta atualização tardia de feedback após desmontagem em StrictMode', async () => {
    let resolverClipboard;
    const escrever = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverClipboard = resolve;
        }),
    );
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: escrever },
    });

    const validarSessaoAtiva = vi.fn(() => true);
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { unmount } = render(
      <React.StrictMode>
        <CopiarRespostaBotao
          conteudo="Texto StrictMode"
          validarSessaoAtiva={validarSessaoAtiva}
        />
      </React.StrictMode>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copiar resposta' }));
    await waitFor(() => expect(resolverClipboard).toBeTypeOf('function'));

    unmount();
    await act(async () => {
      resolverClipboard();
    });

    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });
});
