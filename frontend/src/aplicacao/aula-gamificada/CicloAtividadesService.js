import { validarAplicacao, salaIndividual } from '@/dominio/aula-gamificada/aplicacaoAtividade';
import { codigoSala, falha, hashRequisicao, idRequisicao, inteiroFaixa, segmento } from '@/dominio/aula-gamificada/comum';
import { inicializarTabuleiroEstado } from '@/dominio/aula-gamificada/sala';
import { consolidarNatacao } from '@/dominio/aula-gamificada/corrida';
const pathSala = codigo => `aulaGamificadaSalas/${codigo}`;
const pathParticipante = (codigo, id) => `${pathSala(codigo)}/participantes/${id}`;
export async function entrarRemoto(service, ator, codigo) {
  return service.store.transaction(async tx => {
    const sala = await tx.get(pathSala(codigo));
    if (!sala) throw falha(404, 'Sala não encontrada.');
    const {
      participanteId,
      participante
    } = await service.autorizarAluno(ator, sala, tx);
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
    } = await service.autorizarAluno(ator, sala, tx);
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
    const salas = Array.isArray(contexto.codigos) ? (await Promise.all(contexto.codigos.map(c => service.store.get(pathSala(codigoSala(c)))))).filter(s => s && s.professorId === v.professorUid) : await service.store.list('aulaGamificadaSalas', [['professorId', '==', v.professorUid]]);
    for (const sala of salas.filter(s => s.finalidade === 'avaliativa' && s.turmaIds?.map(String).includes(String(v.turmaId)))) {
      // A lista não substitui a autorização atual de turma/roster/vínculo.
      let acesso;
      try {
        acesso = await service.autorizarAluno(ator, sala);
      } catch (e) {
        if (e.status === 403) continue;
        throw e;
      }
      const p = acesso.participante;
      const publicado = await service.store.get(`aulaGamificadaPortal/${p.alunoId}/avaliacoes/${sala.codigo}`);
      const resultadoPublicado = publicado && publicado.professorId === sala.professorId && String(publicado.turmaId) === String(p.turmaId) ? publicado : null;
      const concluida = p.concluidaEmMs != null || sala.modoAplicacao !== 'remota' && sala.fase === 'encerrada' && p.entrouEmMs != null;
      if (sala.arquivada && p.entrouEmMs == null && !resultadoPublicado) continue;
      const categoria = concluida || resultadoPublicado ? 'realizadas' : sala.arquivada || sala.fase === 'encerrada' || sala.prazoEmMs && service.agora() >= sala.prazoEmMs ? 'encerradas' : 'pendentes';
      atividades.push({
        id: `ag_${sala.codigo}_${p.turmaId}`,
        origem: 'aula_gamificada',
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
