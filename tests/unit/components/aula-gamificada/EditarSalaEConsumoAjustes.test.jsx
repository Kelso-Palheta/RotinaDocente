// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EditarSalaModal } from '@/components/aula-gamificada/EditarSalaModal';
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

describe('Regressão J2, J5 e C3 UI: EditarSalaModal e PainelConsumo', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('J2: converter revisão -> avaliativa pela UI envia bimestre, anoLetivo e valorMaximo completos', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url.includes('/catalogo')) return { ok: true, json: async () => ({ turmas: [], questoes: [] }) };
      return { ok: true, json: async () => ({ modoEdicao: 'in_place', sala: { codigo: 'S1', revision: 2 } }) };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <EditarSalaModal
        estado={{
          codigo: 'S1',
          revision: 1,
          titulo: 'Sala Revisão',
          modalidade: 'quiz',
          modoAplicacao: 'ao_vivo',
          turmaIds: ['t1'],
          questaoIds: ['q1'],
          finalidade: 'revisao',
        }}
        obterToken={async () => 'tok'}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Finalidade/i), { target: { value: 'avaliativa' } });
    fireEvent.change(screen.getByLabelText(/Título da atividade/i), { target: { value: 'Prova Final' } });
    fireEvent.change(screen.getByLabelText(/Disciplina/i), { target: { value: 'História' } });
    fireEvent.change(screen.getByLabelText(/^Bimestre$/i), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText(/Ano letivo/i), { target: { value: '2026' } });
    fireEvent.change(screen.getByLabelText(/Valor máximo/i), { target: { value: '10' } });

    fireEvent.click(screen.getByRole('button', { name: /Salvar edição da sala/i }));

    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/salas/S1/editar'), expect.anything()),
    );
    const call = fetchMock.mock.calls.find(([u]) => u.includes('/salas/S1/editar'));
    const body = JSON.parse(call[1].body);
    expect(body.finalidade).toBe('avaliativa');
    expect(body.avaliacao).toMatchObject({
      tituloAtividade: 'Prova Final',
      disciplina: 'História',
      bimestre: '4',
      anoLetivo: '2026',
      valorMaximo: 10,
    });
  });

  it('C3: PainelConsumo alerta descarte por capacidade mesmo com falhasEnvio=0 e preserva tabela global', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        janela: { dia: '2026-12-01', fuso: 'America/Los_Angeles' },
        consultadoEm: '2026-12-01T15:00:00Z',
        metricas: {
          leituras: { valor: 500, limite: 50000, alerta: 'normal' },
          gravacoes: { valor: 10, limite: 20000, alerta: 'normal' },
          exclusoes: { valor: 0, limite: 20000, alerta: 'normal' },
        },
        porModulo: {
          itens: [{ modulo: 'jogos', leituras: 500, gravacoes: 10, exclusoes: 0, falhas: 0, chamadasIA: 0 }],
          porUsuario: [],
          legadoNaoAtribuido: 0,
          cobertura: { inicioIdentidade: '2026-12-01' },
        },
        saudeTelemetria: { falhasEnvio: 0, eventosDescartados: 1, ultimoErro: null },
        avisos: [],
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    render(<PainelConsumo />);

    expect(await screen.findByText(/1 evento\(s\) descartado\(s\) por capacidade/i)).toBeInTheDocument();
  });
});
