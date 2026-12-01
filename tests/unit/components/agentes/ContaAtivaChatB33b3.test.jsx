import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.hoisted(() => ({
  auth: { currentUser: null },
  callback: null,
  tokens: { access: null },
  getDoc: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({ auth: authMock.auth, db: {} }));
vi.mock('../../../../frontend/node_modules/firebase/auth/dist/index.mjs', () => ({
  onAuthStateChanged: vi.fn((_, cb) => {
    authMock.callback = cb;
    return vi.fn();
  }),
  signInWithPopup: vi.fn(),
  GoogleAuthProvider: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(async () => {}),
  sendPasswordResetEmail: vi.fn(),
}));
vi.mock('../../../../frontend/node_modules/firebase/firestore/dist/index.mjs', () => ({
  doc: vi.fn(),
  getDoc: (...args) => authMock.getDoc(...args),
  setDoc: vi.fn(),
}));
vi.mock('@/lib/api-client', () => ({
  api: {
    getTokens: () => authMock.tokens,
    clearTokens: () => { authMock.tokens = {}; },
    auth: { perfil: vi.fn(), saldoCreditos: vi.fn() },
  },
}));

import { AuthProvider } from '@/lib/auth-context';
import ChatWindow from '@/components/agentes/ChatWindow';
import { AIConfig } from '@/dominio/ai/AIConfig';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import { encerrarContaIA } from '@/infraestrutura/ai/sessaoClienteIA';

const agenteEm = {
  id: 'ensino-medio',
  name: 'Agente EM',
  segmento: 'Ensino Médio — 1º ao 3º EM',
  descricao: 'Especialista em ENEM.',
  cor: '#6315d9',
};

async function entrarComFirebase(uid) {
  const fbUser = {
    uid,
    email: `${uid}@teste.edu.br`,
    displayName: uid,
    getIdToken: vi.fn(async () => `tok-${uid}`),
  };
  authMock.auth.currentUser = fbUser;
  authMock.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ nome: uid }) });
  new AIConfigContaRepository().salvarLocal(
    new AIConfig({ provider: 'gemini', apiKey: `AIzaSinteticaUI_${uid}`, model: 'gemini-2.5-flash' }),
    `firebase:${uid}`,
  );
  await act(async () => {
    await authMock.callback(fbUser);
  });
}

async function sairFirebase() {
  authMock.auth.currentUser = null;
  await act(async () => {
    await authMock.callback(null);
  });
}

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe('IA-03 B3.3b3a — Reatividade de conta e isolamento visual no ChatWindow real', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    encerrarContaIA();
    authMock.callback = null;
    authMock.tokens = { access: null };
    authMock.auth.currentUser = null;
  });

  afterEach(() => {
    cleanup();
    encerrarContaIA();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reage à troca de conta A -> B -> logout -> A pelo AuthProvider, limpando rascunho e fechando diálogo de exportação', async () => {
    localStorage.setItem(
      'agente_history_v2:firebase%3Aprof-a:ensino-medio',
      JSON.stringify([
        { role: 'user', content: 'Pergunta exclusiva A' },
        { role: 'assistant', content: 'Resposta exclusiva A' },
      ]),
    );
    localStorage.setItem(
      'agente_history_v2:firebase%3Aprof-b:ensino-medio',
      JSON.stringify([
        { role: 'user', content: 'Pergunta exclusiva B' },
        { role: 'assistant', content: 'Resposta exclusiva B' },
      ]),
    );
    localStorage.setItem(
      'agente_history_ensino-medio',
      JSON.stringify([{ role: 'user', content: 'Legado nunca exibido' }]),
    );

    render(
      <AuthProvider>
        <ChatWindow agente={agenteEm} onBack={vi.fn()} />
      </AuthProvider>,
    );
    await waitFor(() => expect(authMock.callback).toBeTypeOf('function'));

    // Entra como Prof A
    await entrarComFirebase('prof-a');
    expect(await screen.findByText('Pergunta exclusiva A')).toBeInTheDocument();
    expect(screen.queryByText('Pergunta exclusiva B')).toBeNull();
    expect(screen.queryByText('Legado nunca exibido')).toBeNull();

    // Digita rascunho em A e abre diálogo de exportação
    const campo = screen.getByRole('textbox', { name: /Mensagem para Agente EM/i });
    fireEvent.change(campo, { target: { value: 'Rascunho confidencial de A' } });
    expect(campo).toHaveValue('Rascunho confidencial de A');

    fireEvent.click(screen.getByRole('button', { name: 'Exportar conversa em TXT' }));
    expect(screen.getByRole('dialog', { name: 'Exportar conversa' })).toBeInTheDocument();

    // Troca para Prof B via contexto de autenticação real
    await entrarComFirebase('prof-b');

    expect(await screen.findByText('Pergunta exclusiva B')).toBeInTheDocument();
    expect(screen.queryByText('Pergunta exclusiva A')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('textbox', { name: /Mensagem para Agente EM/i })).toHaveValue('');

    // Logout bloqueia acesso sem apagar históricos salvos
    await sairFirebase();
    expect(screen.queryByText('Pergunta exclusiva B')).toBeNull();
    expect(screen.getByRole('textbox', { name: /Mensagem para Agente EM/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeDisabled();

    // Volta para A e recupera apenas A
    await entrarComFirebase('prof-a');
    expect(await screen.findByText('Pergunta exclusiva A')).toBeInTheDocument();
    expect(screen.queryByText('Pergunta exclusiva B')).toBeNull();
  });

  it('bloqueia exportação se sessão mudar sem rerender enquanto o diálogo estiver aberto', async () => {
    const createUrlSpy = vi.fn(() => 'blob:nao-usar');
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL(blob) { return createUrlSpy(blob); }
    });

    localStorage.setItem(
      'agente_history_v2:firebase%3Aprof-a:ensino-medio',
      JSON.stringify([
        { role: 'user', content: 'Pergunta A' },
        { role: 'assistant', content: 'Resposta A' },
      ]),
    );

    render(
      <AuthProvider>
        <ChatWindow agente={agenteEm} onBack={vi.fn()} />
      </AuthProvider>,
    );
    await waitFor(() => expect(authMock.callback).toBeTypeOf('function'));
    await entrarComFirebase('prof-a');
    await screen.findByText('Pergunta A');

    fireEvent.click(screen.getByRole('button', { name: 'Exportar conversa em TXT' }));
    expect(screen.getByRole('dialog', { name: 'Exportar conversa' })).toBeInTheDocument();

    // Sessão muda no getter sem rerender antes de clicar em "Baixar arquivo TXT"
    authMock.auth.currentUser = { uid: 'prof-b', getIdToken: vi.fn() };
    fireEvent.click(screen.getByRole('button', { name: 'Baixar arquivo TXT' }));

    expect(createUrlSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/sessão|contexto/i);
  });
});
