import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';

const verificarFirebase = vi.hoisted(() =>
  vi.fn(async (token, checkRevoked) => {
    if (token === 'token-b1' && checkRevoked === true) {
      return { uid: 'prof-b33b1', email: 'prof@escola.test' };
    }
    throw new Error('INVALID_TOKEN');
  }),
);
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: verificarFirebase }) }));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({ verifyIdToken: verificarFirebase }),
}));

const extrairTexto = vi.hoisted(() => vi.fn());
vi.mock('@/utils/atividades/documentExtractor', () => ({ extractTextFromDocument: extrairTexto }));

import { POST as postImagem } from '@/app/api/adaptacoes/imagem/route';
import { POST as postVerificar } from '@/app/api/adaptacoes/verificar-imagem/route';
import { POST as postFallback } from '@/app/api/adaptacoes/imagem-fallback/route';
import { POST as postDocumento } from '@/app/api/adaptacoes/extrair-documento/route';

const sharp = createRequire(new URL('../../frontend/package.json', import.meta.url))('sharp');

const ORIGEM = 'http://localhost:3000';
const BYOK = { 'x-user-ai-provider': 'gemini', 'x-user-ai-key': 'SENTINELA_CHAVE_BYOK' };

function jsonReq(rota, body, headers = {}) {
  return new Request(`${ORIGEM}/api/adaptacoes/${rota}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost:3000', ...headers },
    body: JSON.stringify(body),
  });
}
const AUTH = { origin: ORIGEM, authorization: 'Bearer token-b1' };

/** Request cujo corpo falha se alguém tentar consumi-lo (prova de recusa antes de I/O). */
function reqComCorpoProibido(rota, headers = {}, contentType = 'application/json') {
  const base = new Request(`${ORIGEM}/api/adaptacoes/${rota}`, {
    method: 'POST',
    headers: { 'content-type': contentType, host: 'localhost:3000', ...headers },
    body: '{}',
  });
  const proibido = vi.fn(() => {
    throw new Error('CORPO_LIDO_INDEVIDAMENTE');
  });
  return {
    req: new Proxy(base, {
      get(alvo, prop) {
        if (['json', 'formData', 'text', 'arrayBuffer', 'blob'].includes(prop)) return proibido;
        if (prop === 'body') {
          proibido();
        }
        const valor = Reflect.get(alvo, prop, alvo);
        return typeof valor === 'function' ? valor.bind(alvo) : valor;
      },
    }),
    proibido,
  };
}

const ROTAS = [
  { nome: 'imagem', post: postImagem, ct: 'application/json' },
  { nome: 'verificar-imagem', post: postVerificar, ct: 'application/json' },
  { nome: 'imagem-fallback', post: postFallback, ct: 'application/json' },
  { nome: 'extrair-documento', post: postDocumento, ct: 'multipart/form-data; boundary=x' },
];

function exigirPrivado(res) {
  const cc = res.headers.get('cache-control') || '';
  expect(cc).toContain('private');
  expect(cc).toContain('no-store');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
}

describe('IA-03 B3.3b1 — autenticação docente antes de qualquer I/O nas 4 rotas de adaptações', () => {
  const fetchOriginal = globalThis.fetch;
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('POLLINATIONS_API_KEY', 'SENTINELA_CHAVE_SERVICO');
  });
  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  describe.each(ROTAS)('$nome', ({ nome, post, ct }) => {
    it('recusa 401 (sem token/token inválido) e 403 (Origin ausente/divergente) antes de ler corpo, config, fetch ou parser', async () => {
      const fetchMock = vi.fn();
      globalThis.fetch = fetchMock;
      const casos = [
        { headers: { origin: ORIGEM }, status: 401 },
        { headers: { origin: ORIGEM, authorization: 'Bearer token-invalido' }, status: 401 },
        { headers: { authorization: 'Bearer token-b1' }, status: 403 },
        { headers: { origin: 'https://invasor.test', authorization: 'Bearer token-b1' }, status: 403 },
      ];
      for (const { headers, status } of casos) {
        const { req, proibido } = reqComCorpoProibido(nome, { ...BYOK, ...headers }, ct);
        const res = await post(req);
        expect(res.status).toBe(status);
        exigirPrivado(res);
        expect(proibido).not.toHaveBeenCalled();
      }
      expect(fetchMock).not.toHaveBeenCalled();
      expect(extrairTexto).not.toHaveBeenCalled();
    });
  });

  it('sucesso autenticado preserva contratos e respostas privadas (imagem v2, verificar, fallback, documento)', async () => {
    const png = `data:image/png;base64,${(await sharp({ create: { width: 1500, height: 1500, channels: 3, background: 'white' } }).png().toBuffer()).toString('base64')}`;
    const base = {
      versaoVisual: 2,
      modoVisual: 'criar',
      enunciado: 'Conte três maçãs.',
      descricaoApoio: 'Três maçãs.',
      planoVisual: { descricao: 'Três maçãs', larguraCm: 10 },
    };
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: png.split(',')[1] } }] } }],
      }),
    }));
    const rImg = await postImagem(jsonReq('imagem', base, { ...AUTH, ...BYOK }));
    expect(rImg.status).toBe(200);
    exigirPrivado(rImg);
    expect((await rImg.json()).status).toBe('pendente');

    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ parecer: 'revisar', problemas: ['x'], descricaoObservada: 'Obs' }) } }],
      }),
    }));
    const rVer = await postVerificar(jsonReq('verificar-imagem', { ...base, imagemUrl: png }, { ...AUTH, ...BYOK }));
    expect(rVer.status).toBe(200);
    exigirPrivado(rVer);

    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'image/jpeg' },
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    }));
    const rFb = await postFallback(jsonReq('imagem-fallback', { prompt: 'tree' }, AUTH));
    expect(rFb.status).toBe(200);
    exigirPrivado(rFb);

    extrairTexto.mockResolvedValueOnce({ texto: 'conteudo', nomeArquivo: 'a.txt', tipo: 'txt', totalCaracteres: 8 });
    const fd = new FormData();
    fd.append('file', new File(['conteudo'], 'a.txt', { type: 'text/plain' }));
    const rDoc = await postDocumento(
      new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
        method: 'POST',
        headers: { host: 'localhost:3000', ...AUTH },
        body: fd,
      }),
    );
    expect(rDoc.status).toBe(200);
    exigirPrivado(rDoc);
    expect((await rDoc.json()).sucesso).toBe(true);
  });

  it('autentica Django (x-user-ai-auth-provider) com perfil verificado e rejeita perfil inválido', async () => {
    const ok = vi.fn(async () => Response.json({ id: 42, email: 'prof.django@escola.test' }));
    globalThis.fetch = ok;
    const res = await postFallback(
      jsonReq('imagem-fallback', { prompt: '' }, { origin: ORIGEM, authorization: 'Bearer dj', 'x-user-ai-auth-provider': 'django' }),
    );
    expect(res.status).toBe(400); // autenticado; falha de domínio (prompt vazio)
    exigirPrivado(res);
    globalThis.fetch = vi.fn(async () => Response.json({}, { status: 200 }));
    const nega = await postFallback(
      jsonReq('imagem-fallback', { prompt: 'x' }, { origin: ORIGEM, authorization: 'Bearer dj', 'x-user-ai-auth-provider': 'django' }),
    );
    expect(nega.status).toBe(401);
  });

  it('erros upstream/exceções não vazam conteúdo, chave, URL com prompt, base64 nem corpo upstream (resposta e logs)', async () => {
    const SENT = ['SENTINELA_CORPO_UPSTREAM', 'SENTINELA_CHAVE_BYOK', 'SENTINELA_CHAVE_SERVICO', 'SENTINELA_PROMPT_ALUNO', 'SENTINELA_B64'];
    const spies = ['error', 'warn', 'log', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const lanca = vi.fn(async (url) => {
      throw new Error(`falha em ${url} SENTINELA_CORPO_UPSTREAM SENTINELA_B64`);
    });
    const falhaHttp = vi.fn(async () => ({
      ok: false,
      status: 500,
      headers: { get: () => 'text/html' },
      text: async () => 'SENTINELA_CORPO_UPSTREAM SENTINELA_CHAVE_BYOK',
      json: async () => ({ error: 'SENTINELA_CORPO_UPSTREAM' }),
    }));
    const dump = async (res) => JSON.stringify([await res.text(), ...spies.flatMap((s) => s.mock.calls.map((c) => c.map(String)))]);

    for (const f of [lanca, falhaHttp]) {
      globalThis.fetch = f;
      const legado = await postImagem(
        jsonReq('imagem', { prompt: 'SENTINELA_PROMPT_ALUNO', disciplina: 'x', necessidades: [] }, { ...AUTH, ...BYOK }),
      );
      expect(legado.status).toBe(500);
      exigirPrivado(legado);
      const d1 = await dump(legado);
      const openai = await postImagem(
        jsonReq('imagem', { prompt: 'SENTINELA_PROMPT_ALUNO' }, { ...AUTH, 'x-user-ai-provider': 'openai', 'x-user-ai-key': 'SENTINELA_CHAVE_BYOK' }),
      );
      expect(openai.status).toBe(500);
      const d2 = await dump(openai);
      const fb = await postFallback(jsonReq('imagem-fallback', { prompt: 'SENTINELA_PROMPT_ALUNO' }, AUTH));
      expect(fb.status).toBe(502);
      exigirPrivado(fb);
      const d3 = await dump(fb);
      const ver = await postVerificar(
        jsonReq('verificar-imagem', { imagemUrl: 'data:image/png;base64,SENTINELA_B64', enunciado: 'e', planoVisual: {}, descricaoApoio: 'd' }, { ...AUTH, ...BYOK }),
      );
      exigirPrivado(ver);
      const d4 = await dump(ver);
      for (const d of [d1, d2, d3, d4]) for (const s of SENT) expect(d).not.toContain(s);
    }

    // Parser lança exceção com conteúdo e nome de arquivo: resposta privada genérica, sem eco/log
    extrairTexto.mockRejectedValue(new Error('SENTINELA_CORPO_UPSTREAM conteudo-secreto.docx'));
    const fd = new FormData();
    fd.append('file', new File(['x'], 'SENTINELA_NOME_ARQUIVO.docx'));
    const rDoc = await postDocumento(
      new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, { method: 'POST', headers: { host: 'localhost:3000', ...AUTH }, body: fd }),
    );
    expect(rDoc.status).toBe(422);
    exigirPrivado(rDoc);
    const d5 = await dump(rDoc);
    for (const s of [...SENT, 'SENTINELA_NOME_ARQUIVO', 'conteudo-secreto']) expect(d5).not.toContain(s);
  });

  it('validações próprias controladas continuam com status/mensagem (400)', async () => {
    globalThis.fetch = vi.fn();
    const semChave = await postImagem(jsonReq('imagem', { prompt: 'x' }, AUTH));
    expect(semChave.status).toBe(400);
    expect((await semChave.json()).error).toBe('AI_KEY_REQUIRED');
    const prompt = await postFallback(jsonReq('imagem-fallback', { prompt: '   ' }, AUTH));
    expect(prompt.status).toBe(400);
    const naoMulti = await postDocumento(jsonReq('extrair-documento', {}, AUTH));
    expect(naoMulti.status).toBe(400);
    expect((await naoMulti.json()).error).toMatch(/multipart\/form-data/i);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
