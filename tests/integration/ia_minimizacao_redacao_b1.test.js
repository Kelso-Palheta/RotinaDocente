/**
 * Testes de Integração — IA-03 B1: Minimização de Metadados na Correção de Redação
 *
 * Verifica na fronteira efetiva de `callAI` (e do transporte HTTP externo simulado)
 * que nome do aluno, turma identificável, login, IDs e chaves extras não compõem
 * systemPrompt, messages, opções do provedor ou logs, preservando tema, motivador,
 * texto, profundidade, competências, notas, imutabilidade, autenticação e isolamento.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const estadoAuth = vi.hoisted(() => ({
  uidPorToken: new Map([
    ['token-prof-a', { uid: 'prof-conta-a', email: 'profa@escola.test' }],
    ['token-prof-b', { uid: 'prof-conta-b', email: 'profb@escola.test' }],
  ]),
}));

vi.mock('@/lib/firebase-admin', () => ({
  getAdminApp: () => ({}),
}));
vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.uidPorToken.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.uidPorToken.get(token);
    },
  }),
}));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.uidPorToken.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.uidPorToken.get(token);
    },
  }),
}));

import * as provedorCentral from '@/lib/ai-provider-central';
import { MASTER_ENEM_PROMPT } from '@/lib/redacao/constants';
import { generateCorrection } from '@/lib/redacao/ai-provider';
import { POST as postCorrigir } from '@/app/api/corrigir/route';
import { comRevisaoRedacao } from '../fixtures/revisaoRotasEstritasB33';

const SENTINELAS_PROIBIDAS = [
  'SENTINELA_NOME_CAROLINA_MENDES_901',
  'SENTINELA_TURMA_3EM_INTEGRAL_B_902',
  'sentinela_login_carolina1503',
  'sentinela_hash_login_key_998877',
  'sentinela_aluno_id_uuid_4455',
  'sentinela_turma_id_uuid_6677',
];

const RESPOSTA_COMPLETA =
  '```json\n{"c1":160,"c2":160,"c3":120,"c4":160,"c5":200,"total":800,"anulada":false,"motivoAnulacao":null}\n```\n### Avaliação Pedagógica\nArgumentação consistente.';

const RESPOSTA_PARCIAL =
  '```json\n{"c1":160,"c3":120,"total":null,"anulada":false,"motivoAnulacao":null}\n```\n### Avaliação Parcial\nFoco em C1 e C3.';

function criarRequestCorrigir(body, { token = 'token-prof-a', apiKey = 'sk-conta-a-ficticia', origin = 'http://localhost:3000' } = {}) {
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
  return new Request('http://localhost:3000/api/corrigir', {
    method: 'POST',
    headers,
    body: JSON.stringify(comRevisaoRedacao(body)),
  });
}

describe('IA-03 B1 — Minimização de Metadados na Redação', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('remove placeholders de identidade do MASTER_ENEM_PROMPT mantendo contratos de segurança e JSON inicial', () => {
    expect(MASTER_ENEM_PROMPT).not.toContain('{studentName}');
    expect(MASTER_ENEM_PROMPT).not.toContain('{studentClass}');
    expect(MASTER_ENEM_PROMPT).not.toMatch(/\*\*Aluno:\*\*/i);
    expect(MASTER_ENEM_PROMPT).not.toMatch(/\*\*Turma:\*\*/i);
    expect(MASTER_ENEM_PROMPT).toContain('{theme}');
    expect(MASTER_ENEM_PROMPT).toContain('{motivatorText}');
    expect(MASTER_ENEM_PROMPT).toContain('{competencies}');
    expect(MASTER_ENEM_PROMPT).toContain('{depth}');
    expect(MASTER_ENEM_PROMPT.indexOf('SAÍDA JSON')).toBeLessThan(MASTER_ENEM_PROMPT.indexOf('ETAPA 1'));
  });

  it('na fronteira efetiva de callAI e do fetch externo, exclui nome/turma/IDs/login e preserva parâmetros pedagógicos e associação local', async () => {
    const spyLog = vi.spyOn(console, 'log').mockImplementation(() => {});
    const spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');

    const gatewayFetch = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: RESPOSTA_COMPLETA }, finish_reason: 'stop' }],
      })
    );
    globalThis.fetch = gatewayFetch;

    const payloadEntrada = Object.freeze({
      text: 'A democratização do cinema brasileiro demanda políticas públicas contínuas.',
      essayTheme: 'Democratização do acesso ao cinema no Brasil',
      motivatorText: 'Texto I: Dados da ANCINE sobre salas de exibição.',
      depth: 'deep',
      competencies: 'todas',
      studentName: SENTINELAS_PROIBIDAS[0],
      studentClass: SENTINELAS_PROIBIDAS[1],
      loginAluno: SENTINELAS_PROIBIDAS[2],
      loginKey: SENTINELAS_PROIBIDAS[3],
      alunoId: SENTINELAS_PROIBIDAS[4],
      turmaId: SENTINELAS_PROIBIDAS[5],
    });

    const res = await postCorrigir(criarRequestCorrigir(payloadEntrada));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');

    const corpoResposta = await res.json();
    expect(corpoResposta.scores.total).toBe(800);
    // Associação local de login recebida na rota permanece local na resposta sem ter ido à IA
    expect(corpoResposta.login).toBe(SENTINELAS_PROIBIDAS[2]);

    expect(spyCallAI).toHaveBeenCalledTimes(1);
    const argsCallAI = JSON.stringify(spyCallAI.mock.calls[0]);
    const argsFetchExterno = JSON.stringify(gatewayFetch.mock.calls[0]);
    const todosLogs = JSON.stringify([...spyLog.mock.calls, ...spyWarn.mock.calls, ...spyErr.mock.calls]);

    for (const sentinela of SENTINELAS_PROIBIDAS) {
      expect(argsCallAI).not.toContain(sentinela);
      expect(argsFetchExterno).not.toContain(sentinela);
      expect(todosLogs).not.toContain(sentinela);
    }

    // Parâmetros pedagógicos permitidos estão presentes no pedido enviado
    expect(argsCallAI).toContain('Democratização do acesso ao cinema no Brasil');
    expect(argsCallAI).toContain('Dados da ANCINE sobre salas de exibição.');
    expect(argsCallAI).toContain('A democratização do cinema brasileiro demanda políticas públicas contínuas.');
    expect(spyCallAI.mock.calls[0][0].maxTokens).toBe(9000);
  });

  it('generateCorrection direto preserva imutabilidade do objeto original e avaliação parcial sem repassar metadados pessoais', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: RESPOSTA_PARCIAL }, finish_reason: 'stop' }],
      })
    );

    const original = {
      text: 'Texto dissertativo sobre mobilidade urbana.',
      studentName: SENTINELAS_PROIBIDAS[0],
      studentClass: SENTINELAS_PROIBIDAS[1],
      alunoId: SENTINELAS_PROIBIDAS[4],
      turmaId: SENTINELAS_PROIBIDAS[5],
      essayTheme: 'Mobilidade urbana sustentável',
      depth: 'analyzed',
      competencies: 'c1, c3',
      motivatorText: 'Motivador sobre transporte coletivo.',
      userConfig: { provider: 'openai', apiKey: 'sk-ficticia', model: 'gpt-4o-mini' },
    };
    const copiaAntes = structuredClone(original);

    const req = await postCorrigir(
      criarRequestCorrigir({
        text: original.text,
        studentName: original.studentName,
        studentClass: original.studentClass,
        essayTheme: original.essayTheme,
        depth: original.depth,
        competencies: original.competencies,
        motivatorText: original.motivatorText,
      })
    );
    expect(req.status).toBe(200);
    const jsonRota = await req.json();
    expect(jsonRota.scores.total).toBeNull();
    expect(jsonRota.scores.modo).toBe('parcial');

    await generateCorrection(original);
    expect(original).toEqual(copiaAntes);

    const serializado = JSON.stringify(spyCallAI.mock.calls);
    for (const sentinela of SENTINELAS_PROIBIDAS) {
      expect(serializado).not.toContain(sentinela);
    }
  });

  it('preserva bloqueio sem sessão, isolamento de chave por conta e erro sanitizado sem vazar segredos ou sentinelas', async () => {
    const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;

    // 1. Sem sessão -> 401 zero fetch
    const semSessao = await postCorrigir(
      criarRequestCorrigir({ text: 'Texto', studentName: SENTINELAS_PROIBIDAS[0] }, { token: null })
    );
    expect(semSessao.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();

    // 2. Isolamento de chaves entre contas A e B + falha externa sanitizada
    const segredoA = 'sk-segredo-exclusivo-conta-A-111';
    const segredoB = 'sk-segredo-exclusivo-conta-B-222';
    globalThis.fetch = vi.fn(async (_url, init) => {
      if (init.headers.Authorization === `Bearer ${segredoA}`) {
        return Response.json(
          { error: { message: `Invalid key ${segredoA} for ${SENTINELAS_PROIBIDAS[0]}` } },
          { status: 401 }
        );
      }
      return Response.json({
        choices: [{ message: { content: RESPOSTA_COMPLETA }, finish_reason: 'stop' }],
      });
    });

    const falhaA = await postCorrigir(
      criarRequestCorrigir(
        { text: 'Texto da conta A', studentName: SENTINELAS_PROIBIDAS[0] },
        { token: 'token-prof-a', apiKey: segredoA }
      )
    );
    expect(falhaA.status).toBe(500);
    const txtErroA = await falhaA.text();
    expect(txtErroA).not.toContain(segredoA);
    expect(txtErroA).not.toContain(SENTINELAS_PROIBIDAS[0]);
    expect(JSON.stringify(spyErr.mock.calls)).not.toContain(segredoA);

    const okB = await postCorrigir(
      criarRequestCorrigir(
        { text: 'Texto da conta B', studentName: SENTINELAS_PROIBIDAS[0] },
        { token: 'token-prof-b', apiKey: segredoB }
      )
    );
    expect(okB.status).toBe(200);
    expect(globalThis.fetch.mock.calls[1][1].headers.Authorization).toBe(`Bearer ${segredoB}`);
  });

  it('documenta limite explícito de B1: texto livre da redação não é anonimizado automaticamente por esta projeção (escopo de B2)', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: RESPOSTA_COMPLETA }, finish_reason: 'stop' }],
      })
    );

    const mencaoNoCorpoLivre = 'Menção textual escrita dentro do próprio parágrafo livre.';
    await generateCorrection({
      text: `Introdução dissertativa. ${mencaoNoCorpoLivre}`,
      studentName: SENTINELAS_PROIBIDAS[0],
      studentClass: SENTINELAS_PROIBIDAS[1],
      essayTheme: 'Tema livre',
      userConfig: { provider: 'openai', apiKey: 'sk-ficticia', model: 'gpt-4o-mini' },
    });

    const enviado = JSON.stringify(spyCallAI.mock.calls[0]);
    // Metadados estruturados foram removidos (B1):
    expect(enviado).not.toContain(SENTINELAS_PROIBIDAS[0]);
    expect(enviado).not.toContain(SENTINELAS_PROIBIDAS[1]);
    // O corpo textual da redação permanece íntegro para avaliação (tratamento de texto livre pertence ao lote B2):
    expect(enviado).toContain(mencaoNoCorpoLivre);
  });
});
