import { projetarBimestresAluno } from './notasIndividuais';

/** Identidade estrutural: UID e par turma/aluno, sem inferir dono por prefixo. */
export function caminhoNotasPrivadas(uid, turmaId, alunoId) {
  if (![uid, turmaId, alunoId].every(id => typeof id === 'string' && id.length > 0 && id.length <= 128 && !/[\/\\\x00-\x1f]/.test(id))) {
    throw new Error('Contexto das notas inválido.');
  }
  const bytes = new TextEncoder().encode(JSON.stringify([turmaId, alunoId]));
  const chave = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `professores/${uid}/notasAluno/v2_${chave}`;
}

/** Recortes privados prevalecem; registro anual dispensa o histórico legado. */
export function combinarNotasPublicadas(legado, privado, alunoId) {
  const base = privado?.publicacaoCompleta === true ? {} : legado || {};
  if (!legado && !privado) return {};
  return {
    ...base,
    ...privado,
    bimestres: projetarBimestresAluno({ ...(privado?.bimestresCompletos === true ? {} : base.bimestres), ...privado?.bimestres }, alunoId),
    recuperacao: { ...base.recuperacao, ...privado?.recuperacao },
  };
}
