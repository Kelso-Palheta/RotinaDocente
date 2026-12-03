import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import AlunoNotasPage from '@/app/aluno/notas/page';

vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('@/components/aula-gamificada/AcessoAulaGamificada', () => ({
  AcessoAulaGamificada: () => null,
}));
vi.mock('@/lib/aluno/boletim-pdf', () => ({
  generateBoletimPDF: vi.fn(),
}));

describe('CF-10 Integração de cards da Central nas abas do Portal (/aluno/notas)', () => {
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('integra formulários nas abas Pendentes, Realizadas e Encerradas sem transformar encerrado em enviado', async () => {
    sessionStorage.setItem(
      'aluno_login',
      JSON.stringify({ professorUid: 'prof-1', turmaId: 't-1', alunoId: 'al-1', nome: 'Ana' })
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/api/aluno/boletim')) {
        return Response.json({
          notas: { bimestres: {}, recuperacao: {} },
          atividades: [],
          jogos: [],
          entregas: [],
          tokens: {},
          falhas: {},
        });
      }
      if (String(url).includes('/api/aluno/formularios')) {
        return Response.json({
          formularios: [
            {
              aplicacaoId: 'ap-pend',
              titulo: 'Avaliação Comissão (Pendente)',
              prazoEmMs: Date.now() + 86_400_000,
              situacao: 'pendente',
              estadoEfetivo: 'aberta',
              origem: 'central_formularios',
              categoria: 'Avaliação / Formulário',
              rota: '/aluno/formularios/ap-pend',
            },
            {
              aplicacaoId: 'ap-env',
              titulo: 'Avaliação Estudantes (Enviada)',
              prazoEmMs: Date.now() + 86_400_000,
              situacao: 'enviada',
              estadoEfetivo: 'aberta',
              origem: 'central_formularios',
              categoria: 'Avaliação / Formulário',
              rota: '/aluno/formularios/ap-env',
            },
            {
              aplicacaoId: 'ap-enc',
              titulo: 'Avaliação Encerrada Sem Envio',
              prazoEmMs: Date.now() - 86_400_000,
              situacao: 'encerrada',
              estadoEfetivo: 'encerrada',
              origem: 'central_formularios',
              categoria: 'Avaliação / Formulário',
              rota: '/aluno/formularios/ap-enc',
            },
          ],
        });
      }
      return Response.json({}, { status: 404 });
    });

    render(<AlunoNotasPage />);

    // Aba Pendentes (padrão)
    await screen.findByText('Avaliação Comissão (Pendente)');
    expect(screen.queryByText('Avaliação Encerrada Sem Envio')).not.toBeInTheDocument();

    // Aba Realizadas
    fireEvent.click(screen.getByRole('button', { name: /Realizadas/i }));
    expect(screen.getByText('Avaliação Estudantes (Enviada)')).toBeInTheDocument();
    expect(screen.queryByText('Avaliação Encerrada Sem Envio')).not.toBeInTheDocument();

    // Aba Encerradas
    fireEvent.click(screen.getByRole('button', { name: /Encerradas/i }));
    expect(screen.getByText('Avaliação Encerrada Sem Envio')).toBeInTheDocument();
  });

  it('falha em /api/aluno/formularios exibe aviso/retry próprio sem apagar boletim ou jogos', async () => {
    sessionStorage.setItem(
      'aluno_login',
      JSON.stringify({ professorUid: 'prof-1', turmaId: 't-1', alunoId: 'al-1', nome: 'Ana' })
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/api/aluno/boletim')) {
        return Response.json({
          notas: { bimestres: {}, recuperacao: {} },
          atividades: [],
          jogos: [
            {
              id: 'j-1',
              salaCodigo: 'SALA1',
              titulo: 'Jogo de Revisão Ativo',
              categoria: 'pendentes',
              modo: 'remota',
            },
          ],
          entregas: [],
          tokens: {},
          falhas: {},
        });
      }
      if (String(url).includes('/api/aluno/formularios')) {
        return Response.json({ message: 'Erro formulários' }, { status: 503 });
      }
      return Response.json({}, { status: 404 });
    });

    render(<AlunoNotasPage />);

    await screen.findByText('Jogo de Revisão Ativo');
    expect(screen.getByText(/formulários.*indisponíveis/i)).toBeInTheDocument();
  });
});
