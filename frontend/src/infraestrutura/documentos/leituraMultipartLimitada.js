export const LIMITE_CORPO_MULTIPART_BYTES = 16 * 1024 * 1024; // 16 MiB
export const LIMITE_ARQUIVO_DOCUMENTO_BYTES = 15 * 1024 * 1024; // 15 MiB

function criarErroMultipart(codigo, status, mensagem) {
  const err = new Error(mensagem);
  err.codigo = codigo;
  err.status = status;
  return err;
}

export function criarErroAbortoUpload() {
  return criarErroMultipart('REQUEST_ABORTED', 499, 'Upload cancelado.');
}

export function ehErroAborto(err, signal) {
  return Boolean(
    signal?.aborted ||
      err?.codigo === 'REQUEST_ABORTED' ||
      err?.name === 'AbortError',
  );
}

/**
 * Executa uma operação assíncrona respeitando `AbortSignal` antes, durante e após
 * a resolução, evitando rejeições não tratadas quando o trabalho interno não aceita AbortSignal.
 */
export async function executarComAborto(signal, iniciar) {
  if (signal?.aborted) {
    throw criarErroAbortoUpload();
  }

  const promessa = Promise.resolve().then(iniciar);
  if (!signal) {
    return promessa;
  }

  let listenerAbort = null;
  const abortPromise = new Promise((_, reject) => {
    listenerAbort = () => reject(criarErroAbortoUpload());
    signal.addEventListener('abort', listenerAbort, { once: true });
  });

  // Evita unhandledRejection se a operação subjacente rejeitar depois do cancelamento.
  promessa.catch(() => {});

  try {
    const resultado = await Promise.race([promessa, abortPromise]);
    if (signal.aborted) {
      throw criarErroAbortoUpload();
    }
    return resultado;
  } finally {
    if (listenerAbort) {
      signal.removeEventListener('abort', listenerAbort);
    }
  }
}

function interpretarContentLength(req) {
  const bruto = req.headers?.get?.('content-length');
  if (bruto === null || bruto === undefined || String(bruto).trim() === '') {
    return null;
  }
  const parsed = Number(String(bruto).trim());
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

function concatenarChunks(partes, totalBytes) {
  if (totalBytes === 0) return new Uint8Array(0);
  const saida = new Uint8Array(totalBytes);
  let offset = 0;
  for (const parte of partes) {
    saida.set(parte, offset);
    offset += parte.byteLength;
  }
  partes.length = 0;
  return saida;
}

/**
 * Lê o corpo HTTP multipart respeitando um orçamento real de bytes antes do formData().
 * Content-Length acima do limite causa recusa antecipada; quando ausente ou menor
 * que o real, a contagem efetiva de bytes do stream interrompe e cancela ao exceder.
 * Propaga AbortSignal durante leitura de stream e parsing multipart.
 */
export async function lerFormDataLimitado(
  req,
  { limiteBytes = LIMITE_CORPO_MULTIPART_BYTES } = {},
) {
  if (!req) {
    throw criarErroMultipart('MULTIPART_INVALIDO', 400, 'Requisição inválida.');
  }

  if (req.signal?.aborted) {
    await req.body?.cancel?.().catch(() => {});
    throw criarErroAbortoUpload();
  }

  const contentLength = interpretarContentLength(req);
  if (contentLength !== null && contentLength > limiteBytes) {
    await req.body?.cancel?.().catch(() => {});
    throw criarErroMultipart(
      'PAYLOAD_TOO_LARGE',
      413,
      'O envio excede o limite máximo permitido de 16 MiB.',
    );
  }

  let corpoBytes;
  const reader = req.body?.getReader?.();

  if (reader) {
    const partes = [];
    let total = 0;
    let listenerAbort = null;

    const abortPromise = req.signal
      ? new Promise((_, reject) => {
          listenerAbort = () => {
            void reader.cancel().catch(() => {});
            reject(criarErroAbortoUpload());
          };
          if (req.signal.aborted) {
            listenerAbort();
          } else {
            req.signal.addEventListener('abort', listenerAbort, { once: true });
          }
        })
      : null;

    try {
      for (;;) {
        const passo = abortPromise
          ? await Promise.race([reader.read(), abortPromise])
          : await reader.read();

        if (req.signal?.aborted) {
          void reader.cancel().catch(() => {});
          throw criarErroAbortoUpload();
        }

        const { done, value } = passo;
        if (done) break;

        const chunk =
          value instanceof Uint8Array
            ? value
            : value instanceof ArrayBuffer
              ? new Uint8Array(value)
              : Buffer.from(value || '');

        total += chunk.byteLength;
        if (total > limiteBytes) {
          partes.length = 0;
          await reader.cancel().catch(() => {});
          throw criarErroMultipart(
            'PAYLOAD_TOO_LARGE',
            413,
            'O envio excede o limite máximo permitido de 16 MiB.',
          );
        }

        partes.push(chunk);
      }

      corpoBytes = concatenarChunks(partes, total);
    } finally {
      if (listenerAbort && req.signal) {
        req.signal.removeEventListener('abort', listenerAbort);
      }
      try {
        reader.releaseLock();
      } catch {
        // Leitor já encerrado/cancelado.
      }
    }
  } else {
    const ab = await executarComAborto(req.signal, () => req.arrayBuffer());
    if (ab.byteLength > limiteBytes) {
      throw criarErroMultipart(
        'PAYLOAD_TOO_LARGE',
        413,
        'O envio excede o limite máximo permitido de 16 MiB.',
      );
    }
    corpoBytes = new Uint8Array(ab);
  }

  if (req.signal?.aborted) {
    throw criarErroAbortoUpload();
  }

  try {
    const reqLocal = new Request('http://localhost/upload-interno', {
      method: 'POST',
      headers: { 'content-type': req.headers?.get?.('content-type') || '' },
      body: corpoBytes,
      signal: req.signal,
    });
    const formData = await executarComAborto(req.signal, () => reqLocal.formData());
    if (req.signal?.aborted) {
      throw criarErroAbortoUpload();
    }
    return formData;
  } catch (err) {
    if (ehErroAborto(err, req.signal)) {
      throw criarErroAbortoUpload();
    }
    throw criarErroMultipart(
      'MULTIPART_INVALIDO',
      400,
      'Conteúdo multipart inválido ou corrompido.',
    );
  }
}
