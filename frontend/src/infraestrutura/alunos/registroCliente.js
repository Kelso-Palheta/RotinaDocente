import * as firebase from '@/lib/firebase';

async function executar(uid, acao, contexto) {
  const atual = () => firebase.auth?.currentUser?.uid === uid;
  if (!uid || !atual()) throw new Error('Sessão alterada. Entre novamente na sua conta.');
  const token = await firebase.auth.currentUser.getIdToken();
  if (!atual()) throw new Error('Sessão alterada. Entre novamente na sua conta.');
  const response = await fetch('/api/alunos/acessos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    cache: 'no-store',
    body: JSON.stringify({ ...contexto, acao }),
  });
  const data = await response.json();
  if (!atual()) throw new Error('Sessão alterada. Entre novamente na sua conta.');
  if (!response.ok) throw new Error(data.error || 'Não foi possível confirmar o acesso do aluno.');
  return data;
}
export const resolverAcessoAluno = (uid, contexto) => executar(uid, 'resolver', contexto);
export const registrarAcessoAluno = (uid, contexto) => executar(uid, 'registrar', contexto);
export const listarAcessosAlunos = (uid, turmaId) => executar(uid, 'listar', { turmaId });
export async function limparAcessosAlunos(uid, loginKeys = []) {
  let removidos = 0;
  for (let i = 0; i < Math.max(1, loginKeys.length); i += 200) {
    let resultado;
    let cursor;
    do {
      resultado = await executar(uid, 'limpar', { loginKeys: loginKeys.slice(i, i + 200), ...(cursor ? { cursor } : {}) });
      removidos += resultado.removidos;
      cursor = resultado.cursor;
    } while (resultado.continuar);
  }
  return { removidos };
}
