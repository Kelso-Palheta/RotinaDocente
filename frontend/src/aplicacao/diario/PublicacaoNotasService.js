import { RegistroAcessoAlunoService } from '@/aplicacao/alunos/RegistroAcessoAlunoService';
import { caminhoNotasPrivadas } from '@/dominio/diario/notasPublicadas';
import {
  origemPublicacao,
  planejarPublicacao,
} from '@/dominio/diario/publicacaoIncremental';
import { dadosIguais } from '@/dominio/diario/comparacao';

const idValido = (id) =>
  typeof id === 'string' &&
  id.length > 0 &&
  id.length <= 128 &&
  !/[\/\\\x00-\x1f]/.test(id);
const erro = (status, mensagem) =>
  Object.assign(new Error(mensagem), { status });
export class PublicacaoNotasService {
  constructor({ store, agora = () => new Date().toISOString() }) {
    this.store = store;
    this.agora = agora;
  }
  validar(uid, body) {
    if (!idValido(uid)) throw erro(403, 'Identidade inválida.');
    if (!body || !Array.isArray(body.turmas) || !body.turmas.length)
      throw erro(400, 'Escolha a turma para publicar.');
    if (JSON.stringify(body).length > 5 * 1024 * 1024)
      throw erro(413, 'Dados excessivos. Publique uma turma de cada vez.');
    const periodo = body.periodo === 'ano' ? 'ano' : String(body.periodo);
    if (!['ano', '1', '2', '3', '4'].includes(periodo))
      throw erro(400, 'Período inválido.');
    if (body.todasTurmas === true && body.turmaId !== null)
      throw erro(
        400,
        'Todas as turmas exige escopo explícito, sem turma individual.',
      );
    if (
      body.todasTurmas !== true &&
      (!idValido(body.turmaId) ||
        body.turmas.length !== 1 ||
        body.turmas[0].id !== body.turmaId)
    )
      throw erro(400, 'Escopo da turma inconsistente. Reabra a publicação.');
    const ids = new Set(),
      tarefas = [];
    for (const turma of body.turmas) {
      if (
        !idValido(turma?.id) ||
        ids.has(turma.id) ||
        !Array.isArray(turma.alunos)
      )
        throw erro(400, 'Turma inválida ou duplicada.');
      ids.add(turma.id);
      const alunos = new Set();
      for (const aluno of turma.alunos) {
        if (!idValido(aluno?.id) || alunos.has(aluno.id))
          throw erro(400, 'Aluno inválido ou duplicado.');
        alunos.add(aluno.id);
        tarefas.push({ turma, aluno });
      }
    }
    if (tarefas.length > 1000)
      throw erro(413, 'Selecione no máximo1000 alunos por publicação.');
    if (body.alvos !== undefined && body.alvos !== null) {
      if (
        !Array.isArray(body.alvos) ||
        body.alvos.some(
          (a) =>
            !tarefas.some(
              (t) => t.turma.id === a?.turmaId && t.aluno.id === a?.alunoId,
            ),
        ) ||
        new Set(body.alvos.map((a) => JSON.stringify([a.turmaId, a.alunoId])))
          .size !== body.alvos.length
      )
        throw erro(400, 'Alvos inválidos.');
      return {
        periodo,
        tarefas: tarefas.filter((t) =>
          body.alvos.some(
            (a) => a.turmaId === t.turma.id && a.alunoId === t.aluno.id,
          ),
        ),
      };
    }
    return { periodo, tarefas };
  }
  async publicar(uid, body) {
    const { periodo, tarefas } = this.validar(uid, body);
    const resultados = [];
    // Resultado individual e concorrência limitada, mantendo retry explícito de falhas.
    for (let i = 0; i < tarefas.length; i += 10) {
      const lote = await Promise.all(
        tarefas.slice(i, i + 10).map(async ({ turma, aluno }) => {
          try {
            const status = await this.publicarAluno(
              uid,
              turma,
              aluno.id,
              periodo,
            );
            return {
              turmaId: turma.id,
              alunoId: aluno.id,
              nome: aluno.nome,
              status,
            };
          } catch (e) {
            const mensagem =
              e.status === 409
                ? 'O Diário mudou ou o acesso exige revisão. Atualize e confira antes de publicar.'
                : e.status === 422
                  ? 'Há notas ou critérios inválidos. Confira o Diário.'
                  : 'Não foi possível publicar este aluno. Confira a turma salva e tente novamente.';
            return {
              turmaId: turma.id,
              alunoId: aluno.id,
              nome: aluno.nome,
              status: 'error',
              error: mensagem,
            };
          }
        }),
      );
      resultados.push(...lote);
    }
    return {
      total: resultados.filter((r) => r.status === 'ok').length,
      semAlteracao: resultados.filter((r) => r.status === 'sem_alteracao')
        .length,
      erros: resultados.filter((r) => r.status === 'error').length,
      semData: resultados.filter((r) => r.status === 'semData').length,
      alunosSemData: resultados
        .filter((r) => r.status === 'semData')
        .map((r) => ({ nome: r.nome, turma: r.turmaId })),
      errosDetails: resultados
        .filter((r) => r.status === 'error')
        .map((r) => r.error),
      resultados,
    };
  }
  publicarAluno(uid, exibida, alunoId, periodo) {
    return this.store.transaction(async (tx) => {
      const diario = await tx.get(`professores/${uid}/turmas/data`);
      const turmas = diario?.turmas?.filter((t) => t.id === exibida.id) || [];
      if (turmas.length !== 1 || turmas[0].arquivada)
        throw erro(409, 'Turma indisponível.');
      const turma = turmas[0],
        alunos = turma.alunos?.filter((a) => a.id === alunoId) || [];
      if (
        alunos.length !== 1 ||
        new Set(turma.alunos.map((a) => a.id)).size !== turma.alunos.length
      )
        throw erro(409, 'Matrícula mudou.');
      if (
        !dadosIguais(
          origemPublicacao(turma, alunoId, periodo),
          origemPublicacao(exibida, alunoId, periodo),
        )
      )
        throw erro(409, 'Fonte mudou.');
      const aluno = alunos[0];
      if (!aluno.dataNascimento) return 'semData';
      const path = caminhoNotasPrivadas(uid, turma.id, alunoId),
        privado = await tx.get(path);
      const legado =
        privado?.publicacaoCompleta === true
          ? null
          : await tx.get(`notasAluno/${uid}_${turma.id}_${alunoId}`);
      const plano = planejarPublicacao({
        turma,
        alunoId,
        periodo,
        privado,
        legado,
        agora: this.agora(),
      });
      if (!plano.mudou) return 'sem_alteracao';
      // Registro reutilizado sem transação aninhada; writes ficam adiados até concluir os reads.
      const writes = [];
      const contextoTx = {
        get: (p) => tx.get(p),
        set: (p, d) => writes.push([p, d]),
      };
      const registro = new RegistroAcessoAlunoService(
        { transaction: (fn) => fn(contextoTx) },
        { agora: this.agora },
      );
      await registro.registrar(uid, {
        turmaId: turma.id,
        alunoId,
        modulo: 'diario',
        preservarContexto: true,
      });
      for (const [p, d] of writes) tx.set(p, d);
      tx.set(path, plano.documento);
      return 'ok';
    });
  }
}
