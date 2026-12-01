import { NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { getAdminApp } from '@/lib/firebase-admin';

const HOST_CARACTERES_INVALIDOS = /[\s\/\\@?#,]/;
const UID_CARACTERES_INVALIDOS = /[\s\/\\\x00-\x1f\x7f]/;
const EMAIL_SIMPLES = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITE_BYTES_PERFIL_DJANGO = 64 * 1024;
const TIMEOUT_DJANGO_MS = 5000;
const CAMPOS_TEXTO_PERFIL_DJANGO = [
  'nome_completo',
  'escola',
  'disciplina_principal',
  'avatar_url',
  'data_cadastro',
];

export const HEADERS_PRIVADOS_IA = Object.freeze({
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
});

export function respostaJsonPrivadaIA(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: HEADERS_PRIVADOS_IA,
  });
}

function criarErroAuth(status) {
  const err = new Error(status === 503 ? 'AUTH_UNAVAILABLE' : 'UNAUTHORIZED');
  err.status = status;
  return err;
}

function uidCanonicaValida(uid) {
  return (
    typeof uid === 'string' &&
    uid.trim().length > 0 &&
    uid.trim().length <= 128 &&
    !UID_CARACTERES_INVALIDOS.test(uid.trim())
  );
}

function urlCanonicaSemCaminho(urlObj) {
  return (
    (urlObj.protocol === 'http:' || urlObj.protocol === 'https:') &&
    urlObj.username === '' &&
    urlObj.password === '' &&
    urlObj.pathname === '/' &&
    urlObj.search === '' &&
    urlObj.hash === ''
  );
}

/**
 * Compara esquema + host + porta normalizados de Origin contra o Host real válido
 * (com protocolo da URL da requisição) ou URL da requisição quando Host está ausente
 * em transporte sintético. Ignora x-forwarded-host e nega Origin ausente/null/externa.
 */
export function validarOrigemDocenteIA(request) {
  try {
    const originRaw = request?.headers?.get?.('origin');
    if (typeof originRaw !== 'string') return false;
    const originTrim = originRaw.trim();
    if (!originTrim || originTrim === 'null' || originTrim.endsWith('/')) return false;

    const originUrl = new URL(originTrim);
    if (!urlCanonicaSemCaminho(originUrl)) return false;

    const reqUrl = new URL(request.url);
    if (reqUrl.protocol !== 'http:' && reqUrl.protocol !== 'https:') return false;

    const hostRaw = request.headers.get('host');
    if (hostRaw !== null) {
      const host = hostRaw.trim();
      if (!host || HOST_CARACTERES_INVALIDOS.test(host)) return false;
      const hostUrl = new URL(`${reqUrl.protocol}//${host}`);
      if (!urlCanonicaSemCaminho(hostUrl)) return false;
      return originUrl.origin === hostUrl.origin;
    }

    return originUrl.origin === reqUrl.origin;
  } catch {
    return false;
  }
}

async function lerTextoLimitado(resp, maxBytes) {
  const contentLength = Number(resp.headers?.get?.('content-length'));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    await resp.body?.cancel?.().catch(() => {});
    throw criarErroAuth(503);
  }

  const reader = resp.body?.getReader?.();
  if (reader) {
    const partes = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = value instanceof Uint8Array ? value : Buffer.from(value);
        total += chunk.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw criarErroAuth(503);
        }
        partes.push(chunk);
      }
      return Buffer.concat(partes, total).toString('utf8');
    } finally {
      reader.releaseLock();
    }
  }

  if (typeof resp.text === 'function') {
    const texto = await resp.text();
    if (Buffer.byteLength(texto, 'utf8') > maxBytes) {
      throw criarErroAuth(503);
    }
    return texto;
  }

  throw criarErroAuth(503);
}

function validarPerfilDjangoProfessor(dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    return null;
  }
  if (!Number.isSafeInteger(dados.id) || dados.id <= 0) {
    return null;
  }
  const email = typeof dados.email === 'string' ? dados.email.trim() : '';
  if (!email || email.length > 254 || !EMAIL_SIMPLES.test(email)) {
    return null;
  }
  for (const campo of CAMPOS_TEXTO_PERFIL_DJANGO) {
    const valor = dados[campo];
    if (valor !== undefined && valor !== null && typeof valor !== 'string') {
      return null;
    }
  }
  const idStr = String(dados.id);
  return {
    tipo: 'professor',
    uid: idStr,
    id: dados.id,
    conta: `django:${idStr}`,
    email,
    provedorAuth: 'django',
  };
}

