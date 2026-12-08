import React from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseMock = vi.hoisted(() => ({
  auth: { currentUser: null },
}));
const apiMock = vi.hoisted(() => ({
  api: { getTokens: vi.fn(() => ({ access: null })) },
}));

vi.mock('@/lib/firebase', () => firebaseMock);
vi.mock('@/lib/api-client', () => apiMock);

import ChatWindow from '@/components/agentes/ChatWindow';
import { useAgentChat } from '@/hooks/agentes/useAgentChat';
import { AIConfig } from '@/dominio/ai/AIConfig';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import { LIMITE_CARACTERES_MENSAGEM_API } from '@/dominio/agentes/ConversaAgente';
import {
  ESCOPO_REVISAO_AGENTES,
  VERSAO_REVISAO_AGENTES,
} from '@/dominio/agentes/RevisaoConversaIA';
import { encerrarContaIA, registrarContaFirebaseIA } from '@/infraestrutura/ai/sessaoClienteIA';

const agenteEm = {
  id: 'ensino-medio',
  name: 'Agente EM',
  segmento: 'Ensino Médio — 1º ao 3º EM',
  descricao: 'Especialista em ENEM.',
  cor: '#6315d9',
};

function autenticarFirebase(uid, { apiKey = 'AIzaSinteticaB33b3b_1234', token = `tok-${uid}`, getIdTokenImpl } = {}) {
  const getIdToken = vi.fn(getIdTokenImpl || (async () => token));
  firebaseMock.auth.currentUser = { uid, getIdToken };
  apiMock.api.getTokens.mockReturnValue({ access: null });
  registrarContaFirebaseIA(uid);
  new AIConfigContaRepository().salvarLocal(
    new AIConfig({ provider: 'gemini', apiKey, model: 'gemini-2.5-flash' }),
    `firebase:${uid}`,
  );
  return { getIdToken };
}

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe('IA-03 B3.3b3b — Revisão completa no useAgentChat e ChatWindow reais', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    encerrarContaIA();
    firebaseMock.auth.currentUser = null;
    apiMock.api.getTokens.mockReturnValue({ access: null });
  });

  afterEach(() => {
    cleanup();
    encerrarContaIA();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('abre diálogo com todas as mensagens sem I/O ou rede, edita user/assistant, preserva originais e envia só cópia confirmada', async () => {
    const { getIdToken } = autenticarFirebase('prof-a');
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const originaisIniciais = [
      { role: 'user', content: 'Aluno Pedro Henrique tirou 4' },
      { role: 'assistant', content: 'Para Pedro Henrique (CPF 123.456.789-00), revise frações.' },
    ];
    localStorage.setItem(chaveA, JSON.stringify(originaisIniciais));

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'Plano sem dados' } }] }), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');

    render(<ChatWindow agente={agenteEm} onBack={vi.fn()} />);

    const campo = screen.getByRole('textbox', { name: /Mensagem para Agente EM/i });
    fireEvent.change(campo, { target: { value: 'Monte revisão para Pedro Henrique (Original)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Revisar conteúdo para IA' });
    // Zero headers, zero fetch e zero persistência ao apenas abrir prévia
    expect(getIdToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(within(dialogo).getByText(/gemini/i)).toBeInTheDocument();

    const textarea1 = within(dialogo).getByLabelText(/Mensagem 1/i);
    const textarea2 = within(dialogo).getByLabelText(/Mensagem 2/i);
    const textarea3 = within(dialogo).getByLabelText(/Mensagem 3/i);
    const checkbox = within(dialogo).getByRole('checkbox', {
      name: /Revisei todas as mensagens e removi dados pessoais desnecessários/i,
    });
    const btnConfirmar = within(dialogo).getByRole('button', { name: 'Confirmar e enviar' });

    expect(checkbox).not.toBeChecked();
    expect(btnConfirmar).toBeDisabled();

    // Edita assistant e pergunta atual; confirmar depois editar novamente desmarca checkbox
    fireEvent.change(textarea1, { target: { value: 'Estudante A tirou 4' } });
    fireEvent.change(textarea2, { target: { value: 'Para Estudante A, revise frações.' } });
    fireEvent.change(textarea3, { target: { value: 'Monte revisão desidentificada' } });
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(btnConfirmar).not.toBeDisabled();

    fireEvent.change(textarea3, { target: { value: 'Monte revisão desidentificada v2' } });
    expect(checkbox).not.toBeChecked();
    expect(btnConfirmar).toBeDisabled();

    fireEvent.click(checkbox);
    await act(async () => {
      fireEvent.click(btnConfirmar);
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(getIdToken).toHaveBeenCalledTimes(1);

    const bodyEnviado = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(bodyEnviado.agentId).toBe('ensino-medio');
    expect(bodyEnviado.messages).toEqual([
      { role: 'user', content: 'Estudante A tirou 4' },
      { role: 'assistant', content: 'Para Estudante A, revise frações.' },
      { role: 'user', content: 'Monte revisão desidentificada v2' },
    ]);
    expect(bodyEnviado.revisaoConteudo).toEqual({
      versao: VERSAO_REVISAO_AGENTES,
      escopo: ESCOPO_REVISAO_AGENTES,
      confirmado: true,
      impressaoDigital: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
    // Originais desidentificados nunca aparecem no transporte nem declaração/chaves
    const serializado = fetchMock.mock.calls[0][1].body;
    expect(serializado).not.toContain('Pedro Henrique');
    expect(serializado).not.toContain('123.456.789-00');
    expect(serializado).not.toContain('AIzaSinteticaB33b3b_1234');

    // Histórico local preserva apenas os originais + resposta recebida (sem cópia editada nem declaração)
    await screen.findByText('Plano sem dados');
    const salvo = JSON.parse(localStorage.getItem(chaveA));
    expect(salvo).toEqual([
      ...originaisIniciais,
      { role: 'user', content: 'Monte revisão para Pedro Henrique (Original)' },
      { role: 'assistant', content: 'Plano sem dados' },
    ]);
    expect(JSON.stringify(salvo)).not.toContain('Estudante A');
    expect(JSON.stringify(salvo)).not.toContain('revisaoConteudo');
  });

  it('informa mensagens omitidas acima de 50, bloqueia vazia/>32000 e restaura original ao cancelar sem gravar', async () => {
    const { getIdToken } = autenticarFirebase('prof-a');
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const historicoLongo = Array.from({ length: 52 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `Historico ${i + 1}`,
    }));
    localStorage.setItem(chaveA, JSON.stringify(historicoLongo));

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');

    render(<ChatWindow agente={agenteEm} onBack={vi.fn()} />);

    const campo = screen.getByRole('textbox', { name: /Mensagem para Agente EM/i });
    fireEvent.change(campo, { target: { value: 'Pergunta original restaurável' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Revisar conteúdo para IA' });
    expect(within(dialogo).getByText(/3 mensagens anteriores.*fora/i)).toBeInTheDocument();

    const ultimaArea = within(dialogo).getByLabelText(/Mensagem 50/i);
    const checkbox = within(dialogo).getByRole('checkbox');

    // Conteúdo vazio bloqueia confirmação
    fireEvent.change(ultimaArea, { target: { value: '   ' } });
    expect(checkbox).toBeDisabled();

    // Conteúdo > 32000 bloqueia confirmação sem truncamento silencioso
    const textoExcedido = 'Z'.repeat(LIMITE_CARACTERES_MENSAGEM_API + 5);
    fireEvent.change(ultimaArea, { target: { value: textoExcedido } });
    expect(ultimaArea).toHaveValue(textoExcedido);
    expect(checkbox).toBeDisabled();

    // Cancelar não chama rede/storage e restaura pergunta original no input
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog', { name: 'Revisar conteúdo para IA' })).toBeNull();
    expect(screen.getByRole('textbox', { name: /Mensagem para Agente EM/i })).toHaveValue(
      'Pergunta original restaurável',
    );
    expect(getIdToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem(chaveA))).toHaveLength(52);
  });

  it('retry após erro reabre revisão, exige nova confirmação e não duplica pergunta original', async () => {
    autenticarFirebase('prof-a');
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Falha transitória' }), { status: 500 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ choices: [{ message: { content: 'Resposta recuperada' } }] }), {
          status: 200,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<ChatWindow agente={agenteEm} onBack={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: /Mensagem para Agente EM/i }), {
      target: { value: 'Pergunta única' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));

    let dialogo = await screen.findByRole('dialog', { name: 'Revisar conteúdo para IA' });
    fireEvent.click(within(dialogo).getByRole('checkbox'));
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar e enviar' }));
    });

    expect(await screen.findByText(/Falha transitória/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Retry reabre revisão exigindo nova marcação e nova cópia editada
    fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/i }));
    dialogo = await screen.findByRole('dialog', { name: 'Revisar conteúdo para IA' });
    const checkboxRetry = within(dialogo).getByRole('checkbox');
    expect(checkboxRetry).not.toBeChecked();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.change(within(dialogo).getByLabelText(/Mensagem 1/i), {
      target: { value: 'Pergunta retry revisada' },
    });
    fireEvent.click(checkboxRetry);
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar e enviar' }));
    });

    await screen.findByText('Resposta recuperada');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).messages).toEqual([
      { role: 'user', content: 'Pergunta retry revisada' },
    ]);
    // Pergunta original gravada apenas uma vez no histórico local
    expect(JSON.parse(localStorage.getItem(chaveA))).toEqual([
      { role: 'user', content: 'Pergunta única' },
      { role: 'assistant', content: 'Resposta recuperada' },
    ]);
  });

  it('bloqueia confirmação se sessão trocar/encerrar sem rerender ou durante espera de headers/fetch/JSON', async () => {
    // 1) Troca antes de confirmar (sem rerender)
    autenticarFirebase('prof-a');
    const chaveA = 'agente_history_v2:firebase%3Aprof-a:ensino-medio';
    const chaveB = 'agente_history_v2:firebase%3Aprof-b:ensino-medio';
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      result.current.sendMessage('Pergunta A');
      result.current.alternarConfirmacaoRevisao(true);
    });
    expect(result.current.pendingReview?.confirmado).toBe(true);

    autenticarFirebase('prof-b');
    await act(async () => {
      await result.current.confirmarEnvioRevisado();
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem(chaveA)).toBeNull();
    expect(localStorage.getItem(chaveB)).toBeNull();
    expect(result.current.error).toMatch(/sessão|recarregue/i);
    cleanup();

    // 2) Troca durante await de headers + duplo clique síncrono no confirmar
    let resolverToken;
    localStorage.clear();
    autenticarFirebase('prof-a', {
      getIdTokenImpl: () => new Promise((r) => { resolverToken = r; }),
    });
    const h2 = renderHook(() => useAgentChat('ensino-medio'));
    act(() => {
      h2.result.current.sendMessage('Pergunta em voo');
      h2.result.current.alternarConfirmacaoRevisao(true);
    });
    let p1;
    let p2;
    await act(async () => {
      p1 = h2.result.current.confirmarEnvioRevisado();
      p2 = h2.result.current.confirmarEnvioRevisado();
    });
    await waitFor(() => expect(resolverToken).toBeTypeOf('function'));

    encerrarContaIA();
    await act(async () => {
      resolverToken('tok-expirado');
      await Promise.all([p1, p2]);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(h2.result.current.messages).toEqual([]);
  });
});
