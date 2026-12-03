import { getAuth } from 'firebase-admin/auth';
import { getAdminApp } from '@/lib/firebase-admin';
import { getSessionFromRequest } from '@/lib/aluno/session';
import { criarAutenticadorDocenteIA } from '@/infraestrutura/ai/acessoDocenteIA';
import { falhaFormulario, idEstavelValido, LIMITE_CORPO_HTTP_BYTES } from '@/dominio/formularios/estados';

const UID_INVALIDO = /[\s\/\\\x00-\x1f\x7f]/;
const LOGIN_KEY_HEX = /^[a-f0-9]{64}$/;

export function uidDocenteValido(uid) {
  return typeof uid === 'string' && uid.length > 0 && uid.length <= 128 && !UID_INVALIDO.test(uid);
}

export function criarAcessoFormularios({
  obterAuth = () => getAuth(getAdminApp()),
  lerSessao = getSessionFromRequest,
  verificarDjango = null,
} = {}) {
  const autenticarDjango = verificarDjango
    ? criarAutenticadorDocenteIA({ verificadorDjango: verificarDjango })
    : null;

  async function autenticar(request) {
    const authorization = request.headers.get('authorization');
    if (authorization !== null) {
      const provedor = (request.headers.get('x-user-ai-auth-provider') || 'firebase').toLowerCase().trim();
      if (provedor === 'django') {
        const authDjango = autenticarDjango || criarAutenticadorDocenteIA();
        const headersDjango = new Headers(request.headers);
        if (!headersDjango.get('origin')) {
          headersDjango.set('origin', new URL(request.url).origin);
        }
        const res = await authDjango({ headers: headersDjango, url: request.url });
        if (!res?.autenticado || !uidDocenteValido(res.usuario?.uid)) {
          throw falhaFormulario(res?.status === 503 ? 503 : 401, 'Sessão docente inválida ou expirada.');
        }
        return { tipo: 'professor', uid: res.usuario.uid, provedorAuth: 'django' };
      }

      const match = /^Bearer ([^\s]+)$/i.exec(authorization);
      if (!match) throw falhaFormulario(401, 'Sessão docente inválida.');
      try {
        const token = await obterAuth().verifyIdToken(match[1], true);
        if (!uidDocenteValido(token?.uid)) throw falhaFormulario(401, 'Sessão docente inválida.');
        return { tipo: 'professor', uid: token.uid, provedorAuth: 'firebase' };
      } catch {
        throw falhaFormulario(401, 'Sessão docente inválida ou expirada.');
      }
    }

    try {
      const sessao = await lerSessao(request);
      if (!sessao || !LOGIN_KEY_HEX.test(sessao.loginKey || '')) {
        throw falhaFormulario(401, 'Entre no Portal do Aluno para acessar este formulário.');
      }
      return { tipo: 'aluno', loginKey: sessao.loginKey };
    } catch {
      throw falhaFormulario(401, 'Entre no Portal do Aluno para acessar este formulário.');
    }
  }

  return { autenticar };
}

export const autenticarCentralFormularios = criarAcessoFormularios().autenticar;

export function validarOrigemMutacao(request) {
  const origin = request.headers.get('origin');
  if (!origin || origin === 'null') {
    throw falhaFormulario(403, 'Origem não autorizada.');
  }
  let urlReq;
  let urlOrigin;
  try {
    urlReq = new URL(request.url);
    urlOrigin = new URL(origin);
  } catch {
    throw falhaFormulario(403, 'Origem não autorizada.');
  }
  const hostHeader = request.headers.get('host');
  const hostEsperado = hostHeader && !/[\s\/\\@?#,]/i.test(hostHeader) ? hostHeader.toLowerCase() : urlReq.host.toLowerCase();
  if (urlOrigin.protocol !== urlReq.protocol || urlOrigin.host.toLowerCase() !== hostEsperado) {
    throw falhaFormulario(403, 'Origem não autorizada.');
  }
}

export async function lerCorpoJsonLimitado(request, limiteBytes = LIMITE_CORPO_HTTP_BYTES) {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > limiteBytes) {
    throw falhaFormulario(413, 'Corpo da requisição excede o limite permitido.');
  }
  const reader = request.body?.getReader?.();
  if (!reader) throw falhaFormulario(400, 'Corpo da requisição ausente.');
  let total = 0;
  const partes = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > limiteBytes) {
        await reader.cancel();
        throw falhaFormulario(413, 'Corpo da requisição excede o limite permitido.');
      }
      partes.push(value);
    }
    const bruto = Buffer.concat(partes, total).toString('utf8');
    const parsed = JSON.parse(bruto);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw falhaFormulario(400, 'JSON inválido.');
    }
    return parsed;
  } catch (e) {
    if (e?.publica) throw e;
    throw falhaFormulario(400, 'JSON inválido.');
  } finally {
    reader.releaseLock();
  }
}

export async function lerTurmasDocente(db, ownerUid, ler = (ref) => ref.get()) {
  const uid = idEstavelValido(ownerUid, 'Identificador docente');
  const candidatos = [
    `professores/${uid}/turmas/data`,
    `users/${uid}/turmas/data`,
    `professores/${uid}`,
  ];
  for (const path of candidatos) {
    const snap = await ler(db.doc(path));
    if (snap.exists && Array.isArray(snap.data()?.turmas)) {
      return snap.data().turmas;
    }
  }
  return [];
}
