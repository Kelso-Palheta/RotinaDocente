import { describe, it, expect, vi } from 'vitest';
import { criarHandlerApresentacoes } from '@/infraestrutura/apresentacoes/http';
import { ApresentacoesService } from '@/aplicacao/apresentacoes/ApresentacoesService';
import { GeminiGratisGateway } from '@/infraestrutura/apresentacoes/GeminiGratisGateway';

const CHAVE_SECRETA = 'AIzaSySegredoPrivado123456';

function respostaGeminiValida(overrides = {}) {
  const payload = {
    titulo: 'Frações no Cotidiano',
    temaVisual: 'vibrante',
    slides: [
      {
        layout: 'capa',
        titulo: 'Frações no Cotidiano',
        subtitulo: '5º ano EF',
        pontos: ['Compreender partes de um todo'],
        notas: 'Abrir com exemplo de pizza.',
      },
      {
        layout: 'conteudo',
        titulo: 'Numerador e Denominador',
        pontos: ['Numerador indica partes tomadas', 'Denominador indica total de partes'],
        notas: 'Reforçar leitura oral.',
      },
      {
        layout: 'quiz',
        titulo: 'Desafio rápido',
        pontos: ['Qual fração representa metade?'],
        quiz: {
          pergunta: 'Qual fração representa metade?',
          alternativas: ['1/4', '1/2', '2/3', '3/4'],
          correta: 1,
          explicacao: 'Metade divide em 2 partes iguais e toma 1.',
        },
        notas: 'Dar 30 segundos para resposta.',
      },
    ],
    ...overrides,
  };
  return Response.json({
    candidates: [
      {
        finishReason: 'STOP',
        content: { parts: [{ text: JSON.stringify(payload) }] },
      },
    ],
  });
}

function criarRequisicao(body, model = 'gemini-3.1-flash-lite') {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  return {
    method: 'POST',
    url: 'https://app.rotinadocente.test/api/apresentacoes/gerar',
    headers: new Headers({
      origin: 'https://app.rotinadocente.test',
      'content-type': 'application/json',
      'x-user-ai-provider': 'gemini',
      'x-user-ai-key': CHAVE_SECRETA,
      'x-user-ai-model': model,
    }),
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    }),
  };
}

function criarAmbiente({ fetchMock, planos = {} } = {}) {
  const ia = new GeminiGratisGateway({ fetch: fetchMock });
  const store = {
    get: vi.fn(async (caminho) => {
      const m = /^aulaGamificadaDocentes\/([^/]+)\/planos\/([^/]+)$/.exec(caminho);
      if (!m) return null;
      const [, uid, planoId] = m;
      const p = planos[planoId];
      if (!p || p.uid !== uid) return null;
      return p;
    }),
  };
  const service = new ApresentacoesService({ ia, store });
  const handler = criarHandlerApresentacoes({
    autenticar: async () => ({ tipo: 'professor', uid: 'prof-1' }),
    service,
    tipo: 'gerar',
  });
  return { handler, store };
}

