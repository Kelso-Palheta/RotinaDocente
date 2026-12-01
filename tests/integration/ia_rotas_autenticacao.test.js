import { comRevisaoAdaptacoes } from '../fixtures/revisaoConteudoIA';
import { comRevisaoCalendario } from '../fixtures/revisaoCalendarioIA';
import { comRevisaoAgentes } from '../fixtures/revisaoAgentesIA';
import { comRevisaoRedacao, comRevisaoArquivoOCR } from '../fixtures/revisaoRotasEstritasB33';
/**
 * Testes de Integração — Pacote A: Autenticação, Origem, Django Schema/64KB,
 * Sanitização/no-store e Sucesso Realista nas 7 Rotas Legadas de IA.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockVerifyIdToken = vi.fn();
vi.mock('@/lib/firebase-admin', () => ({
  getAdminApp: () => ({}),
}));
vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    verifyIdToken: mockVerifyIdToken,
  }),
}));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({
    verifyIdToken: mockVerifyIdToken,
  }),
}));

import { validarOrigemDocenteIA, criarAutenticadorDocenteIA } from '@/infraestrutura/ai/acessoDocenteIA';
import { POST as postCorrigir } from '@/app/api/corrigir/route';
import { POST as postExtrair } from '@/app/api/extrair/route';
import { POST as postAgentes } from '@/app/api/agentes/route';
import { POST as postAdaptacoes } from '@/app/api/adaptacoes/gerar/route';
import { POST as postMaritaca } from '@/app/api/maritaca/route';
import { POST as postAiTest } from '@/app/api/ai/test/route';
import { POST as postCalendario } from '@/app/api/calendario/importar/route';

const PAYLOAD_CORRIGIR = comRevisaoRedacao({
  text: 'A Constituição Federal de 1988 assegura o direito à educação e à cidadania plena no Brasil.',
  essayTheme: 'Desafios da educação digital no Brasil',
  depth: 'basic',
  competencies: 'todas',
});
const RESPOSTA_IA_CORRIGIR =
  '```json\n{"c1":160,"c2":160,"c3":160,"c4":160,"c5":160,"total":800,"anulada":false}\n```\n### Avaliação pedagógica\nBom desenvolvimento argumentativo.';

const PAYLOAD_EXTRAIR = comRevisaoArquivoOCR({
  imageBase64: 'aW1hZ2VtZGV0ZXN0ZQ==',
  mediaType: 'image/png',
});

const PAYLOAD_AGENTES = comRevisaoAgentes({
  agentId: 'ensino-medio',
  messages: [{ role: 'user', content: 'Sugira uma atividade sobre funções afins com BNCC.' }],
});

const PAYLOAD_ADAPTACOES = comRevisaoAdaptacoes({
  modo: 'adaptar',
  conteudoBase: 'Resolva os problemas de proporção e frações equivalentes.',
  disciplina: 'Matemática',
  anoEscolar: '7º Ano',
  necessidades: ['tea'],
  aluno: { necessidades: ['tea'], nivelSuporte: 1 },
});
const RESPOSTA_IA_ADAPTACOES = JSON.stringify({
  sucesso: true,
  titulo: 'Atividade Adaptada: Proporção',
  disciplina: 'Matemática',
  anoEscolar: '7º Ano',
  diretrizesHarmonizadas: ['Enunciados curtos e diretos'],
  atividadeAdaptada: {
    instrucoesAluno: 'Resolva passo a passo.',
    questoes: [
      {
        numero: 1,
        enunciado: 'Qual fração equivale a 1/2?',
        tipo: 'multipla_escolha',
        alternativas: ['A) 2/4', 'B) 1/3', 'C) 3/4'],
        gabarito: 'A',
      },
    ],
  },
  guiaMediacao: {
    objetivoPedagogicoInalterado: 'Compreender frações equivalentes.',
    tempoEstimado: '30 minutos',
    passoAPassoProfessor: ['Apresente apoio concreto antes do cálculo.'],
  },
});

const PAYLOAD_MARITACA = {
  max_tokens: 1024,
  response_format: { type: 'json_object' },
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Avalie a resposta discursiva.' },
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${'A'.repeat(120_000)}` } },
      ],
    },
  ],
};

const PAYLOAD_AI_TEST = {
  provider: 'openai',
  apiKey: 'sk-chave-candidata-teste',
  model: 'gpt-4o-mini',
};

const PAYLOAD_CALENDARIO = comRevisaoCalendario({
  text: 'Unidade 1: Revolução Francesa e Era Napoleônica (2 aulas)',
  disciplina: 'História',
  anoLetivo: 2026,
});
const RESPOSTA_IA_CALENDARIO = JSON.stringify({
  topicos: [
    {
      ordem: 1,
      titulo: 'Revolução Francesa',
      descricao: 'Unidade 1: crise do Antigo Regime e Assembleia Nacional.',
      duracaoEstimadaAulas: 2,
    },
  ],
});

const ROTAS = [
  {
    nome: 'corrigir',
    handler: postCorrigir,
    url: 'http://localhost:3000/api/corrigir',
    body: PAYLOAD_CORRIGIR,
    respostaProvedorOk: () => ({ choices: [{ message: { content: RESPOSTA_IA_CORRIGIR }, finish_reason: 'stop' }] }),
    validarSucesso: (json) => {
      expect(json.scores.total).toBe(800);
      expect(json.result).toContain('Avaliação pedagógica');
    },
  },
  {
    nome: 'extrair',
    handler: postExtrair,
    url: 'http://localhost:3000/api/extrair',
    body: PAYLOAD_EXTRAIR,
    respostaProvedorOk: () => ({ choices: [{ message: { content: 'Texto transcrito com fidelidade.' } }] }),
    validarSucesso: (json) => {
      expect(json.text).toBe('Texto transcrito com fidelidade.');
    },
  },
  {
    nome: 'agentes',
    handler: postAgentes,
    url: 'http://localhost:3000/api/agentes',
    body: PAYLOAD_AGENTES,
    respostaProvedorOk: () => ({ choices: [{ message: { content: 'Proposta alinhada à EM13MAT302.' }, finish_reason: 'stop' }] }),
    validarSucesso: (json) => {
      expect(json.choices[0].message.content).toBe('Proposta alinhada à EM13MAT302.');
    },
  },
  {
    nome: 'adaptacoes',
    handler: postAdaptacoes,
    url: 'http://localhost:3000/api/adaptacoes/gerar',
    body: PAYLOAD_ADAPTACOES,
    respostaProvedorOk: () => ({ choices: [{ message: { content: RESPOSTA_IA_ADAPTACOES }, finish_reason: 'stop' }] }),
    validarSucesso: (json) => {
      expect(json.sucesso).toBe(true);
      expect(json.atividadeAdaptada.questoes).toHaveLength(1);
      expect(json.guiaMediacao.objetivoPedagogicoInalterado).toContain('frações');
    },
  },
  {
    nome: 'maritaca',
    handler: postMaritaca,
    url: 'http://localhost:3000/api/maritaca',
    body: PAYLOAD_MARITACA,
    respostaProvedorOk: () => ({
      id: 'sim-1',
      model: 'gpt-4o-mini',
      choices: [{ message: { role: 'assistant', content: '{"nota":2,"feedback":"Correto"}' }, finish_reason: 'stop' }],
    }),
    validarSucesso: (json) => {
      expect(json.choices[0].message.content).toBe('{"nota":2,"feedback":"Correto"}');
    },
  },
  {
    nome: 'ai/test',
    handler: postAiTest,
    url: 'http://localhost:3000/api/ai/test',
    body: PAYLOAD_AI_TEST,
    respostaProvedorOk: () => ({ choices: [{ message: { content: 'OK' }, finish_reason: 'stop' }] }),
    validarSucesso: (json) => {
      expect(json.ok).toBe(true);
      expect(json.provider).toBe('openai');
      expect(json.model).toBe('gpt-4o-mini');
    },
  },
  {
    nome: 'calendario/importar',
    handler: postCalendario,
    url: 'http://localhost:3000/api/calendario/importar',
    body: PAYLOAD_CALENDARIO,
    respostaProvedorOk: () => ({ choices: [{ message: { content: RESPOSTA_IA_CALENDARIO }, finish_reason: 'stop' }] }),
    validarSucesso: (json) => {
      expect(json.topicos).toEqual([
        {
          ordem: 1,
          titulo: 'Revolução Francesa',
          descricao: 'Unidade 1: crise do Antigo Regime e Assembleia Nacional.',
          duracaoEstimadaAulas: 2,
        },
      ]);
    },
  },
];

const BYOK_OPENAI = {
  'x-user-ai-provider': 'openai',
  'x-user-ai-key': 'sk-chave-byok-ficticia-teste',
  'x-user-ai-model': 'gpt-4o-mini',
};

function criarRequest({ url, headers = {}, body = {}, method = 'POST', incluirOriginPadrao = true }) {
  const parsed = new URL(url);
  const reqHeaders = new Headers();
  reqHeaders.set('content-type', 'application/json');
  reqHeaders.set('host', parsed.host);
  if (incluirOriginPadrao) {
    reqHeaders.set('origin', parsed.origin);
  }
  for (const [k, v] of Object.entries(headers)) {
    if (v === null || v === undefined) {
      reqHeaders.delete(k);
    } else {
      reqHeaders.set(k, v);
    }
  }
  return new Request(url, {
    method,
    headers: reqHeaders,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function exigirNoStorePrivado(res) {
  const cc = res.headers.get('cache-control') || '';
  expect(cc).toContain('no-store');
  expect(cc).toContain('private');
}

describe('Pacote A: Autenticação e Fronteiras HTTP das 7 Rotas Legadas de IA', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  describe('1. Validação estrita de Origin (esquema + host + porta normalizados)', () => {
    it('rejeita protocolo divergente entre Origin HTTP e transporte HTTPS', () => {
      const r = new Request('https://app.test/api/corrigir', {
        headers: { host: 'app.test', origin: 'http://app.test' },
      });
      expect(validarOrigemDocenteIA(r)).toBe(false);
    });

    it('ignora x-forwarded-host quando Host real está ausente ou diverge', () => {
      const semHost = new Request('https://app.test/api/corrigir', {
        headers: { origin: 'https://externo.test', 'x-forwarded-host': 'externo.test' },
      });
      expect(validarOrigemDocenteIA(semHost)).toBe(false);

      const comHostReal = new Request('https://app.test/api/corrigir', {
        headers: { host: 'app.test', origin: 'https://externo.test', 'x-forwarded-host': 'externo.test' },
      });
      expect(validarOrigemDocenteIA(comHostReal)).toBe(false);
    });

    it('rejeita ausência de Origin (sem exceção silenciosa), Origin null, externa e malformada', () => {
      expect(
        validarOrigemDocenteIA(new Request('http://localhost:3000/api/corrigir', { headers: { host: 'localhost:3000' } }))
      ).toBe(false);
      expect(
        validarOrigemDocenteIA(
          new Request('http://localhost:3000/api/corrigir', { headers: { host: 'localhost:3000', origin: 'null' } })
        )
      ).toBe(false);
      expect(
        validarOrigemDocenteIA(
          new Request('https://app.test/api/corrigir', { headers: { host: 'app.test', origin: 'https://app.test/caminho' } })
        )
      ).toBe(false);
      expect(
        validarOrigemDocenteIA(
          new Request('https://app.test/api/corrigir', { headers: { host: 'app.test, evil.test', origin: 'https://app.test' } })
        )
      ).toBe(false);
      expect(
        validarOrigemDocenteIA(
          new Request('https://app.test/api/corrigir', { headers: { host: 'user@app.test', origin: 'https://app.test' } })
        )
      ).toBe(false);
    });

    it('aceita localhost, 127.0.0.1, IP de LAN, porta padrão normalizada e request sintético sem Host', () => {
      // Runtime Next com URL interna localhost e Host real 127.0.0.1 / LAN
      expect(
        validarOrigemDocenteIA(
          new Request('http://localhost:3000/api/corrigir', {
            headers: { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' },
          })
        )
      ).toBe(true);
      expect(
        validarOrigemDocenteIA(
          new Request('http://localhost:3000/api/corrigir', {
            headers: { host: '127.0.0.1:3000', origin: 'http://localhost:3000' },
          })
        )
      ).toBe(false);
      expect(
        validarOrigemDocenteIA(
          new Request('http://localhost:3000/api/corrigir', {
            headers: { host: '192.168.0.45:3000', origin: 'http://192.168.0.45:3000' },
          })
        )
      ).toBe(true);
      // Porta padrão explícita vs implícita
      expect(
        validarOrigemDocenteIA(
          new Request('https://escola.gov.br/api/corrigir', {
            headers: { host: 'escola.gov.br:443', origin: 'https://ESCOLA.GOV.BR' },
          })
        )
      ).toBe(true);
      expect(
        validarOrigemDocenteIA(
          new Request('http://localhost/api/corrigir', {
            headers: { host: 'localhost:80', origin: 'http://localhost' },
          })
        )
      ).toBe(true);
      // Request sintético sem Host usa URL da requisição
      expect(
        validarOrigemDocenteIA(
          new Request('https://app.test/api/corrigir', {
            headers: { origin: 'https://app.test' },
          })
        )
      ).toBe(true);
    });
  });

  describe('2. Negações antes do provedor externo em todas as 7 rotas (zero chamadas externas + no-store)', () => {
    ROTAS.forEach(({ nome, handler, url, body }) => {
      it(`[${nome}] recusa ausência de Origin com 403 antes de verificar token ou chamar provedor`, async () => {
        const fetchMock = vi.fn();
        globalThis.fetch = fetchMock;
        const req = criarRequest({
          url,
          body,
          incluirOriginPadrao: false,
          headers: { authorization: 'Bearer token-qualquer', ...BYOK_OPENAI },
        });
        const res = await handler(req);
        expect(res.status).toBe(403);
        exigirNoStorePrivado(res);
        expect(mockVerifyIdToken).not.toHaveBeenCalled();
        expect(fetchMock).not.toHaveBeenCalled();
      });

      it(`[${nome}] recusa Origin externa, protocolo divergente e null com 403 antes da autenticação`, async () => {
        const fetchMock = vi.fn();
        globalThis.fetch = fetchMock;
        for (const origin of ['https://site-externo.test', 'https://localhost:3000', 'null']) {
          const req = criarRequest({
            url,
            body,
            headers: { origin, authorization: 'Bearer token-valido', ...BYOK_OPENAI },
          });
          const res = await handler(req);
          expect(res.status).toBe(403);
          exigirNoStorePrivado(res);
        }
        expect(mockVerifyIdToken).not.toHaveBeenCalled();
        expect(fetchMock).not.toHaveBeenCalled();
      });

      it(`[${nome}] recusa ausência de Bearer, BYOK isolado e cookie discente com 401 e zero chamada ao provedor`, async () => {
        const fetchMock = vi.fn();
        globalThis.fetch = fetchMock;

        const semAuth = await handler(criarRequest({ url, body }));
        expect(semAuth.status).toBe(401);
        exigirNoStorePrivado(semAuth);

        const soByok = await handler(criarRequest({ url, body, headers: { ...BYOK_OPENAI } }));
        expect(soByok.status).toBe(401);
        exigirNoStorePrivado(soByok);

        const cookieAluno = await handler(
          criarRequest({
            url,
            body,
            headers: { cookie: 'portal_aluno_sessao=aluno_123; aluno_sessao=abc', ...BYOK_OPENAI },
          })
        );
        expect(cookieAluno.status).toBe(401);
        exigirNoStorePrivado(cookieAluno);

        expect(mockVerifyIdToken).not.toHaveBeenCalled();
        expect(fetchMock).not.toHaveBeenCalled();
      });

      it(`[${nome}] recusa Bearer malformado, expirado, revogado e UID inválido com 401`, async () => {
        const fetchMock = vi.fn();
        globalThis.fetch = fetchMock;

        const malformado = await handler(
          criarRequest({ url, body, headers: { authorization: 'Bearer parte1 parte2', ...BYOK_OPENAI } })
        );
        expect(malformado.status).toBe(401);
        expect(mockVerifyIdToken).not.toHaveBeenCalled();

        mockVerifyIdToken.mockRejectedValueOnce(Object.assign(new Error('Token revoked'), { code: 'auth/id-token-revoked' }));
        const revogado = await handler(
          criarRequest({ url, body, headers: { authorization: 'Bearer token-revogado', ...BYOK_OPENAI } })
        );
        expect(revogado.status).toBe(401);
        exigirNoStorePrivado(revogado);
        expect(mockVerifyIdToken).toHaveBeenCalledWith('token-revogado', true);

        mockVerifyIdToken.mockResolvedValueOnce({ uid: '' });
        const uidVazio = await handler(
          criarRequest({ url, body, headers: { authorization: 'Bearer token-sem-uid', ...BYOK_OPENAI } })
        );
        expect(uidVazio.status).toBe(401);

        const hintForjado = await handler(
          criarRequest({
            url,
            body,
            headers: { authorization: 'Bearer token-qualquer', 'x-user-ai-auth-provider': 'interno-bypass', ...BYOK_OPENAI },
          })
        );
        expect(hintForjado.status).toBe(401);
        expect(fetchMock).not.toHaveBeenCalled();
      });
    });
  });

  describe('3. Verificação Django ProfessorSerializer, limite de 64 KiB, redirects e falhas de infra', () => {
    it('rejeita perfil Django 200 vazio, sem email ou sem ID inteiro positivo canônico (sem fallback a username/pk)', async () => {
      const perfisInvalidos = [
        {},
        [],
        { id: 0, email: 'prof@escola.gov.br' },
        { id: -5, email: 'prof@escola.gov.br' },
        { id: '', email: 'prof@escola.gov.br' },
        { pk: 42, email: 'prof@escola.gov.br' },
        { username: 'prof42', email: 'prof@escola.gov.br' },
        { id: 42 },
        { id: 42, email: 'invalido-sem-dominio' },
      ];

      for (const perfil of perfisInvalidos) {
        globalThis.fetch = vi.fn(async () => Response.json(perfil, { status: 200 }));
        const autenticar = criarAutenticadorDocenteIA({ urlDjangoBase: 'https://backend.test' });
        const resultado = await autenticar(
          new Request('https://app.test/api/corrigir', {
            headers: {
              host: 'app.test',
              origin: 'https://app.test',
              authorization: 'Bearer token-django-ficticio',
              'x-user-ai-auth-provider': 'django',
            },
          })
        );
        expect(resultado.autenticado).toBe(false);
        expect(resultado.status).toBe(401);
        exigirNoStorePrivado(resultado.resposta);
      }
    });

    it('impõe limite estrito de 64 KiB em stream, nega redirects e retorna 503 em falha de infra sem vazar token', async () => {
      const tokenSecreto = 'token-django-ultra-secreto-777';
      const spyConsoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      // 1. Stream excedendo 64 KiB é cancelado e retorna 503
      let cancelado = false;
      let leituras = 0;
      const streamGigante = new ReadableStream(
        {
          pull(controller) {
            leituras += 1;
            controller.enqueue(new Uint8Array(40 * 1024).fill(65));
            if (leituras >= 5) controller.close();
          },
          cancel() {
            cancelado = true;
          },
        },
        { highWaterMark: 0 }
      );
      globalThis.fetch = vi.fn(async (_url, init) => {
        expect(init.redirect).toBe('error');
        expect(init.headers.authorization).toBe(`Bearer ${tokenSecreto}`);
        expect(init.headers['x-user-ai-key']).toBeUndefined();
        return new Response(streamGigante, { status: 200, headers: { 'content-type': 'application/json' } });
      });

      const autenticar = criarAutenticadorDocenteIA({ urlDjangoBase: 'https://backend.test' });
      const req = new Request('https://app.test/api/corrigir', {
        headers: {
          host: 'app.test',
          origin: 'https://app.test',
          authorization: `Bearer ${tokenSecreto}`,
          'x-user-ai-auth-provider': 'django',
          'x-user-ai-key': 'chave-nao-deve-ir-ao-django',
        },
      });
      const excesso = await autenticar(req);
      expect(excesso.autenticado).toBe(false);
      expect(excesso.status).toBe(503);
      expect(cancelado).toBe(true);
      expect(leituras).toBeLessThanOrEqual(2);
      expect(await excesso.resposta.text()).not.toContain(tokenSecreto);

      // 2. Redirect bloqueado (TypeError do fetch com redirect:'error') -> 503
      globalThis.fetch = vi.fn(async () => {
        throw new TypeError(`redirect mode is set to error: ${tokenSecreto}`);
      });
      const redirectBloqueado = await autenticar(req);
      expect(redirectBloqueado.autenticado).toBe(false);
      expect(redirectBloqueado.status).toBe(503);
      expect(await redirectBloqueado.resposta.text()).not.toContain(tokenSecreto);

      // 3. Token recusado pelo Django (401) -> 401
      globalThis.fetch = vi.fn(async () =>
        Response.json({ detail: `Token inválido ${tokenSecreto}` }, { status: 401 })
      );
      const recusado = await autenticar(req);
      expect(recusado.autenticado).toBe(false);
      expect(recusado.status).toBe(401);
      expect(await recusado.resposta.text()).not.toContain(tokenSecreto);

      expect(JSON.stringify(spyConsoleError.mock.calls)).not.toContain(tokenSecreto);
    });

    it('produz identidade canônica válida para Firebase e para Django ProfessorSerializer', async () => {
      const autenticarFirebase = criarAutenticadorDocenteIA({
        verificadorFirebase: undefined,
      });
      mockVerifyIdToken.mockResolvedValueOnce({ uid: 'uid_firebase_1', email: 'docente@escola.gov.br' });
      const resFb = await autenticarFirebase(
        new Request('https://app.test/api/corrigir', {
          headers: { host: 'app.test', origin: 'https://app.test', authorization: 'Bearer fb-ok' },
        })
      );
      expect(resFb).toEqual({
        autenticado: true,
        usuario: {
          tipo: 'professor',
          uid: 'uid_firebase_1',
          conta: 'firebase:uid_firebase_1',
          email: 'docente@escola.gov.br',
          provedorAuth: 'firebase',
        },
      });

      globalThis.fetch = vi.fn(async () =>
        Response.json({
          id: 42,
          email: 'prof.django@escola.gov.br',
          nome_completo: 'Docente Exemplo',
          escola: 'EE Exemplo',
          disciplina_principal: 'História',
        })
      );
      const autenticarDjango = criarAutenticadorDocenteIA({ urlDjangoBase: 'https://backend.test' });
      const resDj = await autenticarDjango(
        new Request('https://app.test/api/corrigir', {
          headers: {
            host: 'app.test',
            origin: 'https://app.test',
            authorization: 'Bearer dj-ok',
            'x-user-ai-auth-provider': 'django',
          },
        })
      );
      expect(resDj).toEqual({
        autenticado: true,
        usuario: {
          tipo: 'professor',
          uid: '42',
          id: 42,
          conta: 'django:42',
          email: 'prof.django@escola.gov.br',
          provedorAuth: 'django',
        },
      });
    });
  });

  describe('4. Sucesso autenticado realista nas 7 rotas (Firebase e Django) com gateway simulado e zero chamadas Google', () => {
    ROTAS.forEach(({ nome, handler, url, body, respostaProvedorOk, validarSucesso }) => {
      it(`[${nome}] executa contrato completo com sucesso (200) para docente Firebase`, async () => {
        mockVerifyIdToken.mockResolvedValueOnce({ uid: 'prof_fb_99', email: 'prof@escola.gov.br' });
        const gatewayMock = vi.fn(async (targetUrl) => {
          expect(String(targetUrl)).toBe('https://api.openai.com/v1/chat/completions');
          return Response.json(respostaProvedorOk(), { status: 200 });
        });
        globalThis.fetch = gatewayMock;

        const req = criarRequest({
          url,
          body,
          headers: {
            authorization: 'Bearer token-firebase-valido',
            'x-user-ai-auth-provider': 'firebase',
            ...BYOK_OPENAI,
          },
        });
        const res = await handler(req);
        expect(res.status).toBe(200);
        exigirNoStorePrivado(res);
        expect(gatewayMock).toHaveBeenCalledTimes(1);
        const json = await res.json();
        validarSucesso(json);
      });

      it(`[${nome}] executa contrato completo com sucesso (200) para docente Django`, async () => {
        const fetchMock = vi.fn(async (targetUrl) => {
          const u = String(targetUrl);
          if (u.includes('/api/v1/auth/perfil/')) {
            return Response.json({
              id: 77,
              email: 'prof.django@escola.gov.br',
              nome_completo: 'Professora Django',
            });
          }
          expect(u).toBe('https://api.openai.com/v1/chat/completions');
          return Response.json(respostaProvedorOk(), { status: 200 });
        });
        globalThis.fetch = fetchMock;

        const req = criarRequest({
          url,
          body,
          headers: {
            authorization: 'Bearer token-django-valido',
            'x-user-ai-auth-provider': 'django',
            ...BYOK_OPENAI,
          },
        });
        const res = await handler(req);
        expect(res.status).toBe(200);
        exigirNoStorePrivado(res);
        expect(mockVerifyIdToken).not.toHaveBeenCalled();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        const json = await res.json();
        validarSucesso(json);
      });
    });

    it('[maritaca] preserva orçamento RN-77 para docente autenticado (recusa imagem de 8 MB com 400 antes do provedor)', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({ uid: 'prof_rn77', email: 'prof@escola.gov.br' });
      const gatewayMock = vi.fn();
      globalThis.fetch = gatewayMock;

      const req = criarRequest({
        url: 'http://localhost:3000/api/maritaca',
        body: {
          max_tokens: 1024,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Analise.' },
                { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${'B'.repeat(8_000_000)}` } },
              ],
            },
          ],
        },
        headers: {
          authorization: 'Bearer token-fb',
          ...BYOK_OPENAI,
        },
      });
      const res = await postMaritaca(req);
      expect(res.status).toBe(400);
      exigirNoStorePrivado(res);
      const json = await res.json();
      expect(json.error).toMatch(/1,6 MB/);
      expect(gatewayMock).not.toHaveBeenCalled();
    });
  });

  describe('5. Sanitização de erros, logs seguros e Cache-Control: private, no-store nas 7 rotas', () => {
    const SEGREDO_PROVEDOR = 'sk-segredo-vazado-pelo-provedor-99999';
    const PROMPT_SENSIVEL = 'CONTEUDO-SENSIVEL-NAO-LOGAR-88888';

    ROTAS.forEach(({ nome, handler, url, body }) => {
      it(`[${nome}] não retorna nem loga segredo, error.message ou payload bruto quando o provedor falha`, async () => {
        mockVerifyIdToken.mockResolvedValueOnce({ uid: 'prof_err_1', email: 'prof@escola.gov.br' });
        const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});
        const spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const spyLog = vi.spyOn(console, 'log').mockImplementation(() => {});

        globalThis.fetch = vi.fn(async () =>
          Response.json(
            {
              error: {
                message: `Invalid key ${SEGREDO_PROVEDOR} while processing ${PROMPT_SENSIVEL}`,
                rawPrompt: PROMPT_SENSIVEL,
              },
            },
            { status: 401 }
          )
        );

        const headers = {
          authorization: 'Bearer token-docente-privado-555',
          'x-user-ai-auth-provider': 'firebase',
          'x-user-ai-provider': 'openai',
          'x-user-ai-key': SEGREDO_PROVEDOR,
          'x-user-ai-model': 'gpt-4o-mini',
        };
        const bodyComSegredo = nome === 'ai/test'
          ? { provider: 'openai', apiKey: SEGREDO_PROVEDOR, model: 'gpt-4o-mini' }
          : body;

        const res = await handler(criarRequest({ url, body: bodyComSegredo, headers }));
        expect(res.ok).toBe(false);
        exigirNoStorePrivado(res);

        const textoResposta = await res.text();
        expect(textoResposta).not.toContain(SEGREDO_PROVEDOR);
        expect(textoResposta).not.toContain(PROMPT_SENSIVEL);
        expect(textoResposta).not.toContain('token-docente-privado-555');

        const todosLogs = JSON.stringify([
          ...spyErr.mock.calls,
          ...spyWarn.mock.calls,
          ...spyLog.mock.calls,
        ]);
        expect(todosLogs).not.toContain(SEGREDO_PROVEDOR);
        expect(todosLogs).not.toContain(PROMPT_SENSIVEL);
        expect(todosLogs).not.toContain('token-docente-privado-555');
      });
    });
  });
});