function normalizarIdentidadeSaida(usuario, provedorEsperado) {
  if (!usuario || typeof usuario !== 'object' || usuario.tipo !== 'professor') {
    return null;
  }
  if (usuario.provedorAuth !== provedorEsperado) {
    return null;
  }
  if (!uidCanonicaValida(usuario.uid)) {
    return null;
  }
  const uid = usuario.uid.trim();
  if (provedorEsperado === 'django') {
    const idNum = Number(uid);
    if (!Number.isSafeInteger(idNum) || idNum <= 0 || String(idNum) !== uid) {
      return null;
    }
    const email = typeof usuario.email === 'string' ? usuario.email.trim() : '';
    if (!email || email.length > 254 || !EMAIL_SIMPLES.test(email)) {
      return null;
    }
    return {
      tipo: 'professor',
      uid,
      id: idNum,
      conta: `django:${uid}`,
      email,
      provedorAuth: 'django',
    };
  }

  return {
    tipo: 'professor',
    uid,
    conta: `firebase:${uid}`,
    email: typeof usuario.email === 'string' ? usuario.email.trim() : '',
    provedorAuth: 'firebase',
  };
}

export function criarAutenticadorDocenteIA({
  verificadorFirebase,
  verificadorDjango,
  urlDjangoBase = process.env.DJANGO_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
} = {}) {
  const verificarFirebasePadrao = async (token) => {
    const decoded = await getAuth(getAdminApp()).verifyIdToken(token, true);
    if (!uidCanonicaValida(decoded?.uid)) {
      throw criarErroAuth(401);
    }
    const uid = decoded.uid.trim();
    return {
      tipo: 'professor',
      uid,
      conta: `firebase:${uid}`,
      email: typeof decoded.email === 'string' ? decoded.email.trim() : '',
      provedorAuth: 'firebase',
    };
  };

  const verificarDjangoPadrao = async (token) => {
    let endpointPerfil;
    try {
      const baseParsed = new URL(String(urlDjangoBase).replace(/\/+$/, ''));
      if (baseParsed.protocol !== 'http:' && baseParsed.protocol !== 'https:') {
        throw new Error('INVALID_BASE');
      }
      endpointPerfil = `${baseParsed.origin}${baseParsed.pathname.replace(/\/+$/, '')}/api/v1/auth/perfil/`;
    } catch {
      throw criarErroAuth(503);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_DJANGO_MS);

    try {
      const resp = await fetch(endpointPerfil, {
        method: 'GET',
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/json',
        },
        redirect: 'error',
        signal: controller.signal,
      });

      if (resp.status === 401 || resp.status === 403) {
        throw criarErroAuth(401);
      }

      if (resp.status !== 200) {
        throw criarErroAuth(503);
      }

      const texto = await lerTextoLimitado(resp, LIMITE_BYTES_PERFIL_DJANGO);
      let dados;
      try {
        dados = JSON.parse(texto);
      } catch {
        throw criarErroAuth(503);
      }

      const identidade = validarPerfilDjangoProfessor(dados);
      if (!identidade) {
        throw criarErroAuth(401);
      }

      return identidade;
    } catch (err) {
      if (err?.status === 401 || err?.status === 503) {
        throw err;
      }
      throw criarErroAuth(503);
    } finally {
      clearTimeout(timeout);
    }
  };

  const verificarFirebase = verificadorFirebase || verificarFirebasePadrao;
  const verificarDjango = verificadorDjango || verificarDjangoPadrao;

  return async function autenticarDocenteIA(request) {
    if (!validarOrigemDocenteIA(request)) {
      return {
        autenticado: false,
        status: 403,
        resposta: respostaJsonPrivadaIA(
          { error: 'ORIGIN_FORBIDDEN', erro: 'Origem não autorizada.' },
          403
        ),
      };
    }

    const authHeader = request.headers.get('authorization');
    const match = typeof authHeader === 'string'
      ? /^Bearer ([^\s\x00-\x1f\x7f]+)$/i.exec(authHeader.trim())
      : null;
    const token = match ? match[1] : null;

    if (!token || token.length > 8192) {
      return {
        autenticado: false,
        status: 401,
        resposta: respostaJsonPrivadaIA(
          { error: 'UNAUTHORIZED', erro: 'Autenticação docente obrigatória.' },
          401
        ),
      };
    }

    const provedorHint = (request.headers.get('x-user-ai-auth-provider') || 'firebase')
      .toLowerCase()
      .trim();

    if (provedorHint !== 'firebase' && provedorHint !== 'django') {
      return {
        autenticado: false,
        status: 401,
        resposta: respostaJsonPrivadaIA(
          { error: 'UNAUTHORIZED', erro: 'Provedor de autenticação inválido.' },
          401
        ),
      };
    }

    try {
      const bruto = provedorHint === 'firebase'
        ? await verificarFirebase(token)
        : await verificarDjango(token);
      const usuario = normalizarIdentidadeSaida(bruto, provedorHint);
      if (!usuario) {
        throw criarErroAuth(401);
      }

      return {
        autenticado: true,
        usuario,
      };
    } catch (err) {
      const status = err?.status === 503 ? 503 : 401;
      const erro = status === 503
        ? 'Serviço de autenticação temporariamente indisponível.'
        : 'Sessão docente inválida ou expirada.';

      return {
        autenticado: false,
        status,
        resposta: respostaJsonPrivadaIA(
          { error: status === 503 ? 'AUTH_UNAVAILABLE' : 'UNAUTHORIZED', erro },
          status
        ),
      };
    }
  };
}

export const autenticarDocenteIA = criarAutenticadorDocenteIA();
