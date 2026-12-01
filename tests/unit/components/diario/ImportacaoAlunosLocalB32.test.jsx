// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
  act,
} from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  contaAtualIA: 'firebase:docente-diario-1',
  importarXlsxOuCsv: vi.fn(),
  lerPdf: vi.fn(),
  lerImagemOCR: vi.fn(),
}));

vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({
  obterContaAtualIA: () => mocks.contaAtualIA,
}));

vi.mock('@/utils/diario/importXlsx', () => ({
  importarXlsxOuCsv: mocks.importarXlsxOuCsv,
}));

vi.mock('@/infraestrutura/documentos/leitorDocumentoLocalOCR', () => ({
  extrairTextoPdfPorPaginaLocal: mocks.lerPdf,
  extrairTextoImagemLocalOCR: mocks.lerImagemOCR,
  RECURSOS_ESTATICOS_OCR_LOCAL: [],
}));

import { ImportModal } from '../../../../frontend/src/components/diario/ImportModal';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function criarTurmaBase(overrides = {}) {
  return {
    id: 'turma-9a',
    nome: '9º Ano A',
    alunos: [{ id: 'a0', nome: 'DIEGO FERREIRA LIMA' }],
    ...overrides,
  };
}

describe('IA-03 B3.2a — ImportModal com leitura 100% local e revisão explícita', () => {
  let fetchMock;
  let setItemSpy;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.contaAtualIA = 'firebase:docente-diario-1';
    fetchMock = vi.fn(() => {
      throw new Error('ImportModal não deve chamar rede externa nem IA');
    });
    vi.stubGlobal('fetch', fetchMock);
    setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
  });

  afterEach(() => {
    cleanup();
    mocks.contaAtualIA = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('preserva XLSX/CSV localmente e só chama onConfirm após confirmação explícita', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    mocks.importarXlsxOuCsv.mockResolvedValueOnce([
      { nome: 'Ana Clara Mendes', dataNascimento: '1503' },
      { nome: 'Diego Ferreira Lima', dataNascimento: '2208' },
    ]);

    render(<ImportModal turma={criarTurmaBase()} onConfirm={onConfirm} onClose={onClose} />);

    const input = document.querySelector('input[type="file"]');
    const file = new File(['xlsx'], 'alunos.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fireEvent.change(input, { target: { files: [file] } });

    await screen.findByText(/ANA CLARA MENDES/i);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();

    const checkbox = screen.getByRole('checkbox', {
      name: /Confirmo que revisei a lista/i,
    });
    expect(checkbox).not.toBeChecked();

    const btnConfirmar = screen.getByRole('button', {
      name: /Adicionar 1 aluno/i,
    });
    expect(btnConfirmar).toBeDisabled();

    fireEvent.click(checkbox);
    expect(btnConfirmar).not.toBeDisabled();
    fireEvent.click(btnConfirmar);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith([
      { nome: 'ANA CLARA MENDES', dataNascimento: '1503' },
    ]);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('PDF local separa cabeçalhos descartados, candidatos, ambíguos e invalida confirmação ao editar', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    mocks.lerPdf.mockResolvedValueOnce({
      abortado: false,
      paginasProcessadas: 2,
      paginasOCR: 1,
      texto: [
        'ESCOLA MUNICIPAL MODELO',
        '1. BRUNO OLIVEIRA SANTOS 07/04/2011',
        '2. M. SILVA 10/05/2012',
      ].join('\n'),
    });

    render(<ImportModal turma={criarTurmaBase()} onConfirm={onConfirm} onClose={onClose} />);
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, {
      target: { files: [new File(['pdf'], 'lista.pdf', { type: 'application/pdf' })] },
    });

    await screen.findByRole('checkbox', {
      name: /Selecionar candidato BRUNO OLIVEIRA SANTOS/i,
    });
    expect(screen.getByText(/^ESCOLA MUNICIPAL MODELO$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Texto extraído localmente/i)).toHaveValue(
      'ESCOLA MUNICIPAL MODELO\n1. BRUNO OLIVEIRA SANTOS 07/04/2011\n2. M. SILVA 10/05/2012',
    );
    expect(onConfirm).not.toHaveBeenCalled();

    // Confirma, depois edita candidato -> confirmação deve ser invalidada
    const checkbox = screen.getByRole('checkbox', {
      name: /Confirmo que revisei a lista/i,
    });
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: /Editar BRUNO OLIVEIRA SANTOS/i }));
    const editInput = screen.getByLabelText(/Nome do candidato BRUNO OLIVEIRA SANTOS/i);
    fireEvent.change(editInput, { target: { value: 'Bruno Oliveira Silva' } });
    fireEvent.blur(editInput);

    expect(
      screen.getByRole('checkbox', { name: /Confirmo que revisei a lista/i }),
    ).not.toBeChecked();
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Confirmo que revisei a lista/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Adicionar 1 aluno/i }));

    expect(onConfirm).toHaveBeenCalledWith([
      { nome: 'BRUNO OLIVEIRA SILVA', dataNascimento: '0704' },
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('falha do OCR local não chama provedor IA e oferece colagem local revisável', async () => {
    const onConfirm = vi.fn();
    mocks.lerImagemOCR
      .mockRejectedValueOnce(
        new Error('Não foi possível ler a imagem localmente. Para listas manuscritas ou fotos com pouca nitidez, cole os nomes ou importe uma planilha XLSX/CSV.'),
      )
      .mockRejectedValueOnce(
        new Error('Não foi possível ler a imagem localmente. Para listas manuscritas ou fotos com pouca nitidez, cole os nomes ou importe uma planilha XLSX/CSV.'),
      );

    render(<ImportModal turma={criarTurmaBase()} onConfirm={onConfirm} onClose={vi.fn()} />);

    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, {
      target: { files: [new File(['img'], 'manuscrito.png', { type: 'image/png' })] },
    });

    await screen.findByText(/Não foi possível ler a imagem localmente/i);
    expect(fetchMock).not.toHaveBeenCalled();

    // Tentar novamente reexecuta apenas localmente (sem IA externa)
    fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/i }));
    await waitFor(() => expect(mocks.lerImagemOCR).toHaveBeenCalledTimes(2));
    await screen.findByText(/Não foi possível ler a imagem localmente/i);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Colar lista localmente/i }));
    const textarea = screen.getByLabelText(/Texto da lista de alunos/i);
    fireEvent.change(textarea, {
      target: { value: '1. CARLA BEATRIZ ROCHA 22/07/2012' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Organizar linhas localmente/i }));

    await screen.findByRole('checkbox', {
      name: /Selecionar candidato CARLA BEATRIZ ROCHA/i,
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Confirmo que revisei a lista/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Adicionar 1 aluno/i }));

    expect(onConfirm).toHaveBeenCalledWith([
      { nome: 'CARLA BEATRIZ ROCHA', dataNascimento: '2207' },
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('troca de conta sem rerender, troca de turma e cancelamento interrompem leitura/bloqueiam confirmação obsoleta', async () => {
    const onConfirm = vi.fn();

    // 1. Troca de conta durante leitura em voo sem rerender aciona validarContinuacao=false e descarta resposta
    const dPdf = deferred();
    let capturedValidar = null;
    mocks.lerPdf.mockImplementationOnce(async (_file, opts) => {
      capturedValidar = opts.validarContinuacao;
      return dPdf.promise;
    });

    const { rerender } = render(
      <ImportModal turma={criarTurmaBase()} onConfirm={onConfirm} onClose={vi.fn()} />,
    );

    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, {
      target: { files: [new File(['pdf'], 'a.pdf', { type: 'application/pdf' })] },
    });

    await waitFor(() => expect(mocks.lerPdf).toHaveBeenCalledTimes(1));
    expect(capturedValidar()).toBe(true);

    // Troca sessão central sem rerender
    mocks.contaAtualIA = 'firebase:docente-diario-2';
    expect(capturedValidar()).toBe(false);

    await act(async () => {
      dPdf.resolve({
        abortado: false,
        paginasProcessadas: 1,
        paginasOCR: 0,
        texto: '1. ALUNO OBSSOLETO CONTA 1',
      });
      await Promise.resolve();
    });

    expect(screen.queryByText(/ALUNO OBSSOLETO CONTA 1/i)).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();

    // 2. Troca de conta sem rerender após preview montado impede onConfirm ao confirmar
    mocks.contaAtualIA = 'firebase:docente-diario-2';
    mocks.lerPdf.mockResolvedValueOnce({
      abortado: false,
      paginasProcessadas: 1,
      paginasOCR: 0,
      texto: '1. HELENA SOUZA MARTINS',
    });
    rerender(
      <ImportModal turma={criarTurmaBase({ id: 'turma-9b', nome: '9º Ano B', alunos: [] })} onConfirm={onConfirm} onClose={vi.fn()} />,
    );
    const input2 = document.querySelector('input[type="file"]');
    fireEvent.change(input2, {
      target: { files: [new File(['pdf'], 'b.pdf', { type: 'application/pdf' })] },
    });

    await screen.findByRole('checkbox', {
      name: /Selecionar candidato HELENA SOUZA MARTINS/i,
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Confirmo que revisei a lista/i }),
    );

    // Troca conta para docente 3 sem rerender antes de clicar no botão final
    mocks.contaAtualIA = 'firebase:docente-diario-3';
    fireEvent.click(screen.getByRole('button', { name: /Adicionar 1 aluno/i }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('resposta tardia da operação 1 após cancelamento e nova operação 2 não sobrescreve nem destrava a operação 2', async () => {
    const onConfirm = vi.fn();
    const d1 = deferred();
    const d2 = deferred();
    mocks.lerPdf
      .mockReturnValueOnce(d1.promise)
      .mockReturnValueOnce(d2.promise);

    render(<ImportModal turma={criarTurmaBase()} onConfirm={onConfirm} onClose={vi.fn()} />);

    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, {
      target: { files: [new File(['pdf1'], 'op1.pdf', { type: 'application/pdf' })] },
    });
    await screen.findByRole('button', { name: /Cancelar leitura/i });

    // Cancela operação 1 e inicia operação 2
    fireEvent.click(screen.getByRole('button', { name: /Cancelar leitura/i }));
    const inputNovo = document.querySelector('input[type="file"]');
    fireEvent.change(inputNovo, {
      target: { files: [new File(['pdf2'], 'op2.pdf', { type: 'application/pdf' })] },
    });
    await waitFor(() => expect(mocks.lerPdf).toHaveBeenCalledTimes(2));

    // Resolve operação 1 tardiamente
    await act(async () => {
      d1.resolve({
        abortado: false,
        paginasProcessadas: 1,
        paginasOCR: 0,
        texto: '1. ZUMBI OP1',
      });
      await Promise.resolve();
    });

    // Operação 2 ainda deve estar processando e sem texto de op1
    expect(screen.getByText(/Lendo arquivo localmente/i)).toBeInTheDocument();
    expect(screen.queryByText(/ZUMBI OP1/i)).toBeNull();

    await act(async () => {
      d2.resolve({
        abortado: false,
        paginasProcessadas: 1,
        paginasOCR: 0,
        texto: '1. ALUNO VALIDO SEGUNDO',
      });
      await Promise.resolve();
    });

    await screen.findByRole('checkbox', {
      name: /Selecionar candidato ALUNO VALIDO SEGUNDO/i,
    });
    expect(screen.queryByText(/ZUMBI OP1/i)).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