describe('S1 Integracao HTTP -> ApresentacoesService -> GeminiGratisGateway', () => {
  it('gera por tema livre com exatamente 1 chamada e modelo escolhido', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respostaGeminiValida());
    const { handler } = criarAmbiente({ fetchMock });

    const res = await handler(
      criarRequisicao(
        {
          tema: 'Frações no Cotidiano',
          anoEscolar: '5º ano EF',
          objetivos: 'Identificar numerador e denominador',
          quantidade: 3,
          temaVisual: 'vibrante',
        },
        'gemini-3.1-flash-lite'
      )
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.apresentacao.schemaVersion).toBe(1);
    expect(json.apresentacao.slides).toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/models/gemini-3.1-flash-lite:generateContent');
    expect(init.headers['x-goog-api-key']).toBe(CHAVE_SECRETA);
  });

  it('gera a partir de trecho de PDF (<= 24.000 chars) usando exatamente 1 chamada', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respostaGeminiValida());
    const { handler } = criarAmbiente({ fetchMock });
    const trechoPdf = 'A'.repeat(23900);

    const res = await handler(
      criarRequisicao(
        {
          tema: 'Ciclo da Água',
          anoEscolar: '6º ano EF',
          material: trechoPdf,
          quantidade: 3,
        },
        'gemini-3.8-flash'
      )
    );

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/models/gemini-3.8-flash:generateContent');
    expect(init.body).toContain('Ciclo da Água');
  });

  it('gera a partir de planoId e etapaIds proprios e bloqueia plano de outro docente', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respostaGeminiValida());
    const { handler } = criarAmbiente({
      fetchMock,
      planos: {
        'plano-proprio': {
          id: 'plano-proprio',
          uid: 'prof-1',
          titulo: 'Biomas Brasileiros',
          anoEscolar: '7º ano EF',
          etapas: [
            { id: 'et-1', titulo: 'Cerrado', orientacao: 'Caracterizar vegetação' },
            { id: 'et-2', titulo: 'Amazônia', orientacao: 'Analisar biodiversidade' },
          ],
        },
        'plano-alheio': {
          id: 'plano-alheio',
          uid: 'prof-2',
          titulo: 'Plano Secreto',
          anoEscolar: '8º ano EF',
          etapas: [{ id: 'et-9', titulo: 'Sigilo', orientacao: 'Privado' }],
        },
      },
    });

    const okRes = await handler(
      criarRequisicao({
        tema: 'Biomas Brasileiros',
        planoId: 'plano-proprio',
        etapaIds: ['et-1'],
        quantidade: 3,
      })
    );
    expect(okRes.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const negadoRes = await handler(
      criarRequisicao({
        tema: 'Plano Secreto',
        planoId: 'plano-alheio',
        etapaIds: ['et-9'],
        quantidade: 3,
      })
    );
    expect([403, 404]).toContain(negadoRes.status);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [400, { error: { code: 400, message: `Bad key ${CHAVE_SECRETA}` } }],
    [401, { error: { code: 401, message: `Unauthorized ${CHAVE_SECRETA}` } }],
    [403, { error: { code: 403, message: `Forbidden ${CHAVE_SECRETA}` } }],
    [404, { error: { code: 404, message: `Model not found ${CHAVE_SECRETA}` } }],
    [429, { error: { code: 429, message: `Quota exceeded ${CHAVE_SECRETA}` } }],
    [500, { error: { code: 500, message: `Internal ${CHAVE_SECRETA}` } }],
    [503, { error: { code: 503, message: `Unavailable ${CHAVE_SECRETA}` } }],
  ])('retorna erro sanitizado sem retry nem fallback para HTTP %s', async (status, payload) => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(payload, { status }));
    const { handler } = criarAmbiente({ fetchMock });

    const res = await handler(criarRequisicao({ tema: 'Energia Solar', quantidade: 3 }));
    expect(res.ok).toBe(false);
    const body = await res.json();
    expect(body.message).toBeTruthy();
    expect(body.message).not.toContain(CHAVE_SECRETA);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('trata timeout, resposta vazia, finishReason != STOP e JSON invalido em 1 unica chamada', async () => {
    const timeoutErr = Object.assign(new Error('timeout'), { name: 'TimeoutError' });
    const cenarios = [
      () => Promise.reject(timeoutErr),
      () => Promise.resolve(Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '' }] } }] })),
      () => Promise.resolve(Response.json({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{}' }] } }] })),
      () => Promise.resolve(Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{invalido' }] } }] })),
    ];

    for (const simular of cenarios) {
      const fetchMock = vi.fn().mockImplementation(simular);
      const { handler } = criarAmbiente({ fetchMock });
      const res = await handler(criarRequisicao({ tema: 'Ecologia', quantidade: 3 }));
      expect(res.ok).toBe(false);
      const body = await res.json();
      expect(body.message).toBeTruthy();
      expect(body.message).not.toContain(CHAVE_SECRETA);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });
});
