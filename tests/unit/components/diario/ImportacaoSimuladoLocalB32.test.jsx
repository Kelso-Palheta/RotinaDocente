import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  auth: { currentUser: { uid: 'docente-1' } },
}));

function cel(v, extra = {}) {
  if (extra.formula) {
    return {
      valorBruto: '',
      textoExibicao: '',
      tipo: 'formula',
      formula: extra.formula,
      valorCacheado: extra.valorCacheado ?? null,
      vazio: false,
    };
  }
  const vazio = v === undefined || v === null || v === '';
  return {
    valorBruto: vazio ? '' : v,
    textoExibicao: vazio ? '' : String(v),
    tipo: typeof v === 'number' ? 'numero' : 'texto',
    formula: null,
    valorCacheado: null,
    vazio,
  };
}

function criarTurma(overrides = {}) {
  return {
    id: 'turma-1',
    nome: '202',
    alunos: [
      { id: 'a1', nome: 'ANA LUCIA' },
      { id: 'a2', nome: 'BRUNO SOUZA' },
      { id: 'a3', nome: 'CARLA LIMA' },
    ],
    bimestres: {
      '3': {
        config: { simuladoMaxLanca: 10 },
        notas: {
          a2: { simulado: 0 },
        },
      },
    },
    ...overrides,
  };
}

