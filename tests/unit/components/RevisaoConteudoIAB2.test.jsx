/**
 * Testes de Interface e Integração de Página — IA-03 B2.1:
 * Prévia Editável da Cópia Externa em `/redacao` e `/adaptacoes`
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';

const sessaoMock = vi.hoisted(() => ({
  user: { uid: 'prof-conta-a', displayName: 'Docente A' },
  perfil: { nome: 'Docente A', modulos_permitidos: ['redacao-corretor'] },
  salvarRedacao: vi.fn(),
  turmas: [
    {
      id: 'turma-1',
      nome: '3º EM A',
      anoLetivo: 2026,
      alunos: [
        { id: 'aluno-1', nome: 'SENTINELA_NOME_CLARA_MENDES', dataNascimento: '1503' },
        { id: 'aluno-2', nome: 'Outro Estudante', dataNascimento: '2004' },
      ],
    },
  ],
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ user: sessaoMock.user, perfil: sessaoMock.perfil, loading: false }),
  useOptionalAuth: () => ({ user: sessaoMock.user }),
}));

vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/redacao',
}));

vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  doc: () => ({}),
  getDoc: async () => ({ exists: () => false }),
}));

vi.mock('@/hooks/diario/usePersistenciaDiario', () => ({
  usePersistenciaDiario: () => ({
    turmas: sessaoMock.turmas,
    carregando: false,
    erro: '',
    tentarNovamente: vi.fn(),
  }),
}));

vi.mock('@/hooks/useAIConfig', () => ({
  useAIConfig: () => ({
    temChave: true,
    provider: 'openai',
    getAIHeaders: () => ({ 'x-user-ai-provider': 'openai', 'x-user-ai-key': 'sk-ficticia' }),
  }),
}));

vi.mock('@/utils/aiHeaders', () => ({
  getClientAIHeaders: () => ({
    'x-user-ai-provider': 'openai',
    'x-user-ai-key': 'sk-ficticia',
    'x-user-ai-model': 'gpt-4o-mini',
  }),
  obterHeadersAutenticadosIA: vi.fn(async ({ contaEsperada } = {}) => {
    if (contaEsperada && sessaoMock.user?.uid !== contaEsperada) {
      const err = new Error('CONTA_ALTERADA');
      err.code = 'AI_ACCOUNT_CHANGED';
      throw err;
    }
    return {
      authorization: `Bearer token-${sessaoMock.user?.uid || 'anon'}`,
      'x-user-ai-auth-provider': 'firebase',
      'x-user-ai-provider': 'openai',
      'x-user-ai-key': 'sk-ficticia',
      'x-user-ai-model': 'gpt-4o-mini',
    };
  }),
}));

vi.mock('@/lib/redacao/repositorio', () => ({
  salvarRedacao: (...args) => sessaoMock.salvarRedacao(...args),
}));

vi.mock('@/components/redacao/RevisaoRedacao', () => ({
  default: () => <div>Revisão docente pós-correção</div>,
}));

vi.mock('@/lib/redacao/pdf-generator', () => ({
  generatePDF: vi.fn(),
}));

vi.mock('@/infraestrutura/alunos/registroCliente', () => ({
  resolverAcessoAluno: vi.fn(async () => ({
    login: 'clara1503',
    loginKey: 'hash-login-clara',
  })),
}));

vi.mock('@/infraestrutura/adaptacoes/AlunoAdaptadoRepository', () => ({
  AlunoAdaptadoRepository: class {
    async listarAlunos() {
      return [];
    }
  },
}));
vi.mock('@/infraestrutura/adaptacoes/AtividadeAdaptadaRepository', () => ({
  AtividadeAdaptadaRepository: class {
    async salvarAtividade(_uid, dados) {
      return { ...dados, id: 'ativ-salva-1' };
    }
  },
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

import RedacaoPage from '@/app/redacao/page';
import AdaptacoesPage from '@/app/adaptacoes/page';
import { obterHeadersAutenticadosIA } from '@/utils/aiHeaders';
import { resolverAcessoAluno } from '@/infraestrutura/alunos/registroCliente';

describe('IA-03 B2.1 — Prévia Editável e Isolamento de Cópia nas Páginas', () => {
  beforeEach(() => {
    sessaoMock.user = { uid: 'prof-conta-a', displayName: 'Docente A' };
    sessaoMock.salvarRedacao.mockReset();
    sessaoMock.salvarRedacao.mockImplementation(async (_uid, _id, data) => ({
      ...data,
      revision: 1,
    }));
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('Redação: abrir/cancelar não aciona rede, inicia desmarcado, invalida confirmação ao editar campo/opção e envia só cópia revisada preservando fonte original', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        result: 'Feedback analítico sobre leitura.',
        scores: {
          items: ['C1', 'C2', 'C3', 'C4', 'C5'].map((subject) => ({
            subject,
            A: 160,
            fullMark: 200,
          })),
          total: 800,
          modo: 'completa',
        },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<RedacaoPage />);
    await screen.findByLabelText('Nome do aluno');

    const textoFonteComSentinela =
      'Aluno: SENTINELA_NOME_CLARA_MENDES. O hábito da leitura amplia o repertório crítico.';
    const motivadorFonteComSentinela = 'Folha interna matrícula SENTINELA_MATRICULA_998877.';

    fireEvent.change(screen.getByLabelText('Nome do aluno'), {
      target: { value: 'SENTINELA_NOME_CLARA_MENDES' },
    });
    fireEvent.change(screen.getByLabelText('Tema'), {
      target: { value: 'Democratização da leitura' },
    });
    fireEvent.change(screen.getByLabelText('Texto original / transcrição'), {
      target: { value: textoFonteComSentinela },
    });
    fireEvent.change(screen.getByLabelText('Texto motivador'), {
      target: { value: motivadorFonteComSentinela },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Conferi o texto' }));

    // 1. Abrir prévia não chama fetch, auth de IA nem registro de aluno
    fireEvent.click(screen.getByRole('button', { name: 'Corrigir com IA' }));
    const regiaoPrevia = await screen.findByRole('region', {
      name: /Revisão do conteúdo enviado à IA/i,
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(obterHeadersAutenticadosIA).not.toHaveBeenCalled();
    expect(resolverAcessoAluno).not.toHaveBeenCalled();

    const checkboxConfirmacao = within(regiaoPrevia).getByRole('checkbox', {
      name: /Conferi a cópia textual/i,
    });
    const botaoEnviar = within(regiaoPrevia).getByRole('button', {
      name: /Enviar cópia revisada para IA/i,
    });
    expect(checkboxConfirmacao).not.toBeChecked();
    expect(botaoEnviar).toBeDisabled();

    // 2. Cancelar fecha prévia, zero chamadas de rede e mantém fonte original intacta
    fireEvent.change(within(regiaoPrevia).getByLabelText(/Cópia da redação enviada à IA/i), {
      target: { value: 'Edição descartada ao cancelar.' },
    });
    fireEvent.click(within(regiaoPrevia).getByRole('button', { name: /Cancelar revisão/i }));
    expect(
      screen.queryByRole('region', { name: /Revisão do conteúdo enviado à IA/i })
    ).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Texto original / transcrição')).toHaveValue(
      textoFonteComSentinela
    );

    // 3. Reabre, remove sentinelas na cópia, valida invalidação por edição e por mudança de opção
    fireEvent.click(screen.getByRole('button', { name: 'Corrigir com IA' }));
    const novaPrevia = await screen.findByRole('region', {
      name: /Revisão do conteúdo enviado à IA/i,
    });
    const check2 = within(novaPrevia).getByRole('checkbox', {
      name: /Conferi a cópia textual/i,
    });
    fireEvent.click(check2);
    expect(check2).toBeChecked();

    // Editar cópia invalida confirmação
    fireEvent.change(within(novaPrevia).getByLabelText(/Cópia da redação enviada à IA/i), {
      target: { value: 'O hábito da leitura amplia o repertório crítico.' },
    });
    expect(check2).not.toBeChecked();

    fireEvent.change(within(novaPrevia).getByLabelText(/Cópia do texto motivador enviado à IA/i), {
      target: { value: 'Dados públicos sobre bibliotecas escolares.' },
    });
    fireEvent.click(check2);
    expect(check2).toBeChecked();

    // Mudar opção de profundidade no formulário invalida confirmação mantendo a cópia editada
    fireEvent.change(screen.getByLabelText('Profundidade do feedback'), {
      target: { value: 'deep' },
    });
    expect(check2).not.toBeChecked();
    expect(within(novaPrevia).getByLabelText(/Cópia da redação enviada à IA/i)).toHaveValue(
      'O hábito da leitura amplia o repertório crítico.'
    );

    // 4. Confirma novamente e envia
    fireEvent.click(check2);
    fireEvent.click(
      within(novaPrevia).getByRole('button', { name: /Enviar cópia revisada para IA/i })
    );

    await screen.findByText('Feedback analítico sobre leitura.');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const corpoEnviado = JSON.parse(fetchMock.mock.calls[0][1].body);
    const serializadoEnviado = JSON.stringify(corpoEnviado);
    expect(serializadoEnviado).not.toContain('SENTINELA_NOME_CLARA_MENDES');
    expect(serializadoEnviado).not.toContain('SENTINELA_MATRICULA_998877');
    expect(corpoEnviado.text).toBe('O hábito da leitura amplia o repertório crítico.');
    expect(corpoEnviado.motivatorText).toBe('Dados públicos sobre bibliotecas escolares.');
    expect(corpoEnviado.depth).toBe('deep');
    expect(corpoEnviado.revisaoConteudo).toMatchObject({
      escopo: 'redacao',
      confirmado: true,
    });

    // Fonte original preservada no histórico local salvo; nenhuma cópia revisada persistida no Firestore/localStorage
    expect(sessaoMock.salvarRedacao).toHaveBeenCalledTimes(1);
    const registroSalvo = sessaoMock.salvarRedacao.mock.calls[0][2];
    expect(registroSalvo.originalText).toBe(textoFonteComSentinela);
    expect(registroSalvo.motivatorText).toBe(motivadorFonteComSentinela);
    expect(registroSalvo.studentName).toBe('SENTINELA_NOME_CLARA_MENDES');
    expect(registroSalvo.revisaoConteudo).toBeUndefined();
    expect(registroSalvo.copiaExterna).toBeUndefined();
  });

  it('Redação: bloqueia duplo clique, preserva fonte e cópia em falha sem retry automático e descarta prévia/resposta ao trocar conta ou contexto', async () => {
    let resolverPendente;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Falha temporária simulada no provedor.' }),
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolverPendente = resolve;
          })
      );
    vi.stubGlobal('fetch', fetchMock);

    const view = render(<RedacaoPage />);
    await screen.findByLabelText('Nome do aluno');

    fireEvent.change(screen.getByLabelText('Nome do aluno'), {
      target: { value: 'Estudante A' },
    });
    fireEvent.change(screen.getByLabelText('Texto original / transcrição'), {
      target: { value: 'Texto original da Conta A com dado local.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Conferi o texto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Corrigir com IA' }));

    const previa = await screen.findByRole('region', {
      name: /Revisão do conteúdo enviado à IA/i,
    });
    fireEvent.change(within(previa).getByLabelText(/Cópia da redação enviada à IA/i), {
      target: { value: 'Cópia revisada preservada após erro.' },
    });
    fireEvent.click(
      within(previa).getByRole('checkbox', { name: /Conferi a cópia textual/i })
    );

    const botaoEnviar = within(previa).getByRole('button', {
      name: /Enviar cópia revisada para IA/i,
    });

    // Duplo clique síncrono -> uma única chamada, sem retry automático na falha 500
    fireEvent.click(botaoEnviar);
    fireEvent.click(botaoEnviar);

    await screen.findByRole('alert');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Texto original / transcrição')).toHaveValue(
      'Texto original da Conta A com dado local.'
    );
    expect(within(previa).getByLabelText(/Cópia da redação enviada à IA/i)).toHaveValue(
      'Cópia revisada preservada após erro.'
    );

    // Nova tentativa explícita pelo docente fica em voo; troca de conta limpa prévia e ignora resposta antiga
    fireEvent.click(
      within(previa).getByRole('button', { name: /Enviar cópia revisada para IA/i })
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    sessaoMock.user = { uid: 'prof-conta-b', displayName: 'Docente B' };
    view.rerender(<RedacaoPage />);

    await waitFor(() =>
      expect(screen.getByLabelText('Texto original / transcrição')).toHaveValue('')
    );
    expect(
      screen.queryByRole('region', { name: /Revisão do conteúdo enviado à IA/i })
    ).not.toBeInTheDocument();

    resolverPendente({
      ok: true,
      json: async () => ({
        result: 'Resultado atrasado da Conta A que jamais deve aparecer',
        scores: {
          items: [{ subject: 'C1', A: 200, fullMark: 200 }],
          total: null,
          modo: 'parcial',
        },
      }),
    });

    await new Promise((r) => setTimeout(r, 30));
    expect(
      screen.queryByText('Resultado atrasado da Conta A que jamais deve aparecer')
    ).not.toBeInTheDocument();
    expect(sessaoMock.salvarRedacao).not.toHaveBeenCalled();
  });

  it('Adaptações: exibe apoios funcionais B1 sem perfil clínico, fecha prévia ao trocar modo, preserva fonte/cópia em erro e envia apenas cópia revisada', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Serviço indisponível no momento.' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          versaoVisual: 2,
          sucesso: true,
          titulo: 'Atividade Adaptada: Relevo',
          disciplina: 'Geografia',
          anoEscolar: '6º Ano',
          aluno: { nome: 'SENTINELA_GABRIEL_PEI', necessidades: ['tea'] },
          diretrizesHarmonizadas: ['Enunciados curtos e literais'],
          atividadeAdaptada: {
            instrucoesAluno: 'Leia cada etapa.',
            questoes: [
              {
                numero: 1,
                enunciado: 'O que caracteriza uma planície?',
                tipo: 'multipla_escolha',
                alternativas: ['A) Superfície pouco acidentada', 'B) Montanha íngreme', 'C) Fossa marinha'],
                gabarito: 'A',
              },
            ],
          },
          guiaMediacao: {
            objetivoPedagogicoInalterado: 'Identificar formas de relevo.',
            tempoEstimado: '25 minutos',
            passoAPassoProfessor: ['Apresente exemplos locais antes da questão.'],
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(<AdaptacoesPage />);

    const editorFonte = container.querySelector('#input-conteudo-base');
    const inputNome = container.querySelector('#input-nome-aluno');
    const fonteComIdentificacao =
      'Cabeçalho: Escola Estadual X - Aluno SENTINELA_GABRIEL_PEI.\n1) Explique as formas de relevo.';

    fireEvent.change(inputNome, { target: { value: 'SENTINELA_GABRIEL_PEI' } });
    fireEvent.change(
      screen.getByPlaceholderText(/sensibilidade a ruídos/i),
      { target: { value: 'SENTINELA_OBSERVACAO_LAUDO_NEURO' } }
    );
    fireEvent.change(editorFonte, { target: { value: fonteComIdentificacao } });

    // Seleciona necessidade TEA no formulário local
    fireEvent.click(screen.getByText(/Transtorno do Espectro Autista/i));

    // 1. Acionar geração abre prévia sem chamar fetch
    fireEvent.click(container.querySelector('#btn-submeter-geracao'));
    const previa = await screen.findByRole('region', {
      name: /Revisão do conteúdo enviado à IA/i,
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Apoios funcionais B1 visíveis; perfil clínico/PEI ausente da prévia externa
    expect(within(previa).getByText(/Linguagem literal, previsibilidade/i)).toBeInTheDocument();
    expect(previa.textContent).not.toContain('SENTINELA_OBSERVACAO_LAUDO_NEURO');
    expect(previa.textContent).not.toMatch(/\bTEA\b/);

    // 2. Mudar modo (Adaptar -> Criar do Zero) invalida e fecha a prévia
    fireEvent.click(container.querySelector('#tab-modo-criar'));
    expect(
      screen.queryByRole('region', { name: /Revisão do conteúdo enviado à IA/i })
    ).not.toBeInTheDocument();

    // Volta ao modo Adaptar e abre novamente a prévia
    fireEvent.click(container.querySelector('#tab-modo-adaptar'));
    fireEvent.click(container.querySelector('#btn-submeter-geracao'));
    const previa2 = await screen.findByRole('region', {
      name: /Revisão do conteúdo enviado à IA/i,
    });

    const campoCopiaConteudo = within(previa2).getByLabelText(
      /Cópia do conteúdo-base enviado à IA/i
    );
    fireEvent.change(campoCopiaConteudo, {
      target: { value: '1) Explique as formas de relevo.' },
    });

    const checkConfirm = within(previa2).getByRole('checkbox', {
      name: /Conferi a cópia textual/i,
    });
    fireEvent.click(checkConfirm);
    expect(checkConfirm).toBeChecked();

    // Alterar opção de formato invalida confirmação mantendo a cópia editada
    fireEvent.click(screen.getByText('Associação / Colunas'));
    expect(checkConfirm).not.toBeChecked();
    expect(campoCopiaConteudo).toHaveValue('1) Explique as formas de relevo.');

    // 3. Reconfirma e dispara: 1ª chamada falha (500), mantendo fonte e cópia editada
    fireEvent.click(checkConfirm);
    fireEvent.click(
      within(previa2).getByRole('button', { name: /Enviar cópia revisada para IA/i })
    );

    await screen.findByText(/Serviço indisponível no momento/i);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(editorFonte).toHaveValue(fonteComIdentificacao);
    expect(campoCopiaConteudo).toHaveValue('1) Explique as formas de relevo.');

    // 4. Nova tentativa explícita conclui geração com a cópia revisada
    fireEvent.click(
      within(previa2).getByRole('button', { name: /Enviar cópia revisada para IA/i })
    );

    await screen.findByText('Atividade Adaptada: Relevo');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const payloadAdaptacao = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(payloadAdaptacao.conteudoBase).toBe('1) Explique as formas de relevo.');
    expect(payloadAdaptacao.conteudoBase).not.toContain('SENTINELA_GABRIEL_PEI');
    expect(JSON.stringify(payloadAdaptacao)).not.toContain('SENTINELA_OBSERVACAO_LAUDO_NEURO');
    expect(payloadAdaptacao.revisaoConteudo).toMatchObject({
      escopo: 'adaptacoes',
      confirmado: true,
    });

    // Volta ao formulário e confirma que o editor original permaneceu intacto
    fireEvent.click(screen.getByRole('button', { name: /Fazer Nova Adaptação/i }));
    expect(container.querySelector('#input-conteudo-base')).toHaveValue(fonteComIdentificacao);
  });
});
