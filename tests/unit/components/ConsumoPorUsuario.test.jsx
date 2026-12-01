// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PainelConsumo } from '@/components/consumo/PainelConsumo';

const authState = vi.hoisted(() => ({
  user: { uid: 'uid_owner', emailVerified: false, getIdToken: async () => 'TOK' },
  auth: { currentUser: { uid: 'uid_owner', getIdToken: async () => 'TOK' } },
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, loading: false }),
}));

vi.mock('@/lib/firebase', () => ({
  auth: authState.auth,
}));

describe('Consumo por usuário — UI PainelConsumo', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('exibe tabela por usuário, filtra por UID exato e preserva totais Google separados', async () => {
    const fetchMock = vi.fn(async (url) => ({
      ok: true,
      json: async () => ({
        janela: { dia: '2026-12-01', fuso: 'America/Los_Angeles' },
        consultadoEm: '2026-12-01T15:00:00Z',
        metricas: {
          leituras: { valor: 1200, limite: 50000, alerta: 'normal' },
          gravacoes: { valor: 100, limite: 20000, alerta: 'normal' },
          exclusoes: { valor: 0, limite: 20000, alerta: 'normal' },
        },
        porModulo: {
          itens: [{ modulo: 'jogos', leituras: 500, gravacoes: 10, exclusoes: 0, falhas: 0, chamadasIA: 0 }],
          porUsuario: url.includes('uid=alu_abc')
            ? [{ atorUid: 'alu_abc', tipoAtor: 'aluno', responsavelUid: 'prof1', modulo: 'jogos', leituras: 6, gravacoes: 1, exclusoes: 0, chamadasIA: 0 }]
            : [
                { atorUid: 'prof1', tipoAtor: 'professor', responsavelUid: 'prof1', modulo: 'jogos', leituras: 100, gravacoes: 5, exclusoes: 0, chamadasIA: 0 },
                { atorUid: 'alu_abc', tipoAtor: 'aluno', responsavelUid: 'prof1', modulo: 'jogos', leituras: 6, gravacoes: 1, exclusoes: 0, chamadasIA: 0 },
              ],
          legadoNaoAtribuido: 2,
          cobertura: { inicioIdentidade: '2026-12-01' },
        },
        avisos: [],
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    render(<PainelConsumo />);

    expect(await screen.findByText('Consumo por usuário · servidor')).toBeInTheDocument();
    expect(screen.getByText('alu_abc')).toBeInTheDocument();
    expect(screen.getByText(/2 registros sem atribuição individual/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Buscar por UID exato/i), { target: { value: 'alu_abc' } });
    fireEvent.click(screen.getByRole('button', { name: /^Filtrar$/i }));

    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('uid=alu_abc'), expect.anything()),
    );
    await vi.waitFor(() => expect(screen.queryByText('professor')).toBeNull());
    expect(screen.getByText('alu_abc')).toBeInTheDocument();
    expect(screen.getByText('prof1')).toBeInTheDocument(); // responsavelUid preservado
    // Totais globais Google permanecem visíveis e separados
    expect(screen.getByText('1.200')).toBeInTheDocument();
  });
});
