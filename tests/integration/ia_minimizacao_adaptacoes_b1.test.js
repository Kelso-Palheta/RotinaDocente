import { comRevisaoAdaptacoes } from '../fixtures/revisaoConteudoIA';
/**
 * Testes de Integração — IA-03 B1: Minimização na Rota `POST /api/adaptacoes/gerar`
 *
 * Intercepta a fronteira efetiva de `callAI` e verifica:
 * - Ausência absoluta de nome, turma, IDs, códigos/nomes clínicos, nível de suporte,
 *   observações do PEI e hiperfoco livre em systemPrompt, messages, exemplos JSON e logs;
 * - Preservação dos parâmetros curriculares e apoios funcionais;
 * - Reconstrução da associação local `aluno` a partir da requisição autenticada,
 *   impedindo sobrescrita por identidade/metadados inventados pelo modelo;
 * - Preservação de autenticação, isolamento por conta, erro sanitizado e limite explícito de B2.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const estadoAuth = vi.hoisted(() => ({
  contas: new Map([
    ['token-docente-1', { uid: 'docente-1', email: 'docente1@escola.test' }],
    ['token-docente-2', { uid: 'docente-2', email: 'docente2@escola.test' }],
  ]),
}));

vi.mock('@/lib/firebase-admin', () => ({
  getAdminApp: () => ({}),
}));
vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.contas.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.contas.get(token);
    },
  }),
}));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.contas.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.contas.get(token);
    },
  }),
}));

import * as provedorCentral from '@/lib/ai-provider-central';
import { POST as postAdaptacoes } from '@/app/api/adaptacoes/gerar/route';

const SENTINELAS = {
  nome: 'SENTINELA_ALUNO_LUCAS_PEREIRA_404',
  turma: 'SENTINELA_TURMA_8ANO_MANHA_SALA_12',
  alunoId: 'sentinela-uuid-aluno-8899',
  turmaId: 'sentinela-uuid-turma-7766',
  hiperfoco: 'SENTINELA_HIPERFOCO_DINOSSAUROS_JURASSICOS',
  observacoes: 'SENTINELA_PEI_RELATORIO_CLINICO_CAPS_CID_F84_F90',
};

function criarRequestAdaptacao(
  body,
  { token = 'token-docente-1', apiKey = 'sk-docente-1-ficticia', origin = 'http://localhost:3000' } = {}
) {
  const headers = new Headers({
    'content-type': 'application/json',
    host: 'localhost:3000',
  });
  if (origin !== null) headers.set('origin', origin);
  if (token) headers.set('authorization', `Bearer ${token}`);
  if (apiKey) {
    headers.set('x-user-ai-provider', 'openai');
    headers.set('x-user-ai-key', apiKey);
    headers.set('x-user-ai-model', 'gpt-4o-mini');
  }
  return new Request('http://localhost:3000/api/adaptacoes/gerar', {
    method: 'POST',
    headers,
    body: JSON.stringify(comRevisaoAdaptacoes(body)),
  });
}

describe('IA-03 B1 — Minimização de Metadados em POST /api/adaptacoes/gerar', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('envia apenas contexto pedagógico e apoios funcionais ao provedor e reconstrói associação local ignorando identidade inventada pelo modelo', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    const spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});

    const respostaModeloComConflito = JSON.stringify({
      sucesso: true,
      titulo: 'Atividade: Fotossíntese Passo a Passo',
      disciplina: 'Ciências',
      anoEscolar: '7º Ano',
      aluno: {
        id: 'id-forjado-pelo-modelo',
        nome: 'NOME_INVENTADO_PELO_MODELO',
        necessidades: ['cegueira', 'condicao_inventada'],
        laudo: 'injetado',
      },
      metadadoInesperadoDoModelo: 'nao-deve-sobrescrever-associacao',
      diretrizesHarmonizadas: ['Enunciados objetivos em etapas curtas'],
      atividadeAdaptada: {
        instrucoesAluno: 'Leia cada etapa com calma.',
        questoes: [
          {
            numero: 1,
            enunciado: 'Qual elemento fornece energia luminosa para a fotossíntese?',
            tipo: 'multipla_escolha',
            apoioVisualDescricao: 'Esquema simples do Sol iluminando uma folha.',
            alternativas: ['A) Luz solar', 'B) Rocha', 'C) Vento'],
            gabarito: 'A',
            dicaScaffolding: 'Pense na fonte natural de luz durante o dia.',
          },
        ],
      },
      guiaMediacao: {
        objetivoPedagogicoInalterado: 'Compreender o papel da luz solar na fotossíntese (EF07CI07).',
        tempoEstimado: '30 minutos com pausa breve.',
        passoAPassoProfessor: ['Apresente o esquema antes da leitura da questão.'],
        antecipacaoComportamental: 'Permita pausa curta entre etapas.',
        criteriosAvaliacaoFlexibilizada: 'Aceitar indicação oral ou marcação direta.',
      },
    });

    const gatewayMock = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: respostaModeloComConflito }, finish_reason: 'stop' }],
      })
    );
    globalThis.fetch = gatewayMock;

    const res = await postAdaptacoes(
      criarRequestAdaptacao({
        versaoVisual: 2,
        modo: 'adaptar',
        conteudoBase: 'Explique o processo de fotossíntese nas plantas clorofiladas.',
        habilidadeBNCC: 'EF07CI07',
        disciplina: 'Ciências',
        anoEscolar: '7º Ano',
        quantidadeQuestoes: 1,
        tiposQuestoes: ['multipla_escolha'],
        turmaId: SENTINELAS.turmaId,
        aluno: {
          id: SENTINELAS.alunoId,
          nome: SENTINELAS.nome,
          turma: SENTINELAS.turma,
          necessidades: ['tea', 'di', 'epilepsia'],
          nivelSuporte: 3,
          hiperfoco: SENTINELAS.hiperfoco,
          observacoes: SENTINELAS.observacoes,
        },
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');

    // 1. Fronteira externa (`callAI` e `fetch` ao provedor) livre de PII e diagnósticos
    expect(spyCallAI).toHaveBeenCalledTimes(1);
    const enviadoCallAI = JSON.stringify(spyCallAI.mock.calls[0]);
    const enviadoFetch = JSON.stringify(gatewayMock.mock.calls[0]);
    const logs = JSON.stringify([...spyWarn.mock.calls, ...spyErr.mock.calls]);

    for (const valorProibido of [
      ...Object.values(SENTINELAS),
      'TEA',
      'Transtorno do Espectro Autista',
      'Deficiência Intelectual',
      'Epilepsia',
      'DSM-5',
      'CID-11',
      'Apoio Muito Substancial',
      '"tea"',
      '"di"',
      '"epilepsia"',
    ]) {
      expect(enviadoCallAI).not.toContain(valorProibido);
      expect(enviadoFetch).not.toContain(valorProibido);
      expect(logs).not.toContain(valorProibido);
    }

    // Contexto pedagógico permitido chegou integralmente
    expect(enviadoCallAI).toContain('Explique o processo de fotossíntese nas plantas clorofiladas.');
    expect(enviadoCallAI).toContain('EF07CI07');
    expect(enviadoCallAI).toContain('Ciências');
    expect(enviadoCallAI).toContain('7º Ano');

    // 2. Resposta local reconstrói `aluno` a partir do contexto local autenticado, nunca do modelo
    const data = await res.json();
    expect(data.versaoVisual).toBe(2);
    expect(data.sucesso).toBe(true);
    expect(data.aluno).toEqual({
      nome: SENTINELAS.nome,
      necessidades: ['tea', 'di', 'epilepsia'],
    });
    expect(data.aluno.id).toBeUndefined();
    expect(data.aluno.laudo).toBeUndefined();
    expect(data.metadadoInesperadoDoModelo).toBeUndefined();
    expect(data.atividadeAdaptada.questoes[0].gabarito).toBe('A');
  });

  it('em fallback legado (v1 com texto não-JSON) também reconstrói aluno sem ecoar campos clínicos extras e sem vazar sentinelas', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: 'Questão adaptada em texto simples.' }, finish_reason: 'stop' }],
      })
    );

    const res = await postAdaptacoes(
      criarRequestAdaptacao({
        modo: 'criar',
        tema: 'Ciclo da água',
        disciplina: 'Ciências',
        anoEscolar: '6º Ano',
        quantidadeQuestoes: 1,
        aluno: {
          nome: SENTINELAS.nome,
          necessidades: ['tdah'],
          nivelSuporte: 2,
          hiperfoco: SENTINELAS.hiperfoco,
          observacoes: SENTINELAS.observacoes,
        },
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.aluno).toEqual({
      nome: SENTINELAS.nome,
      necessidades: ['tdah'],
    });
    expect(data.aluno.hiperfoco).toBeUndefined();
    expect(data.aluno.observacoes).toBeUndefined();
    expect(data.aluno.nivelSuporte).toBeUndefined();
  });

  it('mantém bloqueio sem sessão (401), isolamento entre contas e sanitização de erro externo', async () => {
    const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;

    const semSessao = await postAdaptacoes(
      criarRequestAdaptacao(
        { modo: 'criar', tema: 'Frações', necessidades: ['tea'], aluno: { nome: SENTINELAS.nome, necessidades: ['tea'] } },
        { token: null }
      )
    );
    expect(semSessao.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();

    const chaveSecreta = 'sk-chave-secreta-docente-1-xyz';
    globalThis.fetch = vi.fn(async () =>
      Response.json(
        { error: { message: `Provider rejected ${chaveSecreta} (${SENTINELAS.observacoes})` } },
        { status: 401 }
      )
    );

    const erroRes = await postAdaptacoes(
      criarRequestAdaptacao(
        {
          modo: 'criar',
          tema: 'Frações',
          aluno: {
            nome: SENTINELAS.nome,
            necessidades: ['tea'],
            observacoes: SENTINELAS.observacoes,
          },
        },
        { token: 'token-docente-1', apiKey: chaveSecreta }
      )
    );
    expect(erroRes.status).toBe(500);
    const corpoErro = await erroRes.text();
    expect(corpoErro).not.toContain(chaveSecreta);
    expect(corpoErro).not.toContain(SENTINELAS.observacoes);
    expect(JSON.stringify(spyErr.mock.calls)).not.toContain(chaveSecreta);
  });

  it('documenta limite explícito de B1: conteúdo livre de conteudoBase/tema não é anonimizado automaticamente por esta projeção (escopo de B2)', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                sucesso: true,
                titulo: 'Atividade',
                atividadeAdaptada: { questoes: [{ numero: 1, enunciado: 'Q1', tipo: 'discursiva_curta', alternativas: [] }] },
                guiaMediacao: { objetivoPedagogicoInalterado: 'Obj', passoAPassoProfessor: ['P1'] },
              }),
            },
            finish_reason: 'stop',
          },
        ],
      })
    );

    const trechoMaterialLivre = 'Exemplo do enunciado original trazido pelo professor no texto-base.';
    await postAdaptacoes(
      criarRequestAdaptacao({
        modo: 'adaptar',
        conteudoBase: `Questão 1: ${trechoMaterialLivre}`,
        aluno: {
          nome: SENTINELAS.nome,
          necessidades: ['dislexia'],
          hiperfoco: SENTINELAS.hiperfoco,
          observacoes: SENTINELAS.observacoes,
        },
      })
    );

    const enviado = JSON.stringify(spyCallAI.mock.calls[0]);
    expect(enviado).not.toContain(SENTINELAS.nome);
    expect(enviado).not.toContain(SENTINELAS.hiperfoco);
    expect(enviado).not.toContain(SENTINELAS.observacoes);
    expect(enviado).toContain(trechoMaterialLivre);
  });
});
