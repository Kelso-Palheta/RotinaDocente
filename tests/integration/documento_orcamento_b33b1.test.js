import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';

const verificarFirebase = vi.hoisted(() =>
  vi.fn(async (token, checkRevoked) => {
    if (token === 'token-doc' && checkRevoked === true) {
      return { uid: 'prof-doc-b33b1', email: 'doc@escola.test' };
    }
    throw new Error('INVALID_TOKEN');
  }),
);
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: verificarFirebase }) }));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({ verifyIdToken: verificarFirebase }),
}));

import { POST } from '@/app/api/adaptacoes/extrair-documento/route';

const xlsx = createRequire(new URL('../../frontend/package.json', import.meta.url))('xlsx');

const ORIGEM = 'http://localhost:3000';
const AUTH = { origin: ORIGEM, host: 'localhost:3000', authorization: 'Bearer token-doc' };
const MIB = 1024 * 1024;
const LIMITE_CORPO = 16 * MIB;
const LIMITE_ARQUIVO = 15 * MIB;

function exigirPrivado(res) {
  const cc = res.headers.get('cache-control') || '';
  expect(cc).toContain('private');
  expect(cc).toContain('no-store');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
}

function criarDocxSintetico(texto) {
  const xml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${texto}</w:t></w:r></w:p></w:body></w:document>`;
  const container = xlsx.CFB.utils.cfb_new();
  xlsx.CFB.utils.cfb_add(container, 'word/document.xml', Buffer.from(xml, 'utf8'));
  return new Uint8Array(xlsx.CFB.write(container, { type: 'buffer', fileType: 'zip' }));
}

function montarCorpoMultipartExacto({ campo = 'file', filename = 'nota.txt', tipo = 'text/plain', textoArquivo = 'Conteudo sintetico', tamanhoTotalAlvo }) {
  const boundary = '----B33b1ExactBoundary';
  const enc = new TextEncoder();
  const parte1 = enc.encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="${campo}"; filename="${filename}"\r\nContent-Type: ${tipo}\r\n\r\n${textoArquivo}\r\n` +
      `--${boundary}\r\nContent-Disposition: form-data; name="preenchimento"\r\n\r\n`,
  );
  const sufixo = enc.encode(`\r\n--${boundary}--\r\n`);
  const falta = tamanhoTotalAlvo - parte1.byteLength - sufixo.byteLength;
  if (falta < 0) throw new Error('tamanhoTotalAlvo menor que cabeçalhos multipart');
  return { boundary, parte1, tamanhoPreenchimento: falta, sufixo };
}

function criarStreamPorBlocos({ partesIniciais = [], preenchimentoBytes = 0, sufixo = new Uint8Array(0), blocoBytes = MIB }) {
  let estado = 0; // 0 = partesIniciais, 1 = preenchimento, 2 = sufixo, 3 = done
  let offsetParte = 0;
  let restPreenchimento = preenchimentoBytes;
  let pullCount = 0;
  let cancelado = false;

  const stream = new ReadableStream(
    {
      pull(controller) {
        pullCount += 1;
        if (estado === 0) {
          if (partesIniciais.length === 0 || offsetParte >= partesIniciais.byteLength) {
            estado = 1;
          } else {
            const fim = Math.min(offsetParte + blocoBytes, partesIniciais.byteLength);
            controller.enqueue(partesIniciais.subarray(offsetParte, fim));
            offsetParte = fim;
            if (offsetParte >= partesIniciais.byteLength) estado = 1;
            return;
          }
        }
        if (estado === 1) {
          if (restPreenchimento <= 0) {
            estado = 2;
          } else {
            const tam = Math.min(blocoBytes, restPreenchimento);
            const bloco = new Uint8Array(tam);
            bloco.fill(0x61); // 'a'
            restPreenchimento -= tam;
            controller.enqueue(bloco);
            if (restPreenchimento <= 0) estado = 2;
            return;
          }
        }
        if (estado === 2) {
          if (sufixo.byteLength > 0) {
            controller.enqueue(sufixo);
          }
          estado = 3;
          controller.close();
        }
      },
      cancel() {
        cancelado = true;
      },
    },
    { highWaterMark: 0 },
  );

  return { stream, getPullCount: () => pullCount, isCancelado: () => cancelado };
}

