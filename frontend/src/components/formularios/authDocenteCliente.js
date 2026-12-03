'use client';
import { auth } from '@/lib/firebase';
import { api } from '@/lib/api-client';

export async function obterHeadersDocente(user) {
  const uid = user?.uid;
  if (!uid) throw new Error('Entre novamente com sua conta docente.');
  if (user?.isDjango) {
    const access = api.getTokens()?.access;
    if (!access) throw new Error('Sessão Django expirada. Entre novamente.');
    return {
      Authorization: `Bearer ${access}`,
      'x-user-ai-auth-provider': 'django',
    };
  }
  if (auth?.currentUser?.uid !== uid) {
    throw new Error('Entre novamente com sua conta docente.');
  }
  const token = await auth.currentUser.getIdToken();
  return { Authorization: `Bearer ${token}` };
}
