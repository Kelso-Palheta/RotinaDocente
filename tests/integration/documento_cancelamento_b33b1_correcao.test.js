import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const verificarFirebase = vi.hoisted(() =>
  vi.fn(async (token, checkRevoked) => {
    if (token === 'token-doc' && checkRevoked === true) {
      return { uid: 'prof-cancel-b33b1', email: 'doc@escola.test' };
    }
    throw new Error('INVALID_TOKEN');
  }),
);
const extrairMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: verificarFirebase }) }));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({ verifyIdToken: verificarFirebase }),
}));
vi.mock('@/utils/atividades/documentExtractor', () => ({
  extractTextFromDocument: extrairMock,
}));

import { POST } from '@/app/api/adaptacoes/extrair-documento/route';

const ORIGEM = 'http://localhost:3000';
const AUTH = { origin: ORIGEM, host: 'localhost:3000', authorization: 'Bearer token-doc' };

function exigirPrivado(res) {
  const cc = res.headers.get('cache-control') || '';
  expect(cc).toContain('private');
  expect(cc).toContain('no-store');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
}

function criarFormDataArquivo(campo = 'file', nome = 'ficticio.txt', conteudo = 'Texto sintético de aula') {
  const fd = new FormData();
  fd.append(campo, new File([conteudo], nome, { type: 'text/plain' }));
  return fd;
}

describe('IA-03 B3.3b1 correção — propagação de cancelamento no parsing e extração', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mantém recusa 401 pré-I/O mesmo se signal já estiver abortado e não lê stream nem extrai', async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    const pullSpy = vi.fn((c) => {
      c.enqueue(new Uint8Array(64));
      c.close();
    });
    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----b33b1cancel',
        origin: ORIGEM,
        host: 'localhost:3000',
      },
      body: new ReadableStream({ pull: pullSpy }, { highWaterMark: 0 }),
      duplex: 'half',
      signal: ctrl.signal,
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    exigirPrivado(res);
    expect(pullSpy).not.toHaveBeenCalled();
    expect(extrairMock).not.toHaveBeenCalled();
  });

  it('recusa imediatamente com 499 quando signal autenticado já chega abortado antes do parsing', async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    const pullSpy = vi.fn();
    const cancelSpy = vi.fn();
    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----b33b1cancel',
        ...AUTH,
      },
      body: new ReadableStream({ pull: pullSpy, cancel: cancelSpy }, { highWaterMark: 0 }),
      duplex: 'half',
      signal: ctrl.signal,
    });

    const res = await POST(req);
    expect(res.status).toBe(499);
    exigirPrivado(res);
    expect(pullSpy).not.toHaveBeenCalled();
    expect(cancelSpy).toHaveBeenCalled();
    expect(extrairMock).not.toHaveBeenCalled();
  });

  it('aborta entre fim da leitura do stream e início do formData() com 499 e 0 chamadas ao extrator', async () => {
    const ctrl = new AbortController();
    const boundary = '----b33b1posleitura';
    const corpo = new TextEncoder().encode(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="aula.txt"\r\nContent-Type: text/plain\r\n\r\nConteúdo fictício\r\n--${boundary}--\r\n`,
    );
    let enviou = false;
    const stream = new ReadableStream(
      {
        pull(controller) {
          if (!enviou) {
            enviou = true;
            controller.enqueue(corpo);
            return;
          }
          ctrl.abort();
          controller.close();
        },
      },
      { highWaterMark: 0 },
    );
    const spyFormData = vi.spyOn(Request.prototype, 'formData');
    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': `multipart/form-data; boundary=${boundary}`,
        ...AUTH,
      },
      body: stream,
      duplex: 'half',
      signal: ctrl.signal,
    });

    const res = await POST(req);
    expect(res.status).toBe(499);
    exigirPrivado(res);
    expect(spyFormData).not.toHaveBeenCalled();
    expect(extrairMock).not.toHaveBeenCalled();
  });

  it('aborta durante formData() pendente ou rejeitado com AbortError sem converter em 400 multipart inválido', async () => {
    // 1) formData rejeita com AbortError (ex: abort propagado ao Request local)
    const ctrl1 = new AbortController();
    vi.spyOn(Request.prototype, 'formData').mockImplementationOnce(async () => {
      ctrl1.abort();
      throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    });
    const req1 = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: AUTH,
      body: criarFormDataArquivo(),
      signal: ctrl1.signal,
    });
    const res1 = await POST(req1);
    expect(res1.status).toBe(499);
    exigirPrivado(res1);
    expect(extrairMock).not.toHaveBeenCalled();

    // 2) Abort dispara enquanto formData() ainda está pendente (desbloqueia imediatamente com 499)
    const ctrl2 = new AbortController();
    vi.spyOn(Request.prototype, 'formData').mockImplementationOnce(
      () => new Promise(() => {
        queueMicrotask(() => ctrl2.abort());
      }),
    );
    const req2 = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: AUTH,
      body: criarFormDataArquivo(),
      signal: ctrl2.signal,
    });
    const res2 = await POST(req2);
    expect(res2.status).toBe(499);
    exigirPrivado(res2);
    expect(extrairMock).not.toHaveBeenCalled();
  });

  it('descarta conclusão quando aborta durante extractTextFromDocument em andamento e retorna 499', async () => {
    const ctrl = new AbortController();
    let resolverExtracao;
    extrairMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolverExtracao = resolve;
          queueMicrotask(() => ctrl.abort());
        }),
    );

    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: AUTH,
      body: criarFormDataArquivo(),
      signal: ctrl.signal,
    });

    const res = await POST(req);
    expect(res.status).toBe(499);
    exigirPrivado(res);
    const body = await res.json();
    expect(body.sucesso).not.toBe(true);
    // Mesmo que a biblioteca interna conclua tardiamente (sem suporte interno a AbortSignal), não há rejeição/200
    resolverExtracao?.({ texto: 'Tardio descartado', nomeArquivo: 'ficticio.txt', tipo: 'txt', totalCaracteres: 17 });
    await Promise.resolve();
  });

  it('preserva fluxo normal autenticado sem abort (aliases, resposta privada e 15 MiB)', async () => {
    extrairMock.mockResolvedValueOnce({
      texto: 'Conteúdo ok',
      nomeArquivo: 'doc.txt',
      tamanhoBytes: 11,
      tipo: 'txt',
      totalCaracteres: 11,
    });
    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: AUTH,
      body: criarFormDataArquivo('documento', 'doc.txt', 'Conteúdo ok'),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    exigirPrivado(res);
    expect((await res.json()).sucesso).toBe(true);
  });
});