function criarStreamGigante(totalChunks, tamanhoChunk = MIB) {
  let chunksEnviados = 0;
  let cancelado = false;
  const stream = new ReadableStream(
    {
      pull(controller) {
        if (chunksEnviados >= totalChunks) {
          controller.close();
          return;
        }
        chunksEnviados += 1;
        const buf = new Uint8Array(tamanhoChunk);
        buf.fill(0x78);
        controller.enqueue(buf);
      },
      cancel() {
        cancelado = true;
      },
    },
    { highWaterMark: 0 },
  );
  return { stream, getChunksEnviados: () => chunksEnviados, isCancelado: () => cancelado };
}

describe('IA-03 B3.3b1 — orçamento real de corpo multipart (16 MiB) e arquivo (15 MiB)', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('recusa 401 sem consumir nenhum chunk de stream acima do limite', async () => {
    const { stream, getChunksEnviados } = criarStreamGigante(20, MIB);
    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----b33b1',
        origin: ORIGEM,
        host: 'localhost:3000',
      },
      body: stream,
      duplex: 'half',
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    exigirPrivado(res);
    expect(getChunksEnviados()).toBe(0);
  });

  it('aceita exatamente 16 MiB de corpo HTTP com arquivo sob 15 MiB e retorna 200 privado', async () => {
    const { boundary, parte1, tamanhoPreenchimento, sufixo } = montarCorpoMultipartExacto({
      campo: 'file',
      filename: 'exato.txt',
      textoArquivo: 'Texto exatamente no limite de 16 MiB.',
      tamanhoTotalAlvo: LIMITE_CORPO,
    });
    const { stream, isCancelado } = criarStreamPorBlocos({
      partesIniciais: parte1,
      preenchimentoBytes: tamanhoPreenchimento,
      sufixo,
      blocoBytes: 2 * MIB,
    });

    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': `multipart/form-data; boundary=${boundary}`,
        ...AUTH,
      },
      body: stream,
      duplex: 'half',
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    exigirPrivado(res);
    const json = await res.json();
    expect(json.sucesso).toBe(true);
    expect(json.texto).toBe('Texto exatamente no limite de 16 MiB.');
    expect(isCancelado()).toBe(false);
  });

  it('recusa imediatamente com 413 via Content-Length > 16 MiB sem ler chunks', async () => {
    const { stream, getChunksEnviados, isCancelado } = criarStreamGigante(20, MIB);
    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----b33b1',
        'content-length': String(LIMITE_CORPO + 1),
        ...AUTH,
      },
      body: stream,
      duplex: 'half',
    });

    const res = await POST(req);
    expect(res.status).toBe(413);
    exigirPrivado(res);
    expect(getChunksEnviados()).toBe(0);
    expect(isCancelado()).toBe(true);
  });

  it('conta bytes no stream quando Content-Length está ausente: cancela em 16 MiB + 1 sem puxar chunks restantes', async () => {
    // 16 chunks de 1 MiB (= 16 MiB) + chunk #17 de 1 byte (= 16 MiB + 1) + chunks #18..#25 nunca puxados
    let chunksPuxados = 0;
    let cancelado = false;
    const stream = new ReadableStream(
      {
        pull(controller) {
          chunksPuxados += 1;
          if (chunksPuxados <= 16) {
            controller.enqueue(new Uint8Array(MIB));
            return;
          }
          if (chunksPuxados === 17) {
            controller.enqueue(new Uint8Array([0x78])); // +1 byte excede 16 MiB
            return;
          }
          if (chunksPuxados <= 25) {
            controller.enqueue(new Uint8Array(MIB));
            return;
          }
          controller.close();
        },
        cancel() {
          cancelado = true;
        },
      },
      { highWaterMark: 0 },
    );

    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----b33b1',
        ...AUTH,
      },
      body: stream,
      duplex: 'half',
    });

    const res = await POST(req);
    expect(res.status).toBe(413);
    exigirPrivado(res);
    expect(cancelado).toBe(true);
    expect(chunksPuxados).toBe(17);
  });

  it('ignora Content-Length mentiroso pequeno e barra corpo real > 16 MiB no stream (413)', async () => {
    const { stream, getChunksEnviados, isCancelado } = criarStreamGigante(25, MIB);
    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----b33b1',
        'content-length': '128',
        ...AUTH,
      },
      body: stream,
      duplex: 'half',
    });

    const res = await POST(req);
    expect(res.status).toBe(413);
    exigirPrivado(res);
    expect(isCancelado()).toBe(true);
    expect(getChunksEnviados()).toBe(17);
  });

  it('interrompe stream e cancela leitor quando request.signal aborta', async () => {
    const abortController = new AbortController();
    let chunks = 0;
    let cancelado = false;
    const stream = new ReadableStream(
      {
        pull(controller) {
          chunks += 1;
          if (chunks === 1) {
            controller.enqueue(new Uint8Array(1024));
            return;
          }
          abortController.abort();
          return new Promise(() => {});
        },
        cancel() {
          cancelado = true;
        },
      },
      { highWaterMark: 0 },
    );

    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----b33b1',
        ...AUTH,
      },
      body: stream,
      duplex: 'half',
      signal: abortController.signal,
    });

    const res = await POST(req);
    expect([499, 400, 422]).toContain(res.status);
    exigirPrivado(res);
    expect(cancelado).toBe(true);
  });

  it('recusa arquivo acima de 15 MiB mesmo dentro de envelope <= 16 MiB antes de chamar extração', async () => {
    const conteudoGrande = new Uint8Array(LIMITE_ARQUIVO + 1);
    conteudoGrande.fill(0x41);
    const fd = new FormData();
    fd.append('file', new File([conteudoGrande], 'gigante.txt', { type: 'text/plain' }));

    const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
      method: 'POST',
      headers: AUTH,
      body: fd,
    });

    const res = await POST(req);
    expect(res.status).toBe(413);
    exigirPrivado(res);
    const json = await res.json();
    expect(json.error).toMatch(/15\s*(MB|MiB)/i);
  });

  it('aceita aliases file, arquivo e documento mantendo contrato de resposta', async () => {
    for (const campo of ['file', 'arquivo', 'documento']) {
      const fd = new FormData();
      fd.append(campo, new File([`Texto via ${campo}`], `${campo}.txt`, { type: 'text/plain' }));
      const req = new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
        method: 'POST',
        headers: AUTH,
        body: fd,
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      exigirPrivado(res);
      const json = await res.json();
      expect(json).toMatchObject({
        sucesso: true,
        nomeArquivo: `${campo}.txt`,
        tipo: 'txt',
        texto: `Texto via ${campo}`,
      });
    }
  });

  it('mantém 400 para content-type não multipart e ausência de arquivo', async () => {
    const rJson = await POST(
      new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...AUTH },
        body: '{}',
      }),
    );
    expect(rJson.status).toBe(400);
    exigirPrivado(rJson);
    expect((await rJson.json()).error).toMatch(/multipart\/form-data/i);

    const rSemArquivo = await POST(
      new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
        method: 'POST',
        headers: AUTH,
        body: new FormData(),
      }),
    );
    expect(rSemArquivo.status).toBe(400);
    exigirPrivado(rSemArquivo);
    expect((await rSemArquivo.json()).error).toMatch(/Nenhum arquivo enviado/i);
  });

  it('PDF no servidor falha controladamente orientando navegador, sem OCR nem fetch externo', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const fd = new FormData();
    fd.append('file', new File(['%PDF-1.4\n'], 'prova.pdf', { type: 'application/pdf' }));

    const res = await POST(
      new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
        method: 'POST',
        headers: AUTH,
        body: fd,
      }),
    );

    expect(res.status).toBe(422);
    exigirPrivado(res);
    const json = await res.json();
    expect(json.error).toMatch(/navegador/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('extrai DOCX sintético em memória pelo parser real sem dados reais', async () => {
    const docxBytes = criarDocxSintetico('Questao sintetica de matematica basica');
    const fd = new FormData();
    fd.append(
      'file',
      new File([docxBytes], 'sintetico.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
    );

    const res = await POST(
      new Request(`${ORIGEM}/api/adaptacoes/extrair-documento`, {
        method: 'POST',
        headers: AUTH,
        body: fd,
      }),
    );

    expect(res.status).toBe(200);
    exigirPrivado(res);
    const json = await res.json();
    expect(json).toMatchObject({
      sucesso: true,
      tipo: 'docx',
      nomeArquivo: 'sintetico.docx',
      texto: 'Questao sintetica de matematica basica',
    });
  });
});
