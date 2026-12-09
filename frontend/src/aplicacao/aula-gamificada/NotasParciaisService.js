import { createHash } from 'node:crypto';
import { codigoSala, falha, hashRequisicao, idRequisicao } from '@/dominio/aula-gamificada/comum';
import { gerarRelatorioSala } from '@/dominio/aula-gamificada/avaliacao';
import { anoLetivoTurma } from '@/dominio/diario/evolucao';

const requisicaoPath = (uid, id) => `aulaGamificadaDocentes/${uid}/requisicoes/${id}`;
const ordenar = valor => Array.isArray(valor) ? valor.map(ordenar)
  : valor && typeof valor === 'object' ? Object.fromEntries(Object.keys(valor).sort().map(k => [k, ordenar(valor[k])])) : valor;
const digest = valor => createHash('sha256').update(JSON.stringify(ordenar(valor))).digest('hex');
const idsOrdenados = ids => [...ids].map(String).sort();

export async function carregarDiarioParcial(service, uid, reader = service.store) {
  for (const path of [`professores/${uid}/turmas/data`, `users/${uid}/turmas/data`, `professores/${uid}`]) {
    const diario = await reader.get(path);
    if (Array.isArray(diario?.turmas)) return { diario, diarioPath: path };
  }
  throw falha(404, 'Diário de turmas não encontrado.');
}

/** Confere o destino real; recibos históricos não substituem a célula atual. */
export function conferirEnvioParcial(sala, aluno, diario, colunaPorTurma = {}) {
  if (!aluno.concluida || !Number.isFinite(aluno.notaFinal)) return { situacao: 'pendente' };
  const bimestre = String(sala.avaliacao.bimestre), valorMaximo = Number(sala.avaliacao.valorMaximo);
  if (!['1', '2', '3', '4'].includes(bimestre) || !Number.isFinite(valorMaximo) || valorMaximo <= 0) throw falha(422, 'Período ou escala da avaliação inválidos.');
  const turma = diario.turmas.find(t => String(t.id) === String(aluno.turmaId));
  if (!turma || turma.arquivada || !(turma.alunos || []).some(a => String(a.id) === String(aluno.alunoId))) throw falha(422, 'Matrícula atual não encontrada no Diário.');
  if (String(anoLetivoTurma(turma) || 'legado') !== String(sala.avaliacao.anoLetivo || 'legado')) throw falha(422, 'Ano letivo incompatível com a avaliação congelada.');
  if (aluno.notaFinal < 0 || aluno.notaFinal > valorMaximo) throw falha(422, 'Nota fora da escala da avaliação.');
  const bData = turma.bimestres?.[bimestre] || { atividades: [], notas: {} };
  const cfg = colunaPorTurma[aluno.turmaId] || sala.avaliacao.colunaPorTurma?.[aluno.turmaId] || {};
  const atvId = String(cfg.atvId || `ag_${sala.codigo}_${aluno.turmaId}`);
  const colunas = (bData.atividades || []).filter(a => String(a.id) === atvId), coluna = colunas[0];
  if (colunas.length > 1 || (cfg.atvId && !coluna)) throw falha(422, 'A coluna selecionada não existe ou está duplicada no Diário.');
  if (coluna && Number(coluna.max ?? coluna.notaMaxima) !== valorMaximo) throw falha(422, 'Escala incompatível com a coluna selecionada.');
  const atual = bData.notas?.[aluno.alunoId]?.[atvId];
  if (atual !== undefined && atual !== null && atual !== '' && (typeof atual !== 'number' || !Number.isFinite(atual) || atual < 0 || atual > valorMaximo)) throw falha(422, 'Nota existente inválida. Revise o Diário.');
  const notaAtual = typeof atual === 'number' ? atual : null;
  return { situacao: coluna && notaAtual === aluno.notaFinal ? 'sem_alteracao' : notaAtual === null ? 'novo' : 'revisado',
    notaAtual, atvId, colunaNome: coluna?.nome || coluna?.titulo || cfg.nomeColuna || sala.avaliacao.tituloAtividade };
}

