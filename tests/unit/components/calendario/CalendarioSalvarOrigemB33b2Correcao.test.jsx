import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseMock = vi.hoisted(() => ({
  auth: { currentUser: null },
}));
const apiMock = vi.hoisted(() => ({
  api: { getTokens: vi.fn(() => ({ access: null })) },
}));
const hookMock = vi.hoisted(() => ({
  salvarPlanejamento: vi.fn(),
  prepararArquivoLocalParaRevisao: vi.fn(),
  regerarBitmapAchatadoPagina: vi.fn(),
  liberarRecursosPreparacao: vi.fn(),
  enviarPaginasRevisadasParaOCR: vi.fn(),
}));

vi.mock('@/lib/firebase', () => firebaseMock);
vi.mock('@/lib/api-client', () => apiMock);
vi.mock('@/hooks/calendario/useCalendarioPedagogico', () => ({
  useCalendarioPedagogico: () => ({ salvarPlanejamento: hookMock.salvarPlanejamento }),
}));
vi.mock('@/infraestrutura/documentos/preparacaoLocalArquivo', () => ({
  prepararArquivoLocalParaRevisao: hookMock.prepararArquivoLocalParaRevisao,
  regerarBitmapAchatadoPagina: hookMock.regerarBitmapAchatadoPagina,
  liberarRecursosPreparacao: hookMock.liberarRecursosPreparacao,
}));
vi.mock('@/aplicacao/ai/orquestradorOCRRevisado', () => ({
  enviarPaginasRevisadasParaOCR: hookMock.enviarPaginasRevisadasParaOCR,
}));

import { ImportPlanejamentoModal } from '@/components/calendario/ImportPlanejamentoModal';
import { AIConfig } from '@/dominio/ai/AIConfig';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import { encerrarContaIA, registrarContaFirebaseIA } from '@/infraestrutura/ai/sessaoClienteIA';

function autenticarFirebase(uid, { apiKey = 'AIzaSinteticaOrigem123', token = `tok-${uid}` } = {}) {
  const getIdToken = vi.fn(async () => token);
  firebaseMock.auth.currentUser = { uid, getIdToken };
  registrarContaFirebaseIA(uid);
  new AIConfigContaRepository().salvarLocal(
    new AIConfig({ provider: 'gemini', apiKey, model: 'gemini-2.5-flash' }),
    `firebase:${uid}`,
  );
  return { getIdToken };
}

function propsBase(overrides = {}) {
  return {
    isOpen: true,
    onClose: vi.fn(),
    onImportSuccess: vi.fn(),
    turmaSelecionada: {
      id: 'turma-origem-1',
      nome: '201',
      disciplina: 'Biologia',
    },
    anoLetivo: 2027,
    ...overrides,
  };
}

