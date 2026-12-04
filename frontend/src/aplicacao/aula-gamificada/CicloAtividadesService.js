import { validarAplicacao, salaIndividual } from '@/dominio/aula-gamificada/aplicacaoAtividade';
import { validarConfiguracaoAvaliacao } from '@/dominio/aula-gamificada/avaliacao';
import { codigoSala, falha, hashRequisicao, idRequisicao, inteiroFaixa, segmento, textoObrigatorio } from '@/dominio/aula-gamificada/comum';
import { obterModalidade, regraPontuacao, validarFormatoParticipacao, validarTipoModalidade } from '@/dominio/aula-gamificada/modalidades';
import {
  inicializarTabuleiroEstado,
  montarConteudo,
  montarRoster,
  validarEquipes,
  validarExperienciaSala,
} from '@/dominio/aula-gamificada/sala';
import { consolidarNatacao } from '@/dominio/aula-gamificada/corrida';
import { executarComResponsavelConsumo, executarSemResponsavelAluno } from '@/infraestrutura/consumo/contextoServidor';

function equipesPadraoTabuleiro(roster = []) {
  const azul = { id: 'eq_azul', nome: 'Equipe Azul', cor: 'azul', participanteIds: [] };
  const verde = { id: 'eq_verde', nome: 'Equipe Verde', cor: 'verde', participanteIds: [] };
  roster.forEach((p, idx) => { (idx % 2 === 0 ? azul : verde).participanteIds.push(p.id); });
  return [azul, verde].filter(eq => eq.participanteIds.length > 0).map(eq => {
    const rep = roster.find(r => r.id === eq.participanteIds[0]);
    return rep ? { ...eq, representanteParticipanteId: rep.id, representanteAlunoId: rep.alunoId } : eq;
  });
}
const pathSala = codigo => `aulaGamificadaSalas/${codigo}`;
const pathParticipante = (codigo, id) => `${pathSala(codigo)}/participantes/${id}`;
export async function entrarRemoto(service, ator, codigo) {
  return service.store.transaction(async tx => {
    const sala = await tx.get(pathSala(codigo));
    if (!sala) throw falha(404, 'Sala não encontrada.');
    const {
      participanteId,
      participante
    } = await service.autorizarAluno(ator, sala, tx, { propagarConsumo: false });
    return executarComResponsavelConsumo(sala.professorId, async () => {
      const atual = participante.entrouEmMs == null ? {
        ...participante,
        entrouEmMs: service.agora(),
        rodadaRemota: 1,
        revisionRemota: 0
      } : participante;
      const estado = await service.projetarRemoto(sala, ator, atual, tx);
      if (atual !== participante && !sala.arquivada && sala.fase !== 'encerrada' && service.agora() < sala.prazoEmMs) tx.set(pathParticipante(codigo, participanteId), atual);
      return {
        estado
      };
    });
  });
}
export async function avancarRemoto(service, ator, codigo, body) {
  codigoSala(codigo);
  const rodada = inteiroFaixa(body.rodada, 'rodada', {
    min: 1,
    max: 999
  });
  const requestId = idRequisicao(body.requestId);
  return service.store.transaction(async tx => {
    const sala = await tx.get(pathSala(codigo));
    if (!sala) throw falha(404, 'Sala não encontrada.');
    const {
      participanteId,
      participante
    } = await service.autorizarAluno(ator, sala, tx, { propagarConsumo: false });
    return executarComResponsavelConsumo(sala.professorId, async () => {
      if (sala.modoAplicacao !== 'remota') throw falha(409, 'Esta atividade é conduzida pelo professor.');
      const reciboPath = `${pathParticipante(codigo, participanteId)}/avancos/${hashRequisicao(requestId)}`;
      const anterior = await tx.get(reciboPath);
      if (anterior) return {
        estado: await service.projetarRemoto(sala, ator, participante, tx)
      };
      const individual = salaIndividual(sala, participante, service.agora());
      if (individual.fase !== 'pergunta' || !participante.entrouEmMs || individual.rodada !== rodada) throw falha(409, 'Esta etapa não está aberta.');
      const resposta = await tx.get(`${pathSala(codigo)}/respostas/${rodada}_${participanteId}`);
      if (!resposta || (sala.modalidade === 'memoria' ? !resposta.completo : sala.modalidade === 'herois' ? resposta.ultimoRecibo?.podeTentarNovamente : !resposta.resposta)) throw falha(409, 'Conclua a resposta desta etapa antes de avançar.');
      const ultima = rodada === sala.totalRodadas;
      const atual = {
        ...participante,
        rodadaRemota: ultima ? rodada : rodada + 1,
        revisionRemota: (participante.revisionRemota || 0) + 1,
        ...(ultima ? {
          concluidaEmMs: service.agora()
        } : {})
      };
      const estado = await service.projetarRemoto(sala, ator, atual, tx);
      tx.set(pathParticipante(codigo, participanteId), atual);
      tx.set(reciboPath, {
        requestId,
        rodada,
        criadoEmMs: service.agora()
      });
      return {
        estado
      };
    });
  });
}
export async function atividadesAluno(service, ator, contexto = {}) {
  if (ator?.tipo !== 'aluno') throw falha(403, 'Entre com a conta de estudante.');
  const loginKey = segmento(String(ator.loginKey ?? ''), {
    campo: 'login do aluno',
    max: 200
  });
  const vinculos = await service.store.list(`alunoLogin/${loginKey}/vinculos`);
  const atividades = [];
  for (const v of vinculos.filter(v => v.revogado !== true && v.professorUid && v.alunoId && v.turmaId && (!contexto.professorUid || contexto.professorUid === v.professorUid))) {
    const salas = await executarSemResponsavelAluno(() =>
      Array.isArray(contexto.codigos)
        ? Promise.all(contexto.codigos.map(c => service.store.get(pathSala(codigoSala(c))))).then(lista => lista.filter(s => s && s.professorId === v.professorUid))
        : service.store.list('aulaGamificadaSalas', [['professorId', '==', v.professorUid]]),
    );
    for (const sala of salas.filter(s => s.finalidade === 'avaliativa' && s.turmaIds?.map(String).includes(String(v.turmaId)))) {
      // A lista não substitui a autorização atual de turma/roster/vínculo.
      let acesso;
      try {
        acesso = await executarSemResponsavelAluno(() =>
          service.autorizarAluno(ator, sala, service.store, { propagarConsumo: false }),
        );
      } catch (e) {
        if (e.status === 403) continue;
        throw e;
      }
      const p = acesso.participante;
      const publicado = await executarComResponsavelConsumo(sala.professorId, () =>
        service.store.get(`aulaGamificadaPortal/${p.alunoId}/avaliacoes/${sala.codigo}`),
      );
      const resultadoPublicado = publicado && publicado.professorId === sala.professorId && String(publicado.turmaId) === String(p.turmaId) ? publicado : null;
      const concluida = p.concluidaEmMs != null || sala.modoAplicacao !== 'remota' && sala.fase === 'encerrada' && p.entrouEmMs != null;
      if (sala.arquivada && p.entrouEmMs == null && !resultadoPublicado) continue;
      const categoria = concluida || resultadoPublicado ? 'realizadas' : sala.arquivada || sala.fase === 'encerrada' || sala.prazoEmMs && service.agora() >= sala.prazoEmMs ? 'encerradas' : 'pendentes';
      atividades.push({
        id: `ag_${sala.codigo}_${p.turmaId}`,
        origem: 'aula_gamificada',
        ...(sala.arquivada === true ? { arquivada: true } : {}),
        salaCodigo: sala.codigo,
        titulo: sala.avaliacao?.tituloAtividade || sala.titulo,
        disciplina: sala.avaliacao?.disciplina || '',
        bimestre: sala.avaliacao?.bimestre,
        modoAplicacao: sala.modoAplicacao || 'ao_vivo',
        categoria,
        emAndamento: p.entrouEmMs != null,
        ...(sala.prazoEmMs ? {
          dataEntrega: new Date(sala.prazoEmMs).toISOString()
        } : {}),
        resultadoPublicado: Boolean(resultadoPublicado),
        criadoEmMs: sala.criadoEmMs || 0
      });
    }
  }
  return {
    atividades: atividades.sort((a, b) => b.criadoEmMs - a.criadoEmMs)
  };
}
export async function gerirSala(service, ator, codigo, body, reiniciar) {
  const uid = service.docente(ator);
  codigoSala(codigo);
  if (body.confirmar !== true) throw falha(422, 'Confirme a operação. O histórico e as notas serão preservados.');
  const requestId = idRequisicao(body.requestId);
  const chave = hashRequisicao(reiniciar ? 'reiniciar' : 'arquivar', uid, codigo, requestId);
  const reqPath = `aulaGamificadaDocentes/${uid}/requisicoes/${chave}`;
  return service.store.transaction(async tx => {
    const anterior = await tx.get(reqPath);
    if (anterior) return anterior.resposta;
    const origem = await tx.get(pathSala(codigo));
    if (!origem) throw falha(404, 'Sala não encontrada.');
    if (origem.professorId !== uid) throw falha(403, 'Esta sala pertence a outro professor.');
    if (reiniciar && origem.reiniciadaComo) throw falha(409, 'Esta sala já foi reiniciada. Abra a aplicação mais recente.');
    if (origem.modalidade === 'acerte_perde') {
      const respostas = await tx.list(`${pathSala(codigo)}/respostas`);
      if (respostas.some(r => r.resposta?.texto != null && !r.correcaoManual)) {
        throw falha(409, 'Corrija as respostas abertas antes de arquivar ou reiniciar. O histórico continuará disponível para revisão.');
      }
    }
    const agora = service.agora();
    let nova = null,
      participantes = [],
      conteudos = [];
    if (reiniciar) {
      const aplicacao = validarAplicacao({
        ...origem,
        prazoEmMs: body.prazoEmMs ?? origem.prazoEmMs
      }, agora);
      const turmas = await service.turmas(uid, tx);
      const atuais = new Set(turmas.filter(t => !t.arquivada).flatMap(t => (t.alunos || []).map(a => service.idParticipante(String(t.id), String(a.id)))));
      participantes = await tx.list(`${pathSala(codigo)}/participantes`);
      if (participantes.some(p => !atuais.has(p.id))) throw falha(409, 'A matrícula da turma mudou. Crie uma sala com a turma atual.');
      for (let i = 0; i < origem.totalRodadas; i++) {
        const c = await tx.get(`${pathSala(codigo)}/conteudos/${i}`);
        if (!c) throw falha(503, 'Conteúdo da sala indisponível.');
        conteudos.push(c);
      }
      const novoCodigo = codigoSala(service.gerarCodigo());
      if (await tx.get(pathSala(novoCodigo))) throw falha(409, 'Código já utilizado. Tente novamente.');
      // Lista explícita: não copiar snapshots publicados, sincronização, rodadas ou experiências acumuladas.
      nova = Object.fromEntries(['professorId', 'titulo', 'modalidade', 'experiencia', 'formatoParticipacao', 'modoRespostaGrupo', 'finalidade', 'turmaIds', 'questaoIds', 'roster', 'tempoSegundos', 'totalRodadas', 'equipes', 'trechosNatacao', 'desafioFinal', 'semCronometro', 'regraPontuacao', 'schemaVersion', 'plano'].filter(k => origem[k] !== undefined).map(k => [k, structuredClone(origem[k])]));
      Object.assign(nova, aplicacao, {
        codigo: novoCodigo,
        origemCodigo: codigo,
        fase: 'espera',
        rodada: 1,
        revision: 1,
        encerraEmMs: null,
        revelado: false,
        criadoEmMs: agora,
        atualizadoEmMs: agora
      });
      if (nova.modoAplicacao === 'remota') nova.rodadasAbertas = nova.totalRodadas;
      if (origem.avaliacao) nova.avaliacao = {
        ...structuredClone(origem.avaliacao),
        colunaPorTurma: {}
      };
      if (nova.modalidade === 'tabuleiro') nova.tabuleiroEstado = inicializarTabuleiroEstado(nova.equipes);
      if (nova.modalidade === 'natacao') nova.natacaoEstado = consolidarNatacao({
        participantes,
        equipes: nova.equipes,
        formatoParticipacao: nova.formatoParticipacao,
        modoRespostaGrupo: nova.modoRespostaGrupo,
        rodada: 0,
        trechos: nova.trechosNatacao
      });
    }
    const arquivada = {
      ...origem,
      ...(nova ? {
        reiniciadaComo: nova.codigo
      } : {}),
      arquivada: true,
      fase: 'encerrada',
      revelado: false,
      revision: origem.revision + 1,
      encerradaEmMs: origem.encerradaEmMs ?? agora,
      arquivadaEmMs: agora,
      atualizadoEmMs: agora,
      ...(origem.modoAplicacao === 'remota' ? {
        rodadasAbertas: origem.totalRodadas
      } : {})
    };
    tx.set(pathSala(codigo), arquivada);
    tx.set(`aulaGamificadaDocentes/${uid}/salas/${codigo}`, arquivada);
    if (nova) {
      tx.set(pathSala(nova.codigo), nova);
      tx.set(`aulaGamificadaDocentes/${uid}/salas/${nova.codigo}`, nova);
      conteudos.forEach((c, i) => tx.set(`${pathSala(nova.codigo)}/conteudos/${i}`, c));
      participantes.forEach(p => tx.set(pathParticipante(nova.codigo, p.id), {
        id: p.id,
        turmaId: p.turmaId,
        alunoId: p.alunoId,
        nomeExibicao: p.nomeExibicao,
        equipeId: p.equipeId ?? null,
        pontos: 0,
        entrouEmMs: null,
        criadoEmMs: agora
      }));
      if (nova.finalidade === 'avaliativa') for (const t of nova.turmaIds) {
        const id = `ag_${nova.codigo}_${t}`;
        tx.set(`atividades/${id}`, {
          id,
          professorId: uid,
          origem: 'aula_gamificada',
          salaCodigo: nova.codigo,
          modalidade: nova.modalidade,
          titulo: nova.avaliacao.tituloAtividade,
          disciplina: nova.avaliacao.disciplina,
          bimestre: nova.avaliacao.bimestre,
          turmaIds: [t],
          notaMaxima: nova.avaliacao.valorMaximo,
          status: 'aguardando_publicacao',
          ...(nova.prazoEmMs ? {
            dataEntrega: new Date(nova.prazoEmMs).toISOString()
          } : {}),
          criadoEmMs: agora,
          atualizadoEmMs: agora
        });
      }
    }
    const resposta = nova ? {
      sala: nova
    } : {
      arquivada: true,
      codigo
    };
    tx.set(reqPath, {
      requestId,
      resposta,
      criadoEmMs: agora
    });
    return resposta;
  });
}

