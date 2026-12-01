import { gerarLoginAluno, gerarLoginDoisNomes, gerarLoginKey } from '@/utils/diario/loginAluno';

/** Candidatos do próprio roster: nunca enumera a identidade global. */
export async function chavesLegadasDoAluno(aluno) {
  if (!aluno?.nome || !aluno.dataNascimento) return [];
  const data = String(aluno.dataNascimento);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  const datas = new Set([data, ...(iso ? [iso[3] + iso[2]] : [])]);
  const logins = [...datas].flatMap(dn => [gerarLoginAluno(aluno.nome, dn), gerarLoginDoisNomes(aluno.nome, dn)]);
  return [...new Set(await Promise.all(logins.filter(Boolean).map(gerarLoginKey)))];
}