describe('IA-03 B3.2b — ImportarSimuladoModal 100% local e revisão docente', () => {
  let fetchSpy;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    registrarContaFirebaseIA('docente-1');
    fetchSpy = vi.fn(() => {
      throw new Error('fetch externo proibido no modal de notas');
    });
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    encerrarContaIA();
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('exige escolha explícita de aba e colunas na planilha, bloqueia fórmula até edição e exige confirmação desmarcada inicialmente', async () => {
    const turma = criarTurma();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    vi.mocked(lerArquivosSimuladoLocalmente).mockImplementation(async (_arqs, opts) => ({
      abortado: false,
      revisao: criarEstadoRevisaoSimulado({
        origem: opts.origem,
        turma: opts.turma,
        bimestre: opts.bimestre,
        arquivos: [
          {
            nomeArquivo: 'boletim.xlsx',
            fonte: 'xlsx',
            abas: [
              {
                nome: 'Resumo',
                linhas: [[cel('Aluno'), cel('Média')], [cel('ANA LUCIA'), cel(8)]],
              },
              {
                nome: 'Simulado 3B',
                linhas: [
                  [cel('Aluno'), cel('Atividade'), cel('Simulado 3B'), cel('Total')],
                  [cel('Ana Lucia'), cel(2), cel('7,5'), cel('', { formula: '=B2+C2', valorCacheado: 9.5 })],
                  [cel('Bruno Souza'), cel(1), cel(6), cel(7)],
                  [cel('Carla Lima'), cel(1), cel(0), cel(1)],
                ],
              },
            ],
          },
        ],
      }),
    }));

    render(<ImportarSimuladoModal turma={turma} bimestre={3} contaId="firebase:docente-1" onConfirm={onConfirm} onClose={onClose} />);

    const file = new File(['xlsx'], 'boletim.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fireEvent.change(screen.getByLabelText('Arquivos com notas do simulado'), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));

    const selectAba = await screen.findByLabelText('Aba da planilha boletim.xlsx');
    expect(selectAba.value).toBe('');
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.change(selectAba, { target: { value: 'Simulado 3B' } });
    fireEvent.change(screen.getByLabelText('Coluna de nome boletim.xlsx'), {
      target: { value: '0' },
    });
    // Seleciona Total (fórmula + aviso) primeiro
    fireEvent.change(screen.getByLabelText('Coluna de nota boletim.xlsx'), {
      target: { value: '3' },
    });

    expect(await screen.findByText(/Fórmula não revisada/i)).toBeInTheDocument();
    // Troca para a coluna Simulado 3B (índice 2)
    fireEvent.change(screen.getByLabelText('Coluna de nota boletim.xlsx'), {
      target: { value: '2' },
    });

    // Bruno tem nota 0 existente preservada; Ana (7,5) e Carla (0) estão prontas
    expect(await screen.findByText(/Nota existente/)).toBeInTheDocument();

    const confirmCheckbox = screen.getByLabelText(/Confirmo que conferi/i);
    expect(confirmCheckbox).not.toBeChecked();

    const btnAplicar = screen.getByRole('button', { name: /Aplicar 2 notas ao Simulado/ });
    expect(btnAplicar).toBeDisabled();

    // Edição de linha ou desseleção invalida confirmação e preserva exclusão explícita ao editar outra
    fireEvent.click(confirmCheckbox);
    expect(confirmCheckbox).toBeChecked();
    expect(btnAplicar).toBeEnabled();

    fireEvent.click(screen.getByLabelText('Selecionar nota 3')); // desmarca Carla
    expect(confirmCheckbox).not.toBeChecked();

    fireEvent.change(screen.getByLabelText('Nota extraída 1'), { target: { value: '8,25' } });
    // Carla segue desmarcada!
    expect(screen.getByLabelText('Selecionar nota 3')).not.toBeChecked();

    fireEvent.click(confirmCheckbox);
    const btnAplicar1 = screen.getByRole('button', { name: /Aplicar 1 nota ao Simulado/ });
    // Duplo clique dispara somente uma chamada ao callback canônico
    fireEvent.click(btnAplicar1);
    fireEvent.click(btnAplicar1);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
    expect(onConfirm).toHaveBeenCalledWith([{ nome: 'Ana Lucia', nota: '8,25' }]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('invalida confirmação quando roster, escala ou nota atual na turma mudam e exige conferência de outro bimestre/OCR ambíguo', async () => {
    const turmaInicial = criarTurma();
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    vi.mocked(lerArquivosSimuladoLocalmente).mockImplementation(async (_arqs, opts) => ({
      abortado: false,
      revisao: criarEstadoRevisaoSimulado({
        origem: opts.origem,
        turma: opts.turma,
        bimestre: opts.bimestre,
        arquivos: [
          {
            nomeArquivo: 'ocr.png',
            fonte: 'imagem_ocr_local',
            textoOriginal: 'ESCOLA MODELO - 2º BIMESTRE\nANA LUCIA 2,0 7,5\nCARLA LIMA 8',
          },
        ],
      }),
    }));

    const { rerender } = render(
      <ImportarSimuladoModal
        turma={turmaInicial}
        bimestre={3}
        contaId="firebase:docente-1"
        onConfirm={onConfirm}
        onClose={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText('Arquivos com notas do simulado'), {
      target: { files: [new File(['img'], 'ocr.png', { type: 'image/png' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));

    expect(await screen.findByText(/Coluna ambígua/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nota extraída 1'), { target: { value: '7,5' } });
    fireEvent.click(screen.getByLabelText(/Confirmo que conferi/i));

    // Ainda bloqueia até conferir alerta do 2º bimestre
    expect(screen.getByRole('button', { name: /Aplicar 2 notas ao Simulado/ })).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Conferir período ocr.png'));
    fireEvent.click(screen.getByLabelText(/Confirmo que conferi/i));
    expect(screen.getByRole('button', { name: /Aplicar 2 notas ao Simulado/ })).toBeEnabled();

    // Alterar escala da turma invalida confirmação imediatamente
    const turmaEscalaMenor = criarTurma({
      bimestres: { '3': { config: { simuladoMaxLanca: 5 }, notas: { a2: { simulado: 0 } } } },
    });
    rerender(
      <ImportarSimuladoModal
        turma={turmaEscalaMenor}
        bimestre={3}
        contaId="firebase:docente-1"
        onConfirm={onConfirm}
        onClose={() => {}}
      />,
    );
    expect(screen.getByLabelText(/Confirmo que conferi/i)).not.toBeChecked();
  });

  it('bloqueia troca de conta sem rerender, aborta leitura ao cancelar/desmontar e mantém rascunho em erro sem fechar modal novo', async () => {
    const turma = criarTurma();
    const onConfirm = vi.fn().mockRejectedValue(new Error('Falha ao salvar notas'));
    const onClose = vi.fn();

    let sinalRecebido = null;
    let resolverLeitura = null;
    vi.mocked(lerArquivosSimuladoLocalmente).mockImplementation((_arqs, opts) => {
      sinalRecebido = opts.signal;
      return new Promise((resolve) => {
        resolverLeitura = (custom = null) =>
          resolve(
            custom || {
              abortado: false,
              revisao: criarEstadoRevisaoSimulado({
                origem: opts.origem,
                turma: opts.turma,
                bimestre: opts.bimestre,
                arquivos: [
                  {
                    nomeArquivo: 'notas.pdf',
                    fonte: 'pdf_digital_local',
                    textoOriginal: 'ANA LUCIA 7,5',
                  },
                ],
              }),
            },
          );
      });
    });

    const { rerender, unmount } = render(
      <ImportarSimuladoModal
        turma={turma}
        bimestre={3}
        contaId="firebase:docente-1"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    fireEvent.change(screen.getByLabelText('Arquivos com notas do simulado'), {
      target: { files: [new File(['pdf'], 'notas.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));

    // Cancelar leitura dispara AbortSignal
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar leitura' }));
    expect(sinalRecebido?.aborted).toBe(true);

    // Resolve tardio da leitura cancelada não injeta candidatos
    await act(async () => {
      resolverLeitura();
    });
    expect(screen.queryByLabelText('Nome extraído 1')).not.toBeInTheDocument();

    // Nova leitura: conclui com sucesso e simula erro em onConfirm mantendo rascunho + retry
    fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));
    await act(async () => {
      resolverLeitura();
    });
    const checkbox = await screen.findByLabelText(/Confirmo que conferi/i);
    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: /Aplicar 1 nota ao Simulado/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Falha ao salvar notas');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nome extraído 1')).toHaveValue('ANA LUCIA');

    // Troca de conta na sessão SEM rerender do componente bloqueia aplicação antes do callback
    encerrarContaIA();
    fireEvent.click(screen.getByRole('button', { name: /Aplicar 1 nota ao Simulado/ }));
    expect(onConfirm).toHaveBeenCalledTimes(1); // não disparou 2ª vez após perda de sessão
    expect(screen.getByRole('alert')).toHaveTextContent(/conta|contexto|sessão/i);

    // Remonta e desmonta durante leitura: aborta signal
    registrarContaFirebaseIA('docente-2');
    rerender(
      <ImportarSimuladoModal
        turma={turma}
        bimestre={4}
        contaId="firebase:docente-2"
        onConfirm={vi.fn()}
        onClose={onClose}
      />,
    );
    fireEvent.change(screen.getByLabelText('Arquivos com notas do simulado'), {
      target: { files: [new File(['pdf'], 'n2.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ler arquivos' }));
    const signal2 = sinalRecebido;
    unmount();
    expect(signal2?.aborted).toBe(true);
  });
});
