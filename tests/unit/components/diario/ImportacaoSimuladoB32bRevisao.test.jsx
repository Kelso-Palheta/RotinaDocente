import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, it, expect, vi } from 'vitest';
import { ImportarSimuladoModal } from '@/components/diario/ImportarSimuladoModal';
import { lerArquivosSimuladoLocalmente } from '@/aplicacao/diario/importacaoSimuladoLocalService';
import { criarEstadoRevisaoSimulado } from '@/dominio/diario/importacaoSimuladoLocal';
vi.mock('@/aplicacao/diario/importacaoSimuladoLocalService', () => ({ lerArquivosSimuladoLocalmente: vi.fn() }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({ obterContaAtualIA: () => 'firebase:professor-ficticio' }));
class LimiteErro extends React.Component {
  state = { falha: false };
  static getDerivedStateFromError() { return { falha: true }; }
  render() { return this.state.falha ? <p>Modal caiu</p> : this.props.children; }
}
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('colunas iguais apresentam erro recuperável sem desmontar revisão', async () => {
  const turma = { id: 't1', nome: 'Teste', alunos: [{ id: 'a1', nome: 'ANA LUCIA' }], bimestres: { '3': { config: { simuladoMaxLanca: 10 }, notas: {} } } };
  vi.mocked(lerArquivosSimuladoLocalmente).mockImplementation(async (_, opts) => ({ abortado: false, revisao: criarEstadoRevisaoSimulado({ origem: opts.origem, turma, bimestre: 3, arquivos: [{ nomeArquivo: 'ficticio.xlsx', fonte: 'xlsx', abas: [{ nome: 'Notas', linhas: [['Nome', 'Simulado'], ['ANA LUCIA', '8']] }] }] }) }));
  render(<LimiteErro><ImportarSimuladoModal turma={turma} bimestre={3} onConfirm={vi.fn()} onClose={vi.fn()} /></LimiteErro>);
  fireEvent.change(screen.getByLabelText('Arquivos com notas do simulado'), { target: { files: [new File(['ficticio'], 'ficticio.xlsx')] } });
  fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));
  fireEvent.change(await screen.findByLabelText('Aba da planilha ficticio.xlsx'), { target: { value: 'Notas' } });
  fireEvent.change(screen.getByLabelText('Coluna de nome ficticio.xlsx'), { target: { value: '0' } });
  fireEvent.change(screen.getByLabelText('Coluna de nota ficticio.xlsx'), { target: { value: '0' } });
  expect(screen.queryByText('Modal caiu')).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(/distintas/i);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});
