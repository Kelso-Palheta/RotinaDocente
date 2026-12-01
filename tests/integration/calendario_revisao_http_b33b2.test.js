import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const verificarFirebase = vi.hoisted(() =>
  vi.fn(async (token, checkRevoked) => {
    if (token === 'token-doc' && checkRevoked === true) {
      return { uid: 'prof-cal-b33b2', email: 'prof@escola.test' };
    }
    throw new Error('INVALID_TOKEN');
  }),
);
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: verificarFirebase }) }));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({ verifyIdToken: verificarFirebase }),
}));

import { POST } from '@/app/api/calendario/importar/route';
import {
  construirPedidoExternoCalendarioRevisado,
  criarRascunhoRevisaoCalendario,
  definirConfirmacaoCalendario,
  LIMITE_TEXTO_CALENDARIO,
} from '@/dominio/calendario/revisaoImportacaoIA';
import { construirPedidoExternoRedacaoRevisado, criarRascunhoRevisaoRedacao, definirConfirmacaoRevisao } from '@/dominio/ai/revisaoConteudoIA';

const ORIGEM = 'http://localhost:3000';
const AUTH = { origin: ORIGEM, host: 'localhost:3000', authorization: 'Bearer token-doc' };
const BYOK = { 'x-user-ai-provider': 'openai', 'x-user-ai-key': 'sk-sentinela-byok' };

function exigirPrivado(res) {
  const cc = res.headers.get('cache-control') || '';
  expect(cc).toContain('private');
  expect(cc).toContain('no-store');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
}

function reqJson(body, headers = {}) {
  return new Request(`${ORIGEM}/api/calendario/importar`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost:3000', ...headers },
    body: JSON.stringify(body),
  });
}

function pedidoValido(overrides = {}) {
  const rascunho = definirConfirmacaoCalendario(
    criarRascunhoRevisaoCalendario({
      text: 'Cópia revisada: Revolução Industrial (2 aulas).',
      disciplina: 'História',
      anoLetivo: 2027,
    }),
    true,
  );
  return { ...construirPedidoExternoCalendarioRevisado(rascunho), ...overrides };
}

