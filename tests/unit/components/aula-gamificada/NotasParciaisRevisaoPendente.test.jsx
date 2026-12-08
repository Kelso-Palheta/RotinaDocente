import React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import RelatorioAvaliacao from '@/components/aula-gamificada/RelatorioAvaliacao';

it('relatório mostra revisões pendentes mesmo preservando recibo parcial anterior', () => {
  render(<RelatorioAvaliacao codigo="PAR123" relatorioInicial={{ revision: 3,
    sala: { codigo: 'PAR123', modoAplicacao: 'remota', finalidade: 'avaliativa', fase: 'pergunta' },
    configuracaoCongelada: { bimestre: 2, valorMaximo: 10 }, alunos: [], resumoTurma: { concluidos: 2, pendentes: 1 },
    sincronizacaoParcial: { sincronizadas: 1, sincronizadaEmMs: 10_000, pendentesRevisao: ['p1', 'p2'] },
    pendenciasAtualizacao: { diarioPendente: true },
  }} />);
  expect(screen.getByText(/Envio parcial \(1 lançamentos\)/)).toBeInTheDocument();
  expect(screen.getByText(/Revisões pendentes de envio ao Diário: 2/)).toBeInTheDocument();
});
