/**
 * Testes de Concorrência e Propriedade de Operação — IA-03 B2.1 (Correção da Revisão)
 *
 * Valida em `/adaptacoes` que:
 * 1. Invalidar uma operação em voo (modo, aluno, arquivo, atividade) libera imediatamente
 *    a interface e descarta respostas 200/500 obsoletas;
 * 2. O término atrasado da operação #1 NÃO libera prematuramente a operação #2 já em voo
 *    (impedindo duplo envio) nem sobrescreve o contexto da operação #2.
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';

const estadoMock = vi.hoisted(() => ({
  user: { uid: 'docente-concorrencia-1', displayName: 'Docente 1' },
  extratorDoc: vi.fn(async () => ({
    texto: 'Questão extraída do novo anexo.',
    nomeArquivo: 'novo_material.txt',
    tamanhoBytes: 32,
    tipo: 'txt',
    totalCaracteres: 31,
  })),
  ultimoCallbackImportarTurma: null,
  ultimoCallbackBancoAtiv: null,
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: estadoMock.user }),
  useOptionalAuth: () => ({ user: estadoMock.user }),
}));

vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  doc: () => ({}),
  getDoc: async () => ({ exists: () => false }),
}));

vi.mock('@/hooks/useAIConfig', () => ({
  useAIConfig: () => ({
    temChave: true,
    provider: 'openai',
    getAIHeaders: () => ({ 'x-user-ai-provider': 'openai', 'x-user-ai-key': 'sk-ficticia' }),
  }),
}));

vi.mock('@/utils/aiHeaders', () => ({
  obterHeadersAutenticadosIA: vi.fn(async ({ contaEsperada } = {}) => {
    if (contaEsperada && estadoMock.user?.uid !== contaEsperada) {
      const err = new Error('CONTA_ALTERADA');
      err.code = 'AI_ACCOUNT_CHANGED';
      throw err;
    }
    return {
      authorization: `Bearer token-${estadoMock.user?.uid || 'anon'}`,
      'x-user-ai-auth-provider': 'firebase',
      'x-user-ai-provider': 'openai',
      'x-user-ai-key': 'sk-ficticia',
      'x-user-ai-model': 'gpt-4o-mini',
    };
  }),
}));

vi.mock('@/utils/atividades/documentExtractor', () => ({
  extractTextFromDocument: (...args) => estadoMock.extratorDoc(...args),
}));

vi.mock('@/components/adaptacoes/ModalImportarAtividadeTurma', () => ({
  ModalImportarAtividadeTurma: (props) => {
    estadoMock.ultimoCallbackImportarTurma = props.onImportarAtividade;
    return null;
  },
}));

vi.mock('@/components/adaptacoes/ModalBancoAtividades', () => ({
  ModalBancoAtividades: (props) => {
    estadoMock.ultimoCallbackBancoAtiv = props.onCarregarAtividade;
    return null;
  },
}));

vi.mock('@/infraestrutura/adaptacoes/AlunoAdaptadoRepository', () => ({
  AlunoAdaptadoRepository: class {
    async listarAlunos() {
      return [];
    }
  },
}));
vi.mock('@/infraestrutura/adaptacoes/AtividadeAdaptadaRepository', () => ({
  AtividadeAdaptadaRepository: class {},
}));
vi.mock('@/infraestrutura/adaptacoes/QuestaoAdaptadaRepository', () => ({
  QuestaoAdaptadaRepository: class {
    async listarQuestoes() {
      return [];
    }
  },
}));
vi.mock('@/infraestrutura/adaptacoes/ProvaAdaptadaRepository', () => ({
  ProvaAdaptadaRepository: class {
    async listarProvas() {
      return [];
    }
  },
}));

import AdaptacoesPage from '@/app/adaptacoes/page';

function criarRespostaValida(titulo, nomeEsperado = 'Estudante') {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      versaoVisual: 2,
      sucesso: true,
      titulo,
      disciplina: 'Língua Portuguesa',
      anoEscolar: '8º Ano',
      aluno: { nome: nomeEsperado, necessidades: ['tea'] },
      diretrizesHarmonizadas: ['Instruções curtas e literais'],
      atividadeAdaptada: {
        instrucoesAluno: 'Siga cada etapa.',
        questoes: [
          {
            numero: 1,
            enunciado: `Enunciado de ${titulo}`,
            tipo: 'multipla_escolha',
            alternativas: ['A) Correta', 'B) Distrator 1', 'C) Distrator 2'],
            gabarito: 'A',
          },
        ],
      },
      guiaMediacao: {
        objetivoPedagogicoInalterado: 'Objetivo preservado.',
        tempoEstimado: '25 minutos',
        passoAPassoProfessor: ['Passo único.'],
      },
    }),
  };
}

describe('IA-03 B2.1 — Propriedade e Liberação de Operação em Concorrência', () => {
  beforeEach(() => {
    estadoMock.user = { uid: 'docente-concorrencia-1', displayName: 'Docente 1' };
    estadoMock.ultimoCallbackImportarTurma = null;
    estadoMock.ultimoCallbackBancoAtiv = null;
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('operação #1 invalidada por troca de modo NÃO trava o botão e seu término tardio NÃO destrava nem sobrescreve uma nova operação #2 em voo', async () => {
    const pendentes = [];
    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          pendentes.push(resolve);
        })
    );
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(<AdaptacoesPage />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });

    // Inicia Operação #1 no modo Adaptar
    fireEvent.change(container.querySelector('#input-conteudo-base'), {
      target: { value: 'Questão original da Operação 1.' },
    });
    fireEvent.click(screen.getByText(/Transtorno do Espectro Autista/i));
    fireEvent.click(container.querySelector('#btn-submeter-geracao'));

    const previa1 = await screen.findByRole('region', {
      name: /Revisão do conteúdo enviado à IA/i,
    });
    fireEvent.click(within(previa1).getByRole('checkbox', { name: /Conferi a cópia textual/i }));
    fireEvent.click(
      within(previa1).getByRole('button', { name: /Enviar cópia revisada para IA/i })
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(container.querySelector('#btn-submeter-geracao')).toBeDisabled();

    // Troca para modo Criar enquanto Operação #1 ainda está pendente:
    // deve liberar imediatamente o botão para a nova operação e fechar a prévia #1
    fireEvent.click(container.querySelector('#tab-modo-criar'));
    expect(container.querySelector('#btn-submeter-geracao')).not.toBeDisabled();
    expect(
      screen.queryByRole('region', { name: /Revisão do conteúdo enviado à IA/i })
    ).not.toBeInTheDocument();

    // Inicia Operação #2 no modo Criar antes da #1 terminar
    fireEvent.change(container.querySelector('#input-tema'), {
      target: { value: 'Tema novo da Operação 2.' },
    });
    fireEvent.click(container.querySelector('#btn-submeter-geracao'));
    const previa2 = await screen.findByRole('region', {
      name: /Revisão do conteúdo enviado à IA/i,
    });
    fireEvent.click(within(previa2).getByRole('checkbox', { name: /Conferi a cópia textual/i }));
    const btnEnviar2 = within(previa2).getByRole('button', {
      name: /Enviar cópia revisada para IA/i,
    });
    fireEvent.click(btnEnviar2);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(container.querySelector('#btn-submeter-geracao')).toBeDisabled();

    // Agora a Operação #1 antiga termina (com HTTP 200 obsoleto) ENQUANTO a #2 segue em voo!
    await act(async () => {
      pendentes[0](criarRespostaValida('RESULTADO_OBSOLETO_OP1'));
      await new Promise((r) => setTimeout(r, 20));
    });

    // 1) Resultado obsoleto #1 foi descartado:
    expect(screen.queryByText('RESULTADO_OBSOLETO_OP1')).not.toBeInTheDocument();
    // 2) O finally da Operação #1 NÃO liberou a Operação #2 ainda em voo:
    expect(container.querySelector('#btn-submeter-geracao')).toBeDisabled();
    fireEvent.click(
      within(previa2).getByRole('button', { name: /Enviando cópia revisada/i })
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Agora a Operação #2 legítima conclui:
    await act(async () => {
      pendentes[1](criarRespostaValida('RESULTADO_VALIDO_OP2'));
    });
    await screen.findByText('RESULTADO_VALIDO_OP2');

    // Ao voltar ao formulário, o botão está liberado normalmente
    fireEvent.click(screen.getByRole('button', { name: /Fazer Nova Adaptação/i }));
    expect(container.querySelector('#btn-submeter-geracao')).not.toBeDisabled();
  });

  it('destrava geração e descarta resposta pendente ao alterar aluno, anexar/limpar arquivo ou importar atividade da turma', async () => {
    const pendentes = [];
    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          pendentes.push(resolve);
        })
    );
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(<AdaptacoesPage />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });

    fireEvent.change(container.querySelector('#input-conteudo-base'), {
      target: { value: 'Exercício inicial.' },
    });
    fireEvent.click(screen.getByText(/Transtorno do Espectro Autista/i));

    const dispararEnvioPendente = async () => {
      const antes = fetchMock.mock.calls.length;
      fireEvent.click(container.querySelector('#btn-submeter-geracao'));
      const previa = await screen.findByRole('region', {
        name: /Revisão do conteúdo enviado à IA/i,
      });
      fireEvent.click(within(previa).getByRole('checkbox', { name: /Conferi a cópia textual/i }));
      fireEvent.click(
        within(previa).getByRole('button', { name: /Enviar cópia revisada para IA/i })
      );
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(antes + 1));
      expect(container.querySelector('#btn-submeter-geracao')).toBeDisabled();
    };

    // Caso 1: Alterar identificação do estudante durante envio -> destrava e ignora resposta 200 antiga
    await dispararEnvioPendente();
    fireEvent.change(container.querySelector('#input-nome-aluno'), {
      target: { value: 'Novo Estudante' },
    });
    expect(container.querySelector('#btn-submeter-geracao')).not.toBeDisabled();
    await act(async () => {
      pendentes[0](criarRespostaValida('OBSOLETO_ALUNO_ANTIGO'));
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(screen.queryByText('OBSOLETO_ALUNO_ANTIGO')).not.toBeInTheDocument();
    expect(container.querySelector('#btn-submeter-geracao')).not.toBeDisabled();

    // Caso 2: Anexar novo arquivo durante envio -> destrava após leitura e ignora falha 500 antiga
    await dispararEnvioPendente();
    const inputUpload = container.querySelector('#upload-documento-atividade');
    await act(async () => {
      fireEvent.change(inputUpload, {
        target: { files: [new File(['conteudo'], 'novo_material.txt', { type: 'text/plain' })] },
      });
    });
    await waitFor(() =>
      expect(container.querySelector('#input-conteudo-base')).toHaveValue(
        'Questão extraída do novo anexo.'
      )
    );
    await act(async () => {
      pendentes[1]({
        ok: false,
        status: 500,
        json: async () => ({ error: 'ERRO_OBSOLETO_ARQUIVO_ANTIGO' }),
      });
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(screen.queryByText(/ERRO_OBSOLETO_ARQUIVO_ANTIGO/)).not.toBeInTheDocument();
    expect(container.querySelector('#btn-submeter-geracao')).not.toBeDisabled();

    // Caso 3: Importar atividade da turma durante envio -> destrava e descarta resposta antiga
    await dispararEnvioPendente();
    await act(async () => {
      estadoMock.ultimoCallbackImportarTurma({
        tema: 'Ecossistemas',
        disciplina: 'Ciências',
        anoEscolar: '7º Ano',
        conteudoBase: 'Questão importada da turma.',
      });
    });
    expect(container.querySelector('#btn-submeter-geracao')).not.toBeDisabled();
    await act(async () => {
      pendentes[2](criarRespostaValida('OBSOLETO_ANTES_IMPORTACAO'));
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(screen.queryByText('OBSOLETO_ANTES_IMPORTACAO')).not.toBeInTheDocument();
    expect(container.querySelector('#btn-submeter-geracao')).not.toBeDisabled();
  });
});
