import { NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { getAdminApp } from '@/lib/firebase-admin';
import { lerCorpoJsonLimitado, validarOrigemMutacao, uidDocenteValido } from '@/infraestrutura/formularios/acessoServidor';
import { criarPublicacaoRecuperacaoServidor } from '@/infraestrutura/diario/publicacaoRecuperacaoServidor';

export async function POST(request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    const match = /^Bearer ([^\s]+)$/i.exec(request.headers.get('authorization') || '');
    if (!match) return NextResponse.json({ error: 'Entre na conta docente para publicar.' }, { status: 401, headers });
    let uid;
    try {
      const identidade = await getAuth(getAdminApp()).verifyIdToken(match[1], true);
      uid = identidade.uid;
      if (!uidDocenteValido(uid)) throw new Error();
    } catch {
      return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401, headers });
    }
    validarOrigemMutacao(request);
    const body = await lerCorpoJsonLimitado(request, 32 * 1024);
    const resultado = await criarPublicacaoRecuperacaoServidor().executar(uid, body);
    return NextResponse.json(resultado, { headers });
  } catch (error) {
    const status = [400, 403, 404, 409, 413, 422].includes(error.status) ? error.status : 500;
    return NextResponse.json({ error: status === 500 ? 'Não foi possível publicar a recuperação. Confira novamente antes de tentar.' : error.message }, { status, headers });
  }
}
