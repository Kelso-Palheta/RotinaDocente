import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImportarSimuladoModal } from '@/components/diario/ImportarSimuladoModal';
import { lerArquivosSimuladoLocalmente } from '@/aplicacao/diario/importacaoSimuladoLocalService';
import { criarEstadoRevisaoSimulado } from '@/dominio/diario/importacaoSimuladoLocal';
import {
  encerrarContaIA,
  registrarContaFirebaseIA,
} from '@/infraestrutura/ai/sessaoClienteIA';

vi.mock('@/aplicacao/diario/importacaoSimuladoLocalService', () => ({
  lerArquivosSimuladoLocalmente: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
  auth: { currentUser: { uid: 'docente-p2' } },
}));

class LimiteErroTeste extends React.Component {
  state = { erro: false };
  static getDerivedStateFromError() {
    return { erro: true };
  }
  render() {
    return this.state.erro ? <p>Modal quebrou</p> : this.props.children;
  }
}

const turmaBase = {
  id: 't1',
  nome: '202',
  alunos: [
    { id: 'a1', nome: 'ANA LUCIA' },
    { id: 'a2', nome: 'BRUNO SOUZA' },
  ],
  bimestres: {
    '3': { config: { simuladoMaxLanca: 10 }, notas: {} },
  },
};

describe('IA-03 B3.2b — Correção P2: erro de colunas iguais recuperável sem desmontar revisão', () => {
  beforeEach(() => {
    registrarContaFirebaseIA('docente-p2');
    vi.mocked(lerArquivosSimuladoLocalmente).mockImplementation(async (_arqs, opts) => ({
      abortado: false,
      revisao: criarEstadoRevisaoSimulado({
        origem: opts.origem,
        turma: opts.turma,
        bimestre: opts.bimestre,
        arquivos: [
          {
            nomeArquivo: 'planilha.xlsx',
            fonte: 'xlsx',
            abas: [
              {
                nome: 'Notas',
                linhas: [
                  ['Nome', 'Simulado'],
                  ['ANA LUCIA', '8,5'],
                  ['BRUNO SOUZA', '0'],
                ],
              },
            ],
          },
        ],
      }),
    }));
  });

  afterEach(() => {
    encerrarContaIA();
    cleanup();
    vi.clearAllMocks();
  });

  it('preserva mapeamento válido anterior e invalida confirmação quando usuário seleciona colunas iguais, permitindo corrigir e aplicar', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <LimiteErroTeste>
        <ImportarSimuladoModal
          turma={turmaBase}
          bimestre={3}
          contaId="firebase:docente-p2"
          onConfirm={onConfirm}
          onClose={onClose}
        />
      </LimiteErroTeste>,
    );

    fireEvent.change(screen.getByLabelText('Arquivos com notas do simulado'), {
      target: { files: [new File(['xlsx'], 'planilha.xlsx')] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));

    const selAba = await screen.findByLabelText('Aba da planilha planilha.xlsx');
    fireEvent.change(selAba, { target: { value: 'Notas' } });
    const selNome = screen.getByLabelText('Coluna de nome planilha.xlsx');
    const selNota = screen.getByLabelText('Coluna de nota planilha.xlsx');

    // Primeiro escolhe mapeamento válido e marca confirmação
    fireEvent.change(selNome, { target: { value: '0' } });
    fireEvent.change(selNota, { target: { value: '1' } });
    fireEvent.click(screen.getByLabelText(/Confirmo que conferi/i));
    expect(screen.getByLabelText(/Confirmo que conferi/i)).toBeChecked();

    // Tenta escolher coluna de nome igual à de nota (1 === 1): erro recuperável, modal não cai
    fireEvent.change(selNome, { target: { value: '1' } });
    expect(screen.queryByText('Modal quebrou')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/distintas/i);

    // Último mapeamento válido e prévia ficam preservados, mas confirmação foi invalidada
    expect(selNome.value).toBe('0');
    expect(selNota.value).toBe('1');
    expect(screen.getByLabelText(/Confirmo que conferi/i)).not.toBeChecked();
    expect(screen.getByLabelText('Nome extraído 1')).toHaveValue('ANA LUCIA');

    // Tenta também na direção oposta (nota=0 === nome=0)
    fireEvent.change(selNota, { target: { value: '0' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/distintas/i);
    expect(selNota.value).toBe('1');

    // Reconfirma após manter mapeamento válido -> erro limpa e envia lote único
    fireEvent.click(screen.getByLabelText(/Confirmo que conferi/i));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Aplicar 2 notas ao Simulado/ }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
    expect(onConfirm).toHaveBeenCalledWith([
      { nome: 'ANA LUCIA', nota: '8,5' },
      { nome: 'BRUNO SOUZA', nota: '0' },
    ]);
  });

  it('mantém bloqueio de conta/sessão sem rerender mesmo após erro recuperável de coluna igual', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(
      <LimiteErroTeste>
        <ImportarSimuladoModal
          turma={turmaBase}
          bimestre={3}
          contaId="firebase:docente-p2"
          onConfirm={onConfirm}
          onClose={vi.fn()}
        />
      </LimiteErroTeste>,
    );

    fireEvent.change(screen.getByLabelText('Arquivos com notas do simulado'), {
      target: { files: [new File(['xlsx'], 'planilha.xlsx')] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));

    fireEvent.change(await screen.findByLabelText('Aba da planilha planilha.xlsx'), {
      target: { value: 'Notas' },
    });
    fireEvent.change(screen.getByLabelText('Coluna de nome planilha.xlsx'), {
      target: { value: '0' },
    });
    fireEvent.change(screen.getByLabelText('Coluna de nota planilha.xlsx'), {
      target: { value: '0' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/distintas/i);

    fireEvent.change(screen.getByLabelText('Coluna de nota planilha.xlsx'), {
      target: { value: '1' },
    });
    fireEvent.click(screen.getByLabelText(/Confirmo que conferi/i));

    // Sessão muda sem rerender antes de clicar Aplicar
    encerrarContaIA();
    fireEvent.click(screen.getByRole('button', { name: /Aplicar 2 notas ao Simulado/ }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/conta|contexto|alterados/i);
  });
});