/** Lote explícito de conclusões individuais. Não modifica o ciclo global da aplicação. */
export async function sincronizarNotasParciais(service, ator, codigo, body) {
  const uid = service.docente(ator);
  codigoSala(codigo);
  const requestId = idRequisicao(body.requestId);
  const dryRun = body.dryRun === true;
  if (body.zerarAusentes === true || body.reconciliarAusentes === true || body.publicarPortal === true) {
    throw falha(422, 'O envio parcial preserva pendentes e não publica no Portal.');
  }
  const entradaHash = digest(body);
  const reciboPath = requisicaoPath(uid, hashRequisicao('sync_parcial', uid, codigo, requestId));
  return service.store.transaction(async tx => {
    const recibo = !dryRun ? await tx.get(reciboPath) : null;
    if (recibo) {
      if (recibo.entradaHash !== entradaHash) throw falha(409, 'Requisição já utilizada com outro lote. Gere uma nova prévia.');
      return structuredClone(recibo.resposta);
    }
    const { sala, conteudos, participantes, respostas, avalDoc } = await service.carregarDadosRelatorio(codigo, tx);
    if (sala.professorId !== uid) throw falha(403, 'Esta sala pertence a outro professor.');
    if (sala.modoAplicacao !== 'remota' || sala.finalidade !== 'avaliativa' || !sala.avaliacao) {
      throw falha(422, 'O envio parcial exige uma aplicação remota avaliativa.');
    }
    if (sala.fase === 'encerrada' || sala.arquivada || avalDoc.finalizada === true) {
      throw falha(409, 'Use o envio integral para aplicações encerradas.');
    }
    if (Number(body.expectedRevision) !== Number(sala.revision)) throw falha(409, 'A sala mudou. Gere uma nova prévia.');
    const previaId = dryRun ? hashRequisicao('prev_parcial', uid, codigo, requestId) : body.previaId;
    if (typeof previaId !== 'string' || !/^[a-f0-9]{16}$/.test(previaId)) throw falha(409, 'Gere uma prévia antes de confirmar o lote.');
    const previaPath = requisicaoPath(uid, `prev_parcial_${previaId}`);
    const registrada = await tx.get(previaPath);
    if (!dryRun && (!registrada || registrada.codigo !== codigo || registrada.professorId !== uid)) throw falha(409, 'Prévia inválida. Gere uma nova prévia.');

    const relatorio = gerarRelatorioSala({ sala, conteudos, participantes, respostas,
      revisoesPorParticipante: avalDoc.revisoesPorParticipante || {}, auditoria: avalDoc.auditoria || [], zerarAusentes: false });
    const elegiveis = relatorio.alunos.filter(a => a.concluida && Number.isFinite(a.notaFinal));
    const ids = body.participanteIds === undefined && dryRun ? elegiveis.map(a => a.participanteId) : body.participanteIds;
    if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length) {
      throw falha(dryRun ? 422 : 409, 'Selecione pelo menos uma entrega concluída válida.');
    }
    const participanteIds = idsOrdenados(ids);
    if (!dryRun && digest(participanteIds) !== digest(registrada.previa.participanteIds)) throw falha(409, 'A seleção diverge da prévia. Gere uma nova prévia.');
    const selecionados = participanteIds.map(id => elegiveis.find(a => a.participanteId === id));
    if (selecionados.some(a => !a)) throw falha(dryRun ? 422 : 409, 'O lote contém uma entrega pendente ou sem nota corrigida.');
    const turmaIds = body.turmaIds === undefined ? idsOrdenados(sala.turmaIds || []) : Array.isArray(body.turmaIds) ? idsOrdenados(body.turmaIds) : [];
    if (!turmaIds.length || new Set(turmaIds).size !== turmaIds.length || turmaIds.some(id => !(sala.turmaIds || []).map(String).includes(id)) || selecionados.some(a => !turmaIds.includes(String(a.turmaId)))) {
      throw falha(422, 'Selecione somente turmas e alunos desta aplicação.');
    }
    const parametros = { participanteIds, turmaIds, colunaPorTurma: body.colunaPorTurma || {} };
    if (!dryRun && digest(parametros) !== registrada.parametrosHash) throw falha(409, 'O destino diverge da prévia. Gere uma nova prévia.');

    const { diario, diarioPath } = await carregarDiarioParcial(service, uid, tx);
    const snapshotHash = digest({ diarioPath, diario, sala: { revision: sala.revision, fase: sala.fase, prazoEmMs: sala.prazoEmMs, avaliacao: sala.avaliacao },
      conteudos, participantes: participanteIds.map(id => participantes.find(p => p.id === id)), alunos: selecionados,
      respostas: respostas.filter(r => participanteIds.includes(r.participanteId)).sort((a, b) => String(a.id).localeCompare(String(b.id))) });
    if (!dryRun && (registrada.snapshotHash !== snapshotHash || Number(body.diarioRevisionEsperada) !== Number(diario.revision || 0))) {
      throw falha(409, 'O lote ou o Diário mudou desde a prévia. Gere uma nova prévia.');
    }

    const bimestre = String(sala.avaliacao.bimestre);
    const valorMaximo = Number(sala.avaliacao.valorMaximo);
    if (!['1', '2', '3', '4'].includes(bimestre) || !Number.isFinite(valorMaximo) || valorMaximo <= 0) throw falha(422, 'Período ou escala da avaliação inválidos.');
    const turmas = structuredClone(diario.turmas);
    const linhasDetalhadas = [], conflitos = [], alteracoes = [];
    for (const a of selecionados) {
      const estado = conferirEnvioParcial({ ...sala, codigo }, a, diario, body.colunaPorTurma || {});
      const turma = turmas.find(t => String(t.id) === String(a.turmaId));
      const bData = turma.bimestres?.[bimestre] || { atividades: [], notas: {} };
      const { atvId, colunaNome, notaAtual } = estado;
      const coluna = (bData.atividades || []).find(atv => String(atv.id) === atvId);
      const conflito = typeof notaAtual === 'number' && notaAtual !== a.notaFinal;
      if (conflito) conflitos.push({ turmaId: a.turmaId, alunoId: a.alunoId, atvId, notaExistente: notaAtual, notaNova: a.notaFinal });
      linhasDetalhadas.push({ turmaId: a.turmaId, turmaNome: turma.nome || a.turmaId, alunoId: a.alunoId, alunoNome: a.nome, atvId, colunaNome,
        participanteId: a.participanteId, acao: estado.situacao === 'sem_alteracao' ? 'sem_alteracao' : estado.situacao === 'novo' ? 'lancar' : 'substituir', situacao: estado.situacao, valorMaximoColuna: valorMaximo, notaAtual: typeof notaAtual === 'number' ? notaAtual : null, notaNova: a.notaFinal, conflito });
      if (estado.situacao === 'sem_alteracao') continue;
      alteracoes.push({ participanteId: a.participanteId, turmaId: a.turmaId, alunoId: a.alunoId, bimestre, atvId });
      turma.bimestres = { ...(turma.bimestres || {}), [bimestre]: { ...bData,
        atividades: coluna ? bData.atividades : [...(bData.atividades || []), { id: atvId, nome: colunaNome, max: valorMaximo }],
        notas: { ...(bData.notas || {}), [a.alunoId]: { ...(bData.notas?.[a.alunoId] || {}), [atvId]: a.notaFinal } } } };
    }
    const previa = { parcial: true, previaId, participanteIds, salaRevision: sala.revision, diarioRevision: Number(diario.revision) || 0,
      bimestre, valorMaximo, linhasDetalhadas, alteracoes, conflitos, pendencias: [], semAlteracoes: alteracoes.length === 0 };
    if (dryRun) {
      if (registrada && (registrada.snapshotHash !== snapshotHash || registrada.parametrosHash !== digest(parametros))) throw falha(409, 'Requisição de prévia já utilizada. Gere uma nova prévia.');
      if (!registrada && alteracoes.length) tx.set(previaPath, { tipo: 'prev_parcial', professorId: uid, codigo, snapshotHash, parametrosHash: digest(parametros), previa, criadoEmMs: service.agora() });
      return { previa };
    }
    if (!alteracoes.length) {
      const pendencias = (avalDoc.sincronizacaoParcial?.pendentesRevisao || []).filter(participanteId => {
        const aluno = relatorio.alunos.find(a => a.participanteId === participanteId);
        if (!aluno) return true;
        try { return conferirEnvioParcial({ ...sala, codigo }, aluno, diario).situacao !== 'sem_alteracao'; }
        catch { return true; }
      }).map(participanteId => ({ tipo: 'revisao_parcial_pendente', participanteId }));
      return { parcial: true, sincronizadas: 0, alteracoes: [], pendencias, semAlteracoes: true };
    }
    if (conflitos.length && body.confirmarSobrescrita !== true) throw falha(409, 'Existem notas diferentes. Confirme a sobrescrita da prévia.');
    // Leitura de entregas antes de qualquer escrita: Firestore exige reads-before-writes.
    const entregas = [];
    const alterados = selecionados.filter(a => alteracoes.some(x => x.participanteId === a.participanteId));
    for (const a of alterados) {
      const id = `ag_${codigo}_${a.turmaId}_${a.alunoId}`;
      entregas.push({ a, id, anterior: await tx.get(`entregas/${id}`) });
    }
    const agora = service.agora();
    tx.set(diarioPath, { ...diario, turmas, revision: (Number(diario.revision) || 0) + 1, lastUpdated: agora });
    for (const { a, id, anterior } of entregas) {
      tx.set(`entregas/${id}`, { ...(anterior || {}), id, activityId: `ag_${codigo}_${a.turmaId}`, professorId: uid, turmaId: a.turmaId, alunoId: a.alunoId,
        bimestre: sala.avaliacao.bimestre, origem: 'aula_gamificada', salaCodigo: codigo, status: a.versaoRevisao > 0 ? 'revisado' : 'corrigido',
        notaFinal: a.notaCalculada ?? a.notaFinal, notaRevisada: a.notaRevisada ?? null, justificativaRevisao: a.justificativaRevisao ?? null,
        aproveitamento: a.aproveitamento, situacao: a.situacao, versaoAvaliacao: sala.revision, concluidaEmMs: a.concluidaEmMs, atualizadoEmMs: agora });
    }
    const porParticipante = { ...(avalDoc.sincronizacaoParcial?.porParticipante || {}) };
    for (const a of alterados) porParticipante[a.participanteId] = {
      notaEnviada: a.notaFinal, versaoRevisao: a.versaoRevisao, concluidaEmMs: a.concluidaEmMs, sincronizadaEmMs: agora,
    };
    const pendentesAnteriores = avalDoc.sincronizacaoParcial?.pendentesRevisao || [];
    const pendentesRevisao = pendentesAnteriores.filter(id => !alterados.some(a => a.participanteId === id));
    const pendencias = pendentesRevisao.map(participanteId => ({ tipo: 'revisao_parcial_pendente', participanteId }));
    const sincronizacao = { status: 'parcial', sincronizadas: alteracoes.length, participanteIds, porParticipante, pendentesRevisao, sincronizadaEmMs: agora, pendencias };
    tx.set(`aulaGamificadaSalas/${codigo}/avaliacao/estado`, {
      ...avalDoc, sincronizacaoParcial: sincronizacao, atualizadoEmMs: agora,
      ...(avalDoc.pendenciasAtualizacao ? { pendenciasAtualizacao: {
        ...avalDoc.pendenciasAtualizacao,
        // Uma pendência sem vínculo com revisões parciais pertence a outro fluxo.
        diarioPendente: pendentesRevisao.length > 0 || Boolean(avalDoc.pendenciasAtualizacao.diarioPendente && !pendentesAnteriores.length),
      } } : {}),
    });
    const resposta = { parcial: true, sincronizadas: alteracoes.length, alteracoes, pendencias, sincronizacao };
    tx.set(reciboPath, { tipo: 'sync_parcial', entradaHash, resposta, criadoEmMs: agora });
    return resposta;
  });
}
