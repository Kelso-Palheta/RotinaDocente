/**
 * Testes de Interface e Integração de Página — IA-03 B2.1:
 * Prévia Editável da Cópia Externa em `/redacao` e `/adaptacoes`
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';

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


describe('Revisão independente B2.1 — operação invalidada', () => {
  beforeEach(() => {
    sessaoMock.user = { uid: 'prof-conta-a', displayName: 'Docente A' };
    vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear();
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  async function iniciarEnvio() {
    let concluir;
    const fetchMock = vi.fn(() => new Promise(resolve => { concluir=resolve; }));
    vi.stubGlobal('fetch',fetchMock);
    const view=render(<AdaptacoesPage />);
    await act(async () => { await new Promise(r=>setTimeout(r,30)); });
    fireEvent.change(view.container.querySelector('#input-conteudo-base'), {target:{value:'Questão sobre rios.'}});
    fireEvent.click(screen.getByText(/Transtorno do Espectro Autista/i));
    fireEvent.click(view.container.querySelector('#btn-submeter-geracao'));
    const previa=await screen.findByRole('region',{name:/Revisão do conteúdo enviado à IA/i});
    fireEvent.click(within(previa).getByRole('checkbox',{name:/Conferi a cópia textual/i}));
    fireEvent.click(within(previa).getByRole('button',{name:/Enviar cópia revisada para IA/i}));
    await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(1));
    return {view, concluir:()=>concluir({ok:false,status:500,json:async()=>({error:'Falha simulada'})})};
  }
  it('libera geração após trocar modo com pedido em voo',async()=>{
    const {view,concluir}=await iniciarEnvio();
    fireEvent.click(view.container.querySelector('#tab-modo-criar'));
    concluir();
    await waitFor(()=>expect(view.container.querySelector('#btn-submeter-geracao')).not.toBeDisabled());
  });
  it('libera geração na nova conta após descartar resposta da conta anterior',async()=>{
    const {view,concluir}=await iniciarEnvio();
    sessaoMock.user={uid:'prof-conta-b',displayName:'Docente B'};
    view.rerender(<AdaptacoesPage />);
    await new Promise(resolve=>setTimeout(resolve,30));
    concluir();
    await waitFor(()=>expect(view.container.querySelector('#btn-submeter-geracao')).not.toBeDisabled());
  });
});
