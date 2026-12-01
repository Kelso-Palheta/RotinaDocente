// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { usePersistenciaDiario } from '@/hooks/diario/usePersistenciaDiario';
import RelatorioAvaliacao from '@/components/aula-gamificada/RelatorioAvaliacao';

describe('P0-C: Diário aberto atualiza após sincronização e RelatorioAvaliacao guia fluxo', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('usePersistenciaDiario recarrega dados da nuvem ao receber evento de sincronização externa quando salvo', async () => {
    let versao = 1;
    const repoMock = {
      carregar: vi.fn(async () => ({
        turmas: [
          {
            id: 't1',
            nome: '1ºA',
            alunos: [{ id: 'a1', nome: 'Ana' }],
            bimestres: {
              1: {
                atividades: versao === 1 ? [] : [{ id: 'ag_SALA1_t1', nome: 'Quiz', max: 10 }],
                notas: versao === 1 ? {} : { a1: { ag_SALA1_t1: 9 } },
              },
            },
          },
        ],
        revision: versao,
        _existe: true,
        _origem: null,
      })),
      salvar: vi.fn(),
    };

    const criarRepo = () => repoMock;
    const { result } = renderHook(() =>
      usePersistenciaDiario('prof1', { criarRepository: criarRepo }),
    );

    await vi.waitFor(() => expect(result.current.estado).toBe('salvo'));
    expect(result.current.turmas[0].bimestres[1].atividades).toHaveLength(0);

    // Simula sincronização externa gravada no Firestore e notificada via storage event
    versao = 2;
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'diario_sync_externa_prof1',
          newValue: String(Date.now()),
        }),
      );
    });

    await vi.waitFor(() =>
      expect(result.current.turmas[0].bimestres[1].atividades).toHaveLength(1),
    );
    expect(result.current.turmas[0].bimestres[1].notas.a1.ag_SALA1_t1).toBe(9);
  });

  it('RelatorioAvaliacao exibe etapa guiada Concluir e enviar ao Diário com status por turma/bimestre', async () => {
    const relatorioBase = {
      codigo: 'SALA01',
      revision: 3,
      sala: {
        codigo: 'SALA01',
        titulo: 'Quiz Avaliativo',
        modalidade: 'quiz',
        finalidade: 'avaliativa',
        fase: 'encerrada',
      },
      configuracaoCongelada: {
        tituloAtividade: 'Quiz Avaliativo',
        disciplina: 'Ciências',
        anoLetivo: '2026',
        bimestre: '2',
        valorMaximo: 10,
      },
      finalizada: false,
      sincronizacao: null,
      resumoTurma: { totalElegiveis: 1, presentes: 1, ausentes: 0, mediaNota: 10 },
      alunos: [
        {
          participanteId: 'p1',
          nome: 'Ana',
          turmaId: 't1',
          situacao: 'participou',
          respondidas: 1,
          elegiveis: 1,
          aproveitamento: 1,
          notaCalculada: 10,
          notaFinal: 10,
        },
      ],
    };

    render(
      <RelatorioAvaliacao
        codigo="SALA01"
        relatorioInicial={relatorioBase}
        obterToken={async () => 'tok'}
      />,
    );

    expect(screen.getByText(/Concluir e enviar ao Diário/i)).toBeInTheDocument();
    expect(screen.getAllByText(/2º Bimestre/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Aguardando finalização/i)).toBeInTheDocument();
  });
});
