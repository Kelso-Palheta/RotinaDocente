import { db } from './firebase';
import { doc, getDoc, setDoc, collection, getDocs, serverTimestamp, query, where } from '@/infraestrutura/consumo/firestoreCliente';
import { registrarAcessoAluno, limparAcessosAlunos } from '@/infraestrutura/alunos/registroCliente';
import { chavesLegadasDoAluno } from '@/dominio/alunos/candidatosLegados';

export async function getAtividadePublica(activityId) {
  const snap = await getDoc(doc(db, 'atividades', activityId));
  if (!snap.exists()) return null;
  const data = { ...snap.data(), id: snap.id };
  delete data.gabarito;
  if (Array.isArray(data.questoes)) {
    data.questoes = data.questoes.map(({ gabarito: _g, rubrica: _r, ...rest }) => rest);
  }
  return data;
}

export async function submitEntrega({ activityId, alunoId, turmaId, bimestre, respostas, respostaTexto }) {
  const entregaId = `${activityId}_${alunoId}`;
  const ref = doc(db, 'entregas', entregaId);
  const atvSnap = await getDoc(doc(db, 'atividades', activityId));
  const professorId = atvSnap.exists() ? atvSnap.data().professorId : null;
  const payload = {
    activityId, alunoId, turmaId, bimestre,
    ...(professorId ? { professorId } : {}),
    ...(respostas != null ? { respostas } : {}),
    ...(respostaTexto != null ? { respostaTexto } : {}),
    status: 'entregue', submittedAt: serverTimestamp()
  };
  Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);
  await setDoc(ref, payload);
  return entregaId;
}

export async function getEntrega(activityId, alunoId) {
  const entregaId = `${activityId}_${alunoId}`;
  const snap = await getDoc(doc(db, 'entregas', entregaId));
  return snap.exists() ? { ...snap.data(), id: snap.id } : null;
}

/**
 * Valida login do aluno e retorna dados + todos os vínculos com professores.
 * Estrutura:
 *   alunoLogin/{hash} → { nome, login }
 *   alunoLogin/{hash}/vinculos/{professorUid} → { professorUid, turmaId, nomeProfessor, modulo }
 */
export async function validarLoginAluno(login) {
  const response = await fetch('/api/aluno/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ login }) });
  if (response.status === 404) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível validar o acesso.');
  return data.aluno;
}

export async function vincularAlunoProfessor({ professorUid, turmaId, alunoId, modulo }) {
  const acesso = await registrarAcessoAluno(professorUid, { turmaId, alunoId, modulo });
  return acesso.loginKey;
}

export async function getRedacaoAluno(professorUid, loginKey) {
  const snap = await getDoc(doc(db, 'professores', professorUid, 'correcoes', loginKey));
  if (!snap.exists()) return null;
  return { ...snap.data(), id: snap.id };
}

/** Compatibilidade: acesso de aluno exige contexto explícito e sessão do Portal. */
export async function getNotasAluno(recordId, contexto) {
  const dados = typeof recordId === 'object' ? recordId : contexto;
  if (!dados?.professorUid || !dados.turmaId || !dados.alunoId) throw new Error('Abra o boletim pelo Portal do Aluno.');
  const query = new URLSearchParams({ professorUid: dados.professorUid, turmaId: dados.turmaId, alunoId: dados.alunoId });
  const response = await fetch(`/api/aluno/boletim?${query}`, { cache: 'no-store', credentials: 'same-origin' });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Não foi possível carregar o boletim.');
  return body.notas;
}

export async function getAtividadesDoAluno(professorUid, turmaId) {
  const q = query(
    collection(db, 'atividades'),
    where('professorId', '==', professorUid),
    where('turmaIds', 'array-contains', turmaId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => {
    const data = { ...d.data(), id: d.id };
    delete data.gabarito;
    if (Array.isArray(data.questoes)) {
      data.questoes = data.questoes.map(({ gabarito: _g, rubrica: _r, ...rest }) => rest);
    }
    return data;
  });
}

export async function getEntregasDoAluno(alunoId) {
  const q = query(collection(db, 'entregas'), where('alunoId', '==', alunoId));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ ...d.data(), id: d.id }));
}



export async function limparVinculosOrfaos(professorUid, _turmasAtivas, alunosRemovidos = []) {
  const chaves = [...new Set((await Promise.all(alunosRemovidos.map(chavesLegadasDoAluno))).flat())];
  return limparAcessosAlunos(professorUid, chaves);
}

export async function limparTodosVinculosOrfaos(professorUid) {
  return limparAcessosAlunos(professorUid);
}