describe('IA-03 B3.3b2 — POST /api/calendario/importar com cópia textual revisada', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('recusa 401/403 pré-I/O e autentica Firebase/Django antes da revisão', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;

    for (const [headers, statusEsperado] of [
      [{ origin: ORIGEM, ...BYOK }, 401],
      [{ origin: ORIGEM, authorization: 'Bearer invalido', ...BYOK }, 401],
      [{ authorization: 'Bearer token-doc', ...BYOK }, 403],
      [{ origin: 'https://externo.test', authorization: 'Bearer token-doc', ...BYOK }, 403],
    ]) {
      const base = reqJson(pedidoValido(), headers);
      const lerProibido = vi.fn(() => {
        throw new Error('CORPO_LIDO_SEM_AUTH');
      });
      const proxy = new Proxy(base, {
        get(alvo, prop) {
          if (prop === 'json') return lerProibido;
          const v = Reflect.get(alvo, prop, alvo);
          return typeof v === 'function' ? v.bind(alvo) : v;
        },
      });
      const res = await POST(proxy);
      expect(res.status).toBe(statusEsperado);
      exigirPrivado(res);
      expect(lerProibido).not.toHaveBeenCalled();
    }
    expect(fetchMock).not.toHaveBeenCalled();

    // Sem BYOK falha 400 AI_KEY_REQUIRED
    const semChave = await POST(reqJson(pedidoValido(), AUTH));
    expect(semChave.status).toBe(400);
    exigirPrivado(semChave);
    expect((await semChave.json()).error).toBe('AI_KEY_REQUIRED');

    // Django autenticado válido + pedido válido com transporte simulado
    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes('/api/v1/auth/perfil/')) {
        return Response.json({ id: 9, email: 'doc@escola.test' }, { status: 200 });
      }
      return Response.json(
        {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  topicos: [{ ordem: 1, titulo: 'Revolução', descricao: 'Desc', duracaoEstimadaAulas: 2 }],
                }),
              },
            },
          ],
        },
        { status: 200 },
      );
    });

    const dj = await POST(
      reqJson(pedidoValido(), {
        origin: ORIGEM,
        authorization: 'Bearer tok-django',
        'x-user-ai-auth-provider': 'django',
        ...BYOK,
      }),
    );
    expect(dj.status).toBe(200);
    exigirPrivado(dj);
  });

  it('recusa pré-provedor ausência, escopo/versão inválidos, coerções e adulteração da cópia (400)', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;

    const declaracaoRedacao = construirPedidoExternoRedacaoRevisado(
      definirConfirmacaoRevisao(
        criarRascunhoRevisaoRedacao({ texto: 'Texto', competencias: ['c1'] }),
        true,
      ),
    ).revisaoConteudo;

    const base = pedidoValido();
    const invalidos = [
      [{ text: 'Sem revisão', disciplina: 'História', anoLetivo: 2027 }, 'CONTENT_REVIEW_REQUIRED'],
      [{ ...base, revisaoConteudo: declaracaoRedacao }, 'CONTENT_REVIEW_INVALID_VERSION'],
      [
        { ...base, revisaoConteudo: { ...base.revisaoConteudo, escopo: 'adaptacoes' } },
        'CONTENT_REVIEW_INVALID_SCOPE',
      ],
      [
        { ...base, revisaoConteudo: { ...base.revisaoConteudo, confirmado: false } },
        'CONTENT_REVIEW_UNCONFIRMED',
      ],
      [
        { ...base, revisaoConteudo: { ...base.revisaoConteudo, impressaoDigital: 'bad' } },
        'CONTENT_REVIEW_INVALID_DIGEST',
      ],
      [{ ...base, text: 'Adulterado depois de confirmar' }, 'CONTENT_REVIEW_MISMATCH'],
      [{ ...base, disciplina: 'Matemática' }, 'CONTENT_REVIEW_MISMATCH'],
      [{ ...base, anoLetivo: 2028 }, 'CONTENT_REVIEW_MISMATCH'],
      [{ ...base, text: { ruim: true } }, 'CONTENT_REVIEW_INVALID_TEXT'],
      [{ ...base, anoLetivo: [2027] }, 'CONTENT_REVIEW_INVALID_YEAR'],
      [{ ...base, text: 'a'.repeat(LIMITE_TEXTO_CALENDARIO + 1) }, 'CONTENT_REVIEW_TEXT_TOO_LONG'],
    ];

    for (const [body, codigoEsperado] of invalidos) {
      const res = await POST(reqJson(body, { ...AUTH, ...BYOK }));
      expect(res.status).toBe(400);
      exigirPrivado(res);
      const json = await res.json();
      expect(json.codigo).toBe(codigoEsperado);
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('projeta no transporte somente campos permitidos e nunca vaza original/identificação/chave/sentinelas', async () => {
    const spies = ['error', 'warn', 'log', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const fetchMock = vi.fn(async () =>
      Response.json(
        {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  topicos: [
                    { ordem: 5, titulo: 'Revolução Industrial', descricao: 'Fases 1 e 2', duracaoEstimadaAulas: 2 },
                  ],
                }),
              },
            },
          ],
        },
        { status: 200 },
      ),
    );
    globalThis.fetch = fetchMock;

    const bodyComExtras = pedidoValido({
      textoOriginal: 'SENTINELA_ORIGINAL_ALUNO',
      turmaNome: 'SENTINELA_TURMA_2A',
      turmaId: 'SENTINELA_TURMA_ID',
      professorId: 'SENTINELA_PROF_ID',
      nomeArquivo: 'SENTINELA_ARQUIVO.docx',
      messages: [{ role: 'user', content: 'SENTINELA_INJECAO_MESSAGES' }],
      contents: [{ parts: [{ text: 'SENTINELA_INJECAO_CONTENTS' }] }],
      systemPrompt: 'SENTINELA_INJECAO_SYSTEM',
    });

    const res = await POST(reqJson(bodyComExtras, { ...AUTH, ...BYOK }));
    expect(res.status).toBe(200);
    exigirPrivado(res);
    const json = await res.json();
    expect(json.topicos).toEqual([
      { ordem: 1, titulo: 'Revolução Industrial', descricao: 'Fases 1 e 2', duracaoEstimadaAulas: 2 },
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    const enviadoRaw = String(init.body || '');
    const enviado = JSON.parse(enviadoRaw);

    expect(enviado.temperature).toBe(0.2);
    expect(enviado.max_tokens).toBe(6000);
    expect(enviado.response_format).toEqual({ type: 'json_object' });
    expect(enviado.messages).toHaveLength(2);
    expect(enviado.messages[0].role).toBe('system');
    expect(enviado.messages[0].content).toContain('planejamento pedagógico e currículo escolar brasileiro');
    expect(enviado.messages[1].content).toContain('Disciplina História - Ano 2027');
    expect(enviado.messages[1].content).toContain('Cópia revisada: Revolução Industrial (2 aulas).');
    expect(enviado.contents).toBeUndefined();

    for (const s of [
      'SENTINELA_ORIGINAL_ALUNO',
      'SENTINELA_TURMA_2A',
      'SENTINELA_TURMA_ID',
      'SENTINELA_PROF_ID',
      'SENTINELA_ARQUIVO.docx',
      'SENTINELA_INJECAO_MESSAGES',
      'SENTINELA_INJECAO_CONTENTS',
      'SENTINELA_INJECAO_SYSTEM',
      'revisaoConteudo',
      'impressaoDigital',
    ]) {
      expect(enviadoRaw).not.toContain(s);
    }

    const dumpLogs = JSON.stringify(spies.flatMap((sp) => sp.mock.calls.map((c) => c.map(String))));
    for (const s of ['sk-sentinela-byok', 'SENTINELA_ORIGINAL_ALUNO', 'Cópia revisada']) {
      expect(dumpLogs).not.toContain(s);
    }
  });

  it('preserva contratos de erro 429, 502 e 422 com resposta privada e logs sem sentinela', async () => {
    const spies = ['error', 'warn', 'log'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));

    globalThis.fetch = vi.fn(async () =>
      Response.json({ error: { message: 'SENTINELA_ERRO_UPSTREAM sk-sentinela-byok' } }, { status: 429 }),
    );
    const r429 = await POST(reqJson(pedidoValido(), { ...AUTH, ...BYOK }));
    expect(r429.status).toBe(429);
    exigirPrivado(r429);
    expect(await r429.text()).not.toContain('SENTINELA_ERRO_UPSTREAM');

    globalThis.fetch = vi.fn(async () =>
      Response.json({ error: { message: 'SENTINELA_ERRO_UPSTREAM' } }, { status: 500 }),
    );
    const r502 = await POST(reqJson(pedidoValido(), { ...AUTH, ...BYOK }));
    expect(r502.status).toBe(502);
    exigirPrivado(r502);

    globalThis.fetch = vi.fn(async () =>
      Response.json({ choices: [{ message: { content: 'não é json {topicos' } }] }, { status: 200 }),
    );
    const r422 = await POST(reqJson(pedidoValido(), { ...AUTH, ...BYOK }));
    expect(r422.status).toBe(422);
    exigirPrivado(r422);

    const dumpLogs = JSON.stringify(spies.flatMap((sp) => sp.mock.calls.map((c) => c.map(String))));
    expect(dumpLogs).not.toContain('SENTINELA_ERRO_UPSTREAM');
    expect(dumpLogs).not.toContain('sk-sentinela-byok');
  });
});
