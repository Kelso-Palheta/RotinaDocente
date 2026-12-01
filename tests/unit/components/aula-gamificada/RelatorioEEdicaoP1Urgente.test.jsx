// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SalaDocenteView } from '@/components/aula-gamificada/SalaDocenteView';

const mocks = vi.hoisted(() => ({
  estado: null,
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: { uid: 'prof1', getIdToken: async () => 'tok' } }),
}));

vi.mock('@/lib/firebase', () => ({ auth: { currentUser: { uid: 'prof1', getIdToken: async () => 'tok' } } }));

vi.mock('@/components/aula-gamificada/useSalaGamificada', () => ({
  useSalaGamificada: () => ({
    estado: mocks.estado,
    conexao: 'conectado',
    erro: null,
    ocupado: false,
    reconectar: vi.fn(),
    enviarComando: vi.fn(),
  }),
  useCronometroServidor: () => 45,
}));

describe('P1-E: Resultados sob demanda dentro da sala docente', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('permite abrir relatório parcial sob demanda durante sala aberta (remota/ao vivo) sem carregar no polling', () => {
    mocks.estado = {
      codigo: 'REM99',
      titulo: 'Atividade Remota',
      modalidade: 'quiz',
      modoAplicacao: 'remota',
      finalidade: 'avaliativa',
      fase: 'pergunta',
      rodada: 1,
      totalRodadas: 3,
      revision: 2,
      questao: { id: 'q1', enunciado: 'Questão 1', alternativas: [{ id: 'A', texto: 'Op A' }] },
      participacao: { totalParticipantes: 2, totalPresentes: 1, presentes: ['Ana'], totalRespondentes: 1, respondentes: ['Ana'], distribuicao: {} },
    };

    render(<SalaDocenteView codigo="REM99" />);

    expect(screen.queryByText(/Relatório da sala REM99/i)).toBeNull();
    const btn = screen.getByRole('button', { name: /Resultados e relatório/i });
    fireEvent.click(btn);
    expect(screen.getByText(/Relatório da sala REM99/i)).toBeInTheDocument();

    const btnEditar = screen.getByRole('button', { name: /Editar sala/i });
    fireEvent.click(btnEditar);
    expect(screen.getByLabelText(/Editar sala/i)).toBeInTheDocument();
  });
});
