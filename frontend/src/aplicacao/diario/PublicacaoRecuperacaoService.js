import { createHash } from 'node:crypto';
import { caminhoNotasPrivadas, combinarNotasPublicadas } from '@/dominio/diario/notasPublicadas';
import { anoLetivoDaTurma } from '@/dominio/atividades/recuperacaoSemestral';

const erro = (status, mensagem) => Object.assign(new Error(mensagem), { status });
const idValido = id => typeof id === 'string' && id.length > 0 && id.length <= 128 && !/[\s/\\\x00-\x1f]/.test(id);
const notaValida = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 10;
const ausente = n => n == null || n === '';

/** Publicação privada do valor canônico; não altera Diário, acessos ou bimestres. */
export class PublicacaoRecuperacaoService {
  constructor({ store, agora = () => new Date().toISOString() }) { this.store = store; this.agora = agora; }

  async executar(uid, body) {
    if (!idValido(uid)) throw erro(403, 'Identidade inválida.');
    if (!idValido(body?.conjuntoId) || !['previa', 'publicar'].includes(body?.acao)) throw erro(400, 'Pedido de publicação inválido.');
    const confirmar = body.acao === 'publicar';
    if (confirmar && (!Array.isArray(body.selecionados) || !body.selecionados.length
      || body.selecionados.length > 100 || body.selecionados.some(id => !idValido(id))
      || new Set(body.selecionados).size !== body.selecionados.length || !/^[a-f0-9]{64}$/.test(body.hash || ''))) {
      throw erro(400, 'Confira a prévia e selecione os alunos.');
    }
    return this.store.transaction(async tx => {
      const conjunto = await tx.get(`professores/${uid}/conjuntos_recuperacao/${body.conjuntoId}`);
      if (!conjunto || conjunto.professorId !== uid) throw erro(404, 'Conjunto não encontrado.');
      if (!idValido(conjunto.turmaId) || !['1', '2'].includes(String(conjunto.semestre)) || conjunto.estado === 'cancelado') throw erro(409, 'Conjunto indisponível.');
      const diario = await tx.get(`professores/${uid}/turmas/data`);
      const turmas = (diario?.turmas || []).filter(t => t.id === conjunto.turmaId);
      const turma = turmas[0];
      if (turmas.length !== 1 || turma.arquivada || String(anoLetivoDaTurma(turma) ?? 'legado') !== String(conjunto.anoLetivo)) throw erro(409, 'Confira a turma e o ano do conjunto.');
      const ids = conjunto.destinatariosIds;
      if (!Array.isArray(ids) || !ids.length || ids.length > 100 || ids.some(id => !idValido(id)) || new Set(ids).size !== ids.length) throw erro(422, 'Destinatários inválidos.');
      if (confirmar && body.selecionados.some(id => !ids.includes(id))) throw erro(403, 'Aluno fora do conjunto.');
      const semestre = String(conjunto.semestre), campo = `rec${semestre}`;
      const alunos = [], documentos = new Map();
      for (const alunoId of ids) {
        const matriculas = (turma.alunos || []).filter(a => a.id === alunoId);
        if (matriculas.length !== 1) throw erro(409, 'A matrícula dos destinatários mudou.');
        const valor = turma.recuperacao?.[alunoId]?.[campo];
        if (!ausente(valor) && !notaValida(valor)) throw erro(422, 'Há recuperação fora da escala de 0 a 10 no Diário.');
        const path = caminhoNotasPrivadas(uid, turma.id, alunoId);
        const privado = await tx.get(path);
        const legado = privado?.publicacaoCompleta === true ? null : await tx.get(`notasAluno/${uid}_${turma.id}_${alunoId}`);
        const efetivo = combinarNotasPublicadas(legado, privado, alunoId);
        const publicado = efetivo.recuperacao?.[campo];
        const nota = ausente(valor) ? null : valor;
        // Valor publicado inválido permanece visível como divergente na conferência.
        const publicada = ausente(publicado) ? null : publicado;
        const status = nota === null ? 'pendente' : nota === publicada ? 'sem_alteracao' : 'alterada';
        alunos.push({ alunoId, nome: matriculas[0].nome || alunoId, nota, publicada, status });
        documentos.set(alunoId, { path, privado });
      }
      const contexto = { uid, conjuntoId: body.conjuntoId, turmaId: turma.id, turmaNome: turma.nome || turma.id, anoLetivo: String(conjunto.anoLetivo), semestre, versao: conjunto.versao ?? null, alunos };
      const hash = createHash('sha256').update(JSON.stringify(contexto)).digest('hex');
      if (!confirmar) return { ...contexto, uid: undefined, hash };
      const selecionados = alunos.filter(a => body.selecionados.includes(a.alunoId));
      if (selecionados.some(a => a.nota === null)) throw erro(422, 'Há aluno selecionado sem recuperação lançada no Diário.');
      const alterados = selecionados.filter(a => a.status === 'alterada');
      // Repetição após confirmação bem sucedida nunca regrava timestamps.
      if (alterados.length && hash !== body.hash) throw erro(409, 'As notas ou a publicação mudaram. Confira uma nova prévia antes de publicar.');
      for (const aluno of alterados) {
        const { path, privado } = documentos.get(aluno.alunoId);
        tx.set(path, { ...(privado || {}), recuperacao: { ...(privado?.recuperacao || {}), [campo]: aluno.nota }, atualizadoEm: this.agora() });
      }
      return { publicados: alterados.length, semAlteracao: selecionados.length - alterados.length, semestre, resultados: selecionados.map(a => ({ alunoId: a.alunoId, nome: a.nome, nota: a.nota, status: a.status === 'alterada' ? 'publicado' : 'sem_alteracao' })) };
    });
  }
}