function saoIguais(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

async function materializarAtividadesSala(tx, { uid, codigo, aplicacao, modalidade, finalidade, avaliacao, turmaIds, turmasAnteriores = [], limparRemovidas = false, agora }) {
  if (limparRemovidas) {
    const manter = finalidade === 'avaliativa' && avaliacao ? new Set(turmaIds.map(String)) : new Set();
    for (const tAnt of turmasAnteriores) {
      if (!manter.has(String(tAnt))) {
        tx.delete(`atividades/ag_${codigo}_${tAnt}`);
      }
    }
  }
  if (finalidade === 'avaliativa' && avaliacao) {
    for (const tId of turmaIds) {
      const atvId = `ag_${codigo}_${tId}`;
      const existente = await tx.get(`atividades/${atvId}`);
      tx.set(`atividades/${atvId}`, {
        ...(existente || {}),
        id: atvId,
        professorId: uid,
        origem: 'aula_gamificada',
        salaCodigo: codigo,
        ...aplicacao,
        ...(aplicacao.prazoEmMs ? { dataEntrega: new Date(aplicacao.prazoEmMs).toISOString() } : {}),
        modalidade,
        titulo: avaliacao.tituloAtividade,
        disciplina: avaliacao.disciplina,
        conteudo: avaliacao.conteudo || '',
        bimestre: avaliacao.bimestre,
        anoLetivo: avaliacao.anoLetivo,
        turmaIds: [tId],
        notaMaxima: avaliacao.valorMaximo,
        status: existente?.status || 'aguardando_publicacao',
        criadoEmMs: existente?.criadoEmMs ?? agora,
        atualizadoEmMs: agora,
      });
    }
  }
}

export async function editarSalaCompleta(service, ator, codigo, body = {}) {
  const uid = service.docente(ator);
  codigoSala(codigo);
  const requestId = idRequisicao(body.requestId);
  const expectedRevision = inteiroFaixa(body.expectedRevision, 'revisão esperada', { min: 1, max: 1_000_000 });
  const chave = hashRequisicao('editar_sala', uid, codigo, requestId);
  const reqPath = `aulaGamificadaDocentes/${uid}/requisicoes/${chave}`;

  return service.store.transaction(async tx => {
    const anterior = await tx.get(reqPath);
    if (anterior) return structuredClone(anterior.resposta);

    const origem = await tx.get(pathSala(codigo));
    if (!origem) throw falha(404, 'Sala não encontrada.');
    if (origem.professorId !== uid) throw falha(403, 'Esta sala pertence a outro professor.');
    if (origem.arquivada) throw falha(409, 'Esta sala já foi arquivada e não pode ser editada.');
    if (Number(origem.revision) !== expectedRevision) {
      throw falha(409, 'A sala foi atualizada recentemente. Recarregue antes de editar.');
    }

    const participantes = await tx.list(pathParticipante(codigo).replace(/\/[^/]+$/, ''));
    const respostas = await tx.list(`${pathSala(codigo)}/respostas`);
    const avalDoc = (await tx.get(`${pathSala(codigo)}/avaliacao/estado`)) || {};
    const agora = service.agora();

    const temInicioOuRespostas =
      origem.fase !== 'espera' ||
      participantes.some(p => p.entrouEmMs != null) ||
      respostas.length > 0 ||
      avalDoc.finalizada === true ||
      avalDoc.publicadaPortal === true;

    const titulo = textoObrigatorio(body.titulo, 'título da sala', { max: 140 });
    const modalidade = String(body.modalidade ?? '');
    obterModalidade(modalidade);
    const experiencia = validarExperienciaSala({ modalidade, experiencia: body.experiencia });
    const tempoSegundos = inteiroFaixa(body.tempoSegundos ?? origem.tempoSegundos ?? 60, 'tempo por rodada', { min: 15, max: 600 });

    const turmaIds = [...new Set((Array.isArray(body.turmaIds) ? body.turmaIds : []).map(id => segmento(String(id), { campo: 'turma', max: 80 })))];
    if (!turmaIds.length) throw falha(422, 'Selecione pelo menos uma turma autorizada.');

    const questaoIds = [...new Set((Array.isArray(body.questaoIds) ? body.questaoIds : []).map(id => segmento(String(id), { campo: 'questão', max: 80 })))];
    if (!questaoIds.length) throw falha(422, 'Selecione pelo menos uma questão revisada.');
    if (experiencia === 'resgate' && questaoIds.length < 3) {
      throw falha(422, 'Resgate do Rio precisa de pelo menos três questões revisadas.');
    }

    const turmas = (await service.turmas(uid, tx)).filter(t => !t.arquivada);
    const turmasSelecionadas = turmas.filter(t => turmaIds.includes(String(t.id)));
    if (turmasSelecionadas.length !== turmaIds.length) {
      throw falha(403, 'Uma ou mais turmas não pertencem à sua conta ou estão arquivadas.');
    }

    const questoes = [];
    for (const qId of questaoIds) {
      const q = await tx.get(`aulaGamificadaDocentes/${uid}/questoes/${qId}`);
      if (!q) throw falha(404, 'Uma das questões não está no banco do professor.');
      if (q.status !== 'revisada') throw falha(422, 'Revise todas as questões antes de salvar a sala.');
      validarTipoModalidade(modalidade, q.tipo);
      questoes.push(q);
    }

    const aplicacao = validarAplicacao({
      modalidade,
      modoAplicacao: body.modoAplicacao ?? origem.modoAplicacao ?? 'ao_vivo',
      prazoEmMs: body.prazoEmMs ?? origem.prazoEmMs ?? null,
      finalidade: body.finalidade ?? origem.finalidade ?? 'revisao',
      formatoParticipacao: body.formatoParticipacao ?? origem.formatoParticipacao ?? 'individual',
      questoes,
    }, agora);

    const { formatoParticipacao, modoRespostaGrupo } = validarFormatoParticipacao({
      modalidade,
      formatoParticipacao: body.formatoParticipacao ?? origem.formatoParticipacao,
      modoRespostaGrupo: body.modoRespostaGrupo ?? origem.modoRespostaGrupo,
    });

    const { finalidade, avaliacao } = validarConfiguracaoAvaliacao({
      finalidade: body.finalidade ?? origem.finalidade ?? 'revisao',
      avaliacao: body.avaliacao ?? origem.avaliacao ?? null,
      modalidade,
      turmas: turmasSelecionadas,
    });
    if (finalidade === 'avaliativa' && modoRespostaGrupo === 'compartilhada') {
      const crit = String(body.avaliacao?.criterioColetivo ?? origem.avaliacao?.criterioColetivo ?? '').trim();
      if (!['somente_relatorio', 'atribuir_presentes'].includes(crit)) {
        throw falha(422, 'Em salas avaliativas com resposta compartilhada, escolha o critério coletivo (somente_relatorio ou atribuir_presentes).');
      }
      avaliacao.criterioColetivo = crit;
    }

    const rosterCompleto = montarRoster(
      turmas.map(t => ({ ...t, id: String(t.id) })),
      turmaIds,
      service.idParticipante,
    );
    if (!rosterCompleto.length) throw falha(422, 'As turmas selecionadas não possuem estudantes.');

    let equipes = [];
    if (formatoParticipacao === 'grupos') {
      equipes = Array.isArray(body.equipes) && body.equipes.length
        ? validarEquipes(body.equipes, rosterCompleto, { exigirMembros: true, exigirCobertura: true, modoRespostaGrupo })
        : equipesPadraoTabuleiro(rosterCompleto);
    }

    const estruturalIgual =
      modalidade === origem.modalidade &&
      experiencia === (origem.experiencia || 'padrao') &&
      aplicacao.modoAplicacao === (origem.modoAplicacao || 'ao_vivo') &&
      saoIguais(turmaIds, origem.turmaIds) &&
      saoIguais(questaoIds, origem.questaoIds) &&
      formatoParticipacao === (origem.formatoParticipacao || 'individual') &&
      (modoRespostaGrupo || null) === (origem.modoRespostaGrupo || null) &&
      finalidade === (origem.finalidade || 'revisao') &&
      tempoSegundos === origem.tempoSegundos &&
      String(avaliacao?.bimestre ?? '') === String(origem.avaliacao?.bimestre ?? '') &&
      Number(avaliacao?.valorMaximo ?? 0) === Number(origem.avaliacao?.valorMaximo ?? 0);

    // 1. Edição segura antes de início/respostas/publicação
    if (!temInicioOuRespostas) {
      const equipeDe = new Map(equipes.flatMap(eq => eq.participanteIds.map(pid => [pid, eq.id])));
      const novaSala = {
        ...origem,
        ...aplicacao,
        titulo,
        modalidade,
        ...(['plataforma', 'resgate'].includes(experiencia) ? { experiencia } : {}),
        formatoParticipacao,
        ...(modoRespostaGrupo ? { modoRespostaGrupo } : {}),
        finalidade,
        ...(avaliacao ? { avaliacao } : {}),
        turmaIds,
        questaoIds,
        roster: rosterCompleto.map(p => p.id),
        tempoSegundos,
        totalRodadas: questaoIds.length,
        ...(aplicacao.modoAplicacao === 'remota' ? { rodadasAbertas: questaoIds.length } : {}),
        equipes,
        ...(modalidade === 'tabuleiro' ? { tabuleiroEstado: inicializarTabuleiroEstado(equipes) } : {}),
        regraPontuacao: regraPontuacao(modalidade),
        revision: origem.revision + 1,
        atualizadoEmMs: agora,
      };
      if (!['plataforma', 'resgate'].includes(experiencia)) delete novaSala.experiencia;
      if (!avaliacao) delete novaSala.avaliacao;
      if (aplicacao.modoAplicacao === 'remota') delete novaSala.versaoLeitura;
      else delete novaSala.rodadasAbertas;

      tx.set(pathSala(codigo), novaSala);
      tx.set(`aulaGamificadaDocentes/${uid}/salas/${codigo}`, {
        codigo,
        professorId: uid,
        titulo,
        modalidade,
        ...(['plataforma', 'resgate'].includes(experiencia) ? { experiencia } : {}),
        formatoParticipacao,
        ...(modoRespostaGrupo ? { modoRespostaGrupo } : {}),
        finalidade,
        ...(avaliacao ? { avaliacao } : {}),
        turmaIds,
        fase: novaSala.fase,
        criadoEmMs: origem.criadoEmMs,
        atualizadoEmMs: agora,
      });

      const conteudosAntigos = await tx.list(`${pathSala(codigo)}/conteudos`);
      for (const c of conteudosAntigos) tx.delete(`${pathSala(codigo)}/conteudos/${c.id}`);
      questoes.forEach((q, idx) => {
        tx.set(`${pathSala(codigo)}/conteudos/${idx}`, montarConteudo(q, modalidade, { codigo, indice: idx, segredoSemente: service.gerarId() }));
      });
      for (const p of participantes) tx.delete(pathParticipante(codigo, p.id));
      rosterCompleto.forEach(p => {
        tx.set(pathParticipante(codigo, p.id), {
          ...p,
          pontos: 0,
          equipeId: equipeDe.get(p.id) ?? null,
          entrouEmMs: null,
          criadoEmMs: agora,
        });
      });
      await materializarAtividadesSala(tx, {
        uid,
        codigo,
        aplicacao,
        modalidade,
        finalidade,
        avaliacao,
        turmaIds,
        turmasAnteriores: origem.turmaIds || [],
        limparRemovidas: true,
        agora,
      });

      const resposta = { modoEdicao: 'in_place', sala: novaSala };
      tx.set(reqPath, { requestId, resposta, criadoEmMs: agora });
      return resposta;
    }

    // 2. Após início/respostas: metadados e prazo futuros seguros com trilha de auditoria
    if (estruturalIgual) {
      const historicoEdicoes = [
        ...(Array.isArray(origem.historicoEdicoes) ? origem.historicoEdicoes : []),
        { emMs: agora, tipo: 'metadados', tituloAnterior: origem.titulo, prazoAnteriorMs: origem.prazoEmMs ?? null },
      ].slice(-20);
      const avaliacaoAtualizada = avaliacao
        ? { ...origem.avaliacao, tituloAtividade: avaliacao.tituloAtividade, disciplina: avaliacao.disciplina, conteudo: avaliacao.conteudo }
        : origem.avaliacao;
      const novaSala = {
        ...origem,
        titulo,
        ...(aplicacao.prazoEmMs ? { prazoEmMs: aplicacao.prazoEmMs } : {}),
        ...(avaliacaoAtualizada ? { avaliacao: avaliacaoAtualizada } : {}),
        historicoEdicoes,
        revision: origem.revision + 1,
        atualizadoEmMs: agora,
      };
      tx.set(pathSala(codigo), novaSala);
      tx.set(`aulaGamificadaDocentes/${uid}/salas/${codigo}`, {
        ...novaSala,
        codigo,
        professorId: uid,
      });
      await materializarAtividadesSala(tx, {
        uid,
        codigo,
        aplicacao,
        modalidade,
        finalidade: origem.finalidade,
        avaliacao: avaliacaoAtualizada,
        turmaIds: origem.turmaIds || [],
        limparRemovidas: false,
        agora,
      });
      const resposta = { modoEdicao: 'metadados', sala: novaSala };
      tx.set(reqPath, { requestId, resposta, criadoEmMs: agora });
      return resposta;
    }

    // 3. Alterações estruturais após respostas exigem nova versão vinculada, preservando histórico
    if (body.confirmarNovaVersao !== true) {
      throw falha(409, 'A sala já possui participação ou respostas. Confirme a criação de uma nova versão vinculada para preservar resultados e notas originais.');
    }

    const novoCodigo = codigoSala(service.gerarCodigo());
    const jaExiste = await tx.get(pathSala(novoCodigo));
    if (jaExiste) throw falha(409, 'O código da nova versão já existe. Tente novamente.');

    const equipeDe = new Map(equipes.flatMap(eq => eq.participanteIds.map(pid => [pid, eq.id])));
    const avaliacaoNovaVersao = avaliacao
      ? (() => {
          const { colunaPorTurma: _descartar, ...resto } = avaliacao;
          return resto;
        })()
      : null;
    const novaSala = {
      codigo: novoCodigo,
      origemCodigo: codigo,
      versaoOrigemRevision: origem.revision,
      ...aplicacao,
      professorId: uid,
      titulo,
      modalidade,
      ...(['plataforma', 'resgate'].includes(experiencia) ? { experiencia } : {}),
      formatoParticipacao,
      ...(modoRespostaGrupo ? { modoRespostaGrupo } : {}),
      finalidade,
      ...(avaliacaoNovaVersao ? { avaliacao: avaliacaoNovaVersao } : {}),
      turmaIds,
      questaoIds,
      roster: rosterCompleto.map(p => p.id),
      tempoSegundos,
      rodada: 1,
      totalRodadas: questaoIds.length,
      ...(aplicacao.modoAplicacao === 'remota' ? { rodadasAbertas: questaoIds.length } : {}),
      fase: 'espera',
      encerraEmMs: null,
      revelado: false,
      revision: 1,
      equipes,
      ...(modalidade === 'tabuleiro' ? { tabuleiroEstado: inicializarTabuleiroEstado(equipes) } : {}),
      regraPontuacao: regraPontuacao(modalidade),
      schemaVersion: 1,
      criadoEmMs: agora,
      atualizadoEmMs: agora,
    };

    const origemArquivada = {
      ...origem,
      arquivada: true,
      fase: 'encerrada',
      revelado: false,
      novaVersaoCodigo: novoCodigo,
      revision: origem.revision + 1,
      encerradaEmMs: origem.encerradaEmMs ?? agora,
      arquivadaEmMs: agora,
      atualizadoEmMs: agora,
    };
    if (origemArquivada.modoAplicacao === 'remota') delete origemArquivada.versaoLeitura;

    tx.set(pathSala(codigo), origemArquivada);
    tx.set(`aulaGamificadaDocentes/${uid}/salas/${codigo}`, origemArquivada);
    tx.set(pathSala(novoCodigo), novaSala);
    tx.set(`aulaGamificadaDocentes/${uid}/salas/${novoCodigo}`, novaSala);
    questoes.forEach((q, idx) => {
      tx.set(`${pathSala(novoCodigo)}/conteudos/${idx}`, montarConteudo(q, modalidade, { codigo: novoCodigo, indice: idx, segredoSemente: service.gerarId() }));
    });
    rosterCompleto.forEach(p => {
      tx.set(pathParticipante(novoCodigo, p.id), {
        ...p,
        pontos: 0,
        equipeId: equipeDe.get(p.id) ?? null,
        entrouEmMs: null,
        criadoEmMs: agora,
      });
    });
    await materializarAtividadesSala(tx, {
      uid,
      codigo: novoCodigo,
      aplicacao,
      modalidade,
      finalidade,
      avaliacao,
      turmaIds,
      limparRemovidas: false,
      agora,
    });

    const resposta = { modoEdicao: 'nova_versao', sala: novaSala, origemCodigo: codigo };
    tx.set(reqPath, { requestId, resposta, criadoEmMs: agora });
    return resposta;
  });
}
