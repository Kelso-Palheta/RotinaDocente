import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const estadoAuth = vi.hoisted(() => ({
  tokens: new Map([
    ['token-prof-a', { uid: 'prof-estrito-a', email: 'profa@escola.test' }],
    ['token-prof-b', { uid: 'prof-estrito-b', email: 'profb@escola.test' }],
  ]),
}));

vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.tokens.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.tokens.get(token);
    },
  }),
}));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.tokens.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.tokens.get(token);
    },
  }),
}));

import { POST as postExtrair } from '@/app/api/extrair/route';
import { POST as postCorrigir } from '@/app/api/corrigir/route';
import { construirPedidoOCRRevisado } from '@/dominio/ai/revisaoArquivoIA';
import {
  atualizarCampoCopiaRevisao,
  construirPedidoExternoRedacaoRevisado,
  criarRascunhoRevisaoRedacao,
  definirConfirmacaoRevisao,
} from '@/dominio/ai/revisaoConteudoIA';

const RESPOSTA_CORRECAO =
  '```json\n{"c1":160,"c2":160,"c3":120,"c4":160,"c5":160,"total":760,"anulada":false}\n```\n### Avaliação\nTexto bem articulado.';

function reqJson(url, body, { token = 'token-prof-a', apiKey = 'sk-conta-a-123', provider = 'openai', model = 'gpt-4o-mini', origin = 'http://localhost:3000' } = {}) {
  const headers = new Headers({
    'content-type': 'application/json',
    host: 'localhost:3000',
  });
  if (origin !== null) headers.set('origin', origin);
  if (token) headers.set('authorization', `Bearer ${token}`);
  if (apiKey) {
    headers.set('x-user-ai-provider', provider);
    headers.set('x-user-ai-key', apiKey);
    headers.set('x-user-ai-model', model);
  }
  return new Request(url, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function exigirNoStore(res) {
  const cc = res.headers.get('cache-control') || '';
  expect(cc).toContain('private');
  expect(cc).toContain('no-store');
}

describe('IA-03 B3.3a — Contrato estrito obrigatório nos POST públicos /api/extrair e /api/corrigir', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('POST /api/extrair rejeita ausência e adulteração de revisaoArquivo pré-provedor sem vazar imagem ou chamar IA', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});

    // 1. Falta de sessão/origem mantém 401/403 pré-BYOK
    const res401 = await postExtrair(
      reqJson('http://localhost:3000/api/extrair', { imageBase64: 'AAA', mediaType: 'image/jpeg' }, { token: null, apiKey: null }),
    );
    expect(res401.status).toBe(401);
    exigirNoStore(res401);

    const res403 = await postExtrair(
      reqJson('http://localhost:3000/api/extrair', { imageBase64: 'AAA', mediaType: 'image/jpeg' }, { origin: 'https://malicioso.test' }),
    );
    expect(res403.status).toBe(403);
    exigirNoStore(res403);

    // 2. Sem chave BYOK mantém AI_KEY_REQUIRED
    const resSemChave = await postExtrair(
      reqJson('http://localhost:3000/api/extrair', { imageBase64: 'AAA' }, { apiKey: null }),
    );
    expect(resSemChave.status).toBe(400);
    expect((await resSemChave.json()).error).toBe('AI_KEY_REQUIRED');

    // 3. Autenticado e com chave, mas SEM revisaoArquivo -> 400 pré-provedor, no-store, zero eco
    const imagemNaoConfirmada = 'SENTINELA_IMAGEM_SEM_TARJAS_XYZ';
    const semRevisao = await postExtrair(
      reqJson('http://localhost:3000/api/extrair', {
        imageBase64: imagemNaoConfirmada,
        mediaType: 'image/jpeg',
        finalidade: 'redacao',
      }),
    );
    expect(semRevisao.status).toBe(400);
    exigirNoStore(semRevisao);
    const jsonSemRev = await semRevisao.json();
    expect(jsonSemRev.requerRevisaoArquivo).toBe(true);
    expect(JSON.stringify(jsonSemRev)).not.toContain(imagemNaoConfirmada);
    expect(fetchMock).not.toHaveBeenCalled();

    // 4. Adulteração de pixels, MIME, finalidade, confirmação ou alegação falsa de anonimização -> 400
    const pedidoOk = construirPedidoOCRRevisado({
      imageBase64: 'BITMAP_ACHATADO_COM_TARJAS_001',
      mediaType: 'image/jpeg',
      finalidade: 'motivador',
      numeroPagina: 1,
      totalPaginasVisao: 1,
      quantidadeCoberturas: 1,
      confirmadoPeloDocente: true,
    });

    for (const mutacao of [
      { ...pedidoOk, imageBase64: imagemNaoConfirmada },
      { ...pedidoOk, mediaType: 'image/png' },
      { ...pedidoOk, finalidade: 'redacao' },
      { ...pedidoOk, revisaoArquivo: { ...pedidoOk.revisaoArquivo, confirmadoPeloDocente: false } },
      { ...pedidoOk, revisaoArquivo: { ...pedidoOk.revisaoArquivo, garanteAnonimizacao: true } },
    ]) {
      const r = await postExtrair(reqJson('http://localhost:3000/api/extrair', mutacao));
      expect(r.status).toBe(400);
      exigirNoStore(r);
      expect(await r.text()).not.toContain(imagemNaoConfirmada);
    }

    expect(fetchMock).not.toHaveBeenCalled();
    expect(JSON.stringify(spyErr.mock.calls)).not.toContain(imagemNaoConfirmada);
  });

  it('POST /api/extrair aceita revisaoArquivo válida (redacao, motivador e documento) enviando apenas bitmap confirmado', async () => {
    const fetchMock = vi.fn(async (_url, init) => {
      const payload = JSON.parse(init.body);
      const urlImagem = payload.messages?.[0]?.content?.[1]?.image_url?.url || '';
      expect(urlImagem).toContain('BITMAP_ACHATADO_SEGURO');
      expect(urlImagem).not.toContain('SENTINELA_ORIGINAL_CRU');
      return Response.json({ choices: [{ message: { content: 'Texto transcrito seguro' } }] });
    });
    globalThis.fetch = fetchMock;

    for (const finalidade of ['redacao', 'motivador', 'documento']) {
      const pedido = construirPedidoOCRRevisado({
        imageBase64: 'BITMAP_ACHATADO_SEGURO',
        mediaType: 'image/png',
        finalidade,
        numeroPagina: 1,
        totalPaginasVisao: 2,
        quantidadeCoberturas: 1,
        confirmadoPeloDocente: true,
      });
      const res = await postExtrair(reqJson('http://localhost:3000/api/extrair', pedido));
      expect(res.status).toBe(200);
      exigirNoStore(res);
      expect(await res.json()).toEqual({ text: 'Texto transcrito seguro' });
    }
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('POST /api/corrigir rejeita sem revisão, snapshot adulterado, imagem direta (409) e aceita somente cópia revisada com isolamento', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});

    // 1. Auth e origem mantidos pré-BYOK
    const semAuth = await postCorrigir(
      reqJson('http://localhost:3000/api/corrigir', { text: 'Teste' }, { token: null, apiKey: null }),
    );
    expect(semAuth.status).toBe(401);
    exigirNoStore(semAuth);

    const origemInvalida = await postCorrigir(
      reqJson('http://localhost:3000/api/corrigir', { text: 'Teste' }, { origin: 'https://invasor.test' }),
    );
    expect(origemInvalida.status).toBe(403);
    exigirNoStore(origemInvalida);

    // 2. Dados básicos inválidos/limites continuam falhando pré-provedor
    const textoLongo = await postCorrigir(
      reqJson('http://localhost:3000/api/corrigir', { text: 'a'.repeat(25001) }),
    );
    expect(textoLongo.status).toBe(400);

    // 3. Sem revisaoConteudo (inclusive tentando substituir revisão por nome/turma) -> 400 pré-provedor
    const semRevisao = await postCorrigir(
      reqJson('http://localhost:3000/api/corrigir', {
        text: 'Redação não revisada.',
        essayTheme: 'Educação',
        studentName: 'SENTINELA_ALUNO_BRUNO',
        studentClass: 'SENTINELA_TURMA_202',
      }),
    );
    expect(semRevisao.status).toBe(400);
    exigirNoStore(semRevisao);
    expect((await semRevisao.json()).error).toBe('CONTENT_REVIEW_REQUIRED');
    expect(fetchMock).not.toHaveBeenCalled();

    // Prepara rascunho B2.1 real removendo trecho identificável antes de confirmar
    let rascunho = criarRascunhoRevisaoRedacao({
      contaId: 'prof-estrito-a',
      nome: 'SENTINELA_NOME_CLARA',
      turmaNome: 'SENTINELA_TURMA_301',
      texto: 'SENTINELA_COPIA_ORIGINAL_NAO_REVISADA sobre mobilidade urbana.',
      tema: 'Mobilidade urbana',
      motivador: 'Texto motivador oficial.',
      depth: 'analyzed',
      competencias: ['c1', 'c2', 'c3', 'c4', 'c5'],
    });
    rascunho = atualizarCampoCopiaRevisao(
      rascunho,
      'texto',
      'A mobilidade urbana sustentável exige planejamento de longo prazo.',
    );
    rascunho = definirConfirmacaoRevisao(rascunho, true);
    const pedidoRevisado = construirPedidoExternoRedacaoRevisado(rascunho, {
      loginAluno: 'clara1205',
    });

    // 4. Imagem direta (sozinha, com texto ou com revisaoConteudo válida) -> 409 sem bypass
    for (const payloadImg of [
      { imageBase64: 'FOTO_MANUSCRITO_DIRETA', essayTheme: 'Educação' },
      { text: 'Trecho digitado', imageBase64: 'FOTO_MANUSCRITO_DIRETA' },
      { ...pedidoRevisado, imageBase64: 'FOTO_MANUSCRITO_DIRETA' },
    ]) {
      const r409 = await postCorrigir(reqJson('http://localhost:3000/api/corrigir', payloadImg));
      expect(r409.status).toBe(409);
      exigirNoStore(r409);
      expect((await r409.json()).error).toBe('DIRECT_IMAGE_REQUIRES_B2_2');
    }
    expect(fetchMock).not.toHaveBeenCalled();

    // 5. Adulteração pós-confirmação de texto, tema, profundidade ou competências -> 400
    for (const payloadMutado of [
      { ...pedidoRevisado, text: 'SENTINELA_COPIA_ORIGINAL_NAO_REVISADA' },
      { ...pedidoRevisado, essayTheme: 'Outro tema' },
      { ...pedidoRevisado, depth: 'deep' },
      { ...pedidoRevisado, competencies: ['c1'] },
    ]) {
      const rMut = await postCorrigir(reqJson('http://localhost:3000/api/corrigir', payloadMutado));
      expect(rMut.status).toBe(400);
      exigirNoStore(rMut);
      expect((await rMut.json()).error).toBe('CONTENT_REVIEW_MISMATCH');
    }
    expect(fetchMock).not.toHaveBeenCalled();

    // 6. Envio revisado válido com isolamento BYOK conta A vs conta B + ausência da cópia não revisada no fetch/logs
    const segredoA = 'sk-segredo-conta-A-xyz';
    const segredoB = 'sk-segredo-conta-B-uvw';
    const transporteMock = vi.fn(async (_url, init) => {
      expect(init.headers.Authorization).toBe(`Bearer ${segredoB}`);
      expect(init.headers.Authorization).not.toContain(segredoA);
      const bodyJson = JSON.stringify(JSON.parse(init.body));
      expect(bodyJson).toContain('A mobilidade urbana sustentável exige planejamento de longo prazo.');
      expect(bodyJson).not.toContain('SENTINELA_COPIA_ORIGINAL_NAO_REVISADA');
      expect(bodyJson).not.toContain('SENTINELA_NOME_CLARA');
      expect(bodyJson).not.toContain('SENTINELA_TURMA_301');
      return Response.json({ choices: [{ message: { content: RESPOSTA_CORRECAO }, finish_reason: 'stop' }] });
    });
    globalThis.fetch = transporteMock;

    const okB = await postCorrigir(
      reqJson('http://localhost:3000/api/corrigir', pedidoRevisado, {
        token: 'token-prof-b',
        apiKey: segredoB,
      }),
    );
    expect(okB.status).toBe(200);
    exigirNoStore(okB);
    const jsonOk = await okB.json();
    expect(jsonOk.scores.total).toBe(760);
    expect(jsonOk.login).toBe('clara1205');
    expect(transporteMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(spyErr.mock.calls)).not.toContain(segredoA);
  });
});