async function prepararPreviaTopicos(textoPlanejamento = 'Plano original Turma A') {
  fireEvent.change(screen.getByLabelText('Texto do planejamento'), {
    target: { value: textoPlanejamento },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
  fireEvent.click(await screen.findByRole('checkbox', { name: /Confirmo que conferi esta cópia textual/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
  await screen.findByLabelText('Título do conteúdo 1');
}

describe('IA-03 B3.3b2 Correção P1 — Origem imutável e sessão pré-persistência no ImportPlanejamentoModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hookMock.salvarPlanejamento.mockReset();
    sessionStorage.clear();
    localStorage.clear();
    encerrarContaIA();
    firebaseMock.auth.currentUser = null;
    apiMock.api.getTokens.mockReturnValue({ access: null });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          topicos: [
            {
              ordem: 1,
              titulo: 'Genética Mendeliana',
              descricao: 'Primeira lei de Mendel',
              duracaoEstimadaAulas: 2,
            },
          ],
        }),
      })),
    );
  });

  afterEach(() => {
    cleanup();
    encerrarContaIA();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('salva normalmente no mesmo contexto preservando edição dos tópicos, modo e retorno ao texto original', async () => {
    autenticarFirebase('prof-a');
    const onSalvar = vi.fn().mockResolvedValue(undefined);
    const props = propsBase({ onSalvar });

    render(<ImportPlanejamentoModal {...props} />);
    await prepararPreviaTopicos('Plano original Biologia');

    // Voltar ao texto preserva a fonte original e permite re-organizar no mesmo contexto
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao texto' }));
    expect(screen.getByLabelText('Texto do planejamento')).toHaveValue('Plano original Biologia');

    fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: /Confirmo que conferi esta cópia textual/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
    const inputTitulo = await screen.findByLabelText('Título do conteúdo 1');

    fireEvent.change(inputTitulo, { target: { value: 'Genética Revisada' } });
    fireEvent.change(screen.getByLabelText('Descrição do conteúdo 1'), {
      target: { value: 'Herdabilidade e cruzamentos' },
    });
    fireEvent.change(screen.getByLabelText('Duração do conteúdo 1 (aulas)'), {
      target: { value: '4' },
    });

    fireEvent.click(screen.getByRole('radio', { name: /Substituir conteúdos pendentes/i }));
    expect(screen.getByRole('radio', { name: /Substituir conteúdos pendentes/i })).toBeChecked();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
    });

    await waitFor(() => expect(onSalvar).toHaveBeenCalledTimes(1));
    expect(onSalvar).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          ordem: 1,
          titulo: 'Genética Revisada',
          descricao: 'Herdabilidade e cruzamentos',
          duracaoEstimadaAulas: 4,
          associado: false,
        }),
      ],
      { modo: 'substituir' },
    );
    expect(props.onImportSuccess).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('salva normalmente pelo caminho padrão salvarPlanejamento no modo mesclar no mesmo contexto válido', async () => {
    autenticarFirebase('prof-a');
    hookMock.salvarPlanejamento.mockResolvedValueOnce(undefined);
    const props = propsBase();

    render(<ImportPlanejamentoModal {...props} />);
    await prepararPreviaTopicos('Plano Biologia Mesclar');

    fireEvent.click(screen.getByRole('radio', { name: /Substituir conteúdos pendentes/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Adicionar aos conteúdos existentes/i }));
    expect(screen.getByRole('radio', { name: /Adicionar aos conteúdos existentes/i })).toBeChecked();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
    });

    await waitFor(() => expect(hookMock.salvarPlanejamento).toHaveBeenCalledTimes(1));
    expect(hookMock.salvarPlanejamento).toHaveBeenCalledWith(
      'turma-origem-1',
      [
        expect.objectContaining({
          ordem: 1,
          titulo: 'Genética Mendeliana',
          associado: false,
        }),
      ],
      { modo: 'mesclar' },
    );
    expect(props.onImportSuccess).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])(
    'bloqueia persistência antes de iniciar quando sessão é encerrada antes de salvar sem rerender (callback próprio=%s)',
    async (callbackProprio) => {
      autenticarFirebase('prof-a');
      const onSalvar = vi.fn().mockResolvedValue(undefined);
      const props = propsBase(callbackProprio ? { onSalvar } : {});

      render(<ImportPlanejamentoModal {...props} />);
      await prepararPreviaTopicos();

      // Sessão é encerrada sem rerender antes de clicar em Salvar conteúdos
      encerrarContaIA();
      firebaseMock.auth.currentUser = null;

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
      });

      expect(onSalvar).not.toHaveBeenCalled();
      expect(hookMock.salvarPlanejamento).not.toHaveBeenCalled();
      expect(props.onImportSuccess).not.toHaveBeenCalled();
      expect(props.onClose).not.toHaveBeenCalled();

      const alerta = screen.getByRole('alert');
      expect(alerta).toHaveTextContent(/sessão|contexto/i);
      expect(alerta).toHaveTextContent(/não foram salvos|feche e reabra/i);
      expect(screen.getByRole('button', { name: 'Salvar conteúdos' })).toBeDisabled();

      // Retorno seguro / fechamento continua acessível ao usuário
      const btnCancelar = screen.getByRole('button', { name: 'Cancelar' });
      expect(btnCancelar).not.toBeDisabled();
      fireEvent.click(btnCancelar);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    },
  );

  it('troca de sessão durante await de salvamento descarta onImportSuccess e onClose sem prometer rollback', async () => {
    autenticarFirebase('prof-a');
    let resolverSave;
    const onSalvar = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverSave = resolve;
        }),
    );
    const props = propsBase({ onSalvar });

    render(<ImportPlanejamentoModal {...props} />);
    await prepararPreviaTopicos();

    fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
    await waitFor(() => expect(resolverSave).toBeTypeOf('function'));
    expect(onSalvar).toHaveBeenCalledTimes(1);

    // Troca de conta durante a operação em andamento
    autenticarFirebase('prof-b');
    await act(async () => {
      resolverSave();
    });

    expect(props.onImportSuccess).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/sessão|turma mudou/i);
    expect(alerta.textContent).not.toMatch(/rollback|desfeit|revertid/i);
    expect(screen.getByRole('button', { name: 'Salvar conteúdos' })).toBeDisabled();
  });

  it('erro de gravação preserva edição e modo para retry explícito no mesmo contexto válido e bloqueia duplo clique', async () => {
    autenticarFirebase('prof-a');
    let resolverRetry;
    const onSalvar = vi
      .fn()
      .mockRejectedValueOnce(new Error('Falha transitória ao salvar'))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolverRetry = resolve;
          }),
      );
    const props = propsBase({ onSalvar });

    render(<ImportPlanejamentoModal {...props} />);
    await prepararPreviaTopicos();

    fireEvent.change(screen.getByLabelText('Título do conteúdo 1'), {
      target: { value: 'Genética Editada Retry' },
    });
    fireEvent.click(screen.getByRole('radio', { name: /Substituir conteúdos pendentes/i }));

    // 1ª tentativa falha no mesmo contexto válido
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('Falha transitória ao salvar');
    expect(props.onImportSuccess).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Título do conteúdo 1')).toHaveValue('Genética Editada Retry');
    expect(screen.getByRole('radio', { name: /Substituir conteúdos pendentes/i })).toBeChecked();

    const btnSalvar = screen.getByRole('button', { name: 'Salvar conteúdos' });
    expect(btnSalvar).not.toBeDisabled();

    // Retry explícito + duplo clique simultâneo bloqueado
    fireEvent.click(btnSalvar);
    fireEvent.click(btnSalvar);

    await waitFor(() => expect(resolverRetry).toBeTypeOf('function'));
    expect(onSalvar).toHaveBeenCalledTimes(2);
    expect(onSalvar).toHaveBeenLastCalledWith(
      [
        expect.objectContaining({
          titulo: 'Genética Editada Retry',
          associado: false,
        }),
      ],
      { modo: 'substituir' },
    );

    await act(async () => {
      resolverRetry();
    });

    await waitFor(() => expect(props.onImportSuccess).toHaveBeenCalledTimes(1));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
