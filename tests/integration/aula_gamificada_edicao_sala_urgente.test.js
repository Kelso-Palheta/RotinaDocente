// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { LoteBStore } from '../helpers/loteBStore';

function criarCenarioEdicao() {
  const store = new LoteBStore();
  let t = 10_000;
  let seq = 0;
  const service = new AulaGamificadaService({
    store,
    agora: () => (t += 100),
    gerarCodigo: () => `EDT${String(++seq).padStart(3, '0')}`,
    gerarId: () => `id_${++seq}`,
    geradorIA: async () => [],
  });
  const prof = { tipo: 'professor', uid: 'prof1' };
  const outroProf = { tipo: 'professor', uid: 'prof2' };

  store.docs.set('professores/prof1/turmas/data', {
    revision: 1,
    turmas: [
      { id: 't1', nome: '1ºA', anoLetivo: 2026, alunos: [{ id: 'a1', nome: 'Ana' }], bimestres: { 1: { atividades: [], notas: {} } } },
      { id: 't2', nome: '1ºB', anoLetivo: 2026, alunos: [{ id: 'b1', nome: 'Bia' }], bimestres: { 1: { atividades: [], notas: {} } } },
    ],
  });

  for (const id of ['q1', 'q2']) {
    store.docs.set(`aulaGamificadaDocentes/prof1/questoes/${id}`, {
      id,
      professorId: 'prof1',
      disciplina: 'Ciências',
      anoEscolar: '1º ano',
      conteudo: 'Ecologia',
      tipo: 'multipla_escolha',
      dificuldade: 'medio',
      status: 'revisada',
      revision: 1,
      enunciado: `Pergunta ${id}?`,
      alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }],
      respostaCorreta: 'A',
      explicacao: 'Ok.',
    });
  }

  store.docs.set('alunoLogin/ana/vinculos/prof1', {
    professorUid: 'prof1',
    turmaId: 't1',
    alunoId: 'a1',
    revogado: false,
  });

  return { store, service, prof, outroProf };
}

describe('P1-F: Edição completa da sala com validação, concorrência e histórico preservado', () => {
  it('permite edição in-place antes do início e bloqueia docente alheio ou revisão antiga', async () => {
    const { service, prof, outroProf } = criarCenarioEdicao();
    const { sala } = await service.criarSala(prof, {
      titulo: 'Sala Original',
      modalidade: 'quiz',
      finalidade: 'revisao',
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      requestId: 'cr_1',
    });

    await expect(
      service.editarSala(outroProf, sala.codigo, {
        expectedRevision: 1,
        titulo: 'Invasão',
        modalidade: 'quiz',
        finalidade: 'revisao',
        turmaIds: ['t1'],
        questaoIds: ['q1'],
        tempoSegundos: 60,
        requestId: 'ed_outro',
      }),
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      service.editarSala(prof, sala.codigo, {
        expectedRevision: 99,
        titulo: 'Conflito',
        modalidade: 'quiz',
        finalidade: 'revisao',
        turmaIds: ['t1'],
        questaoIds: ['q1'],
        tempoSegundos: 60,
        requestId: 'ed_rev',
      }),
    ).rejects.toMatchObject({ status: 409 });

    const editada = await service.editarSala(prof, sala.codigo, {
      expectedRevision: 1,
      titulo: 'Sala Atualizada',
      modalidade: 'herois',
      finalidade: 'avaliativa',
      turmaIds: ['t1', 't2'],
      questaoIds: ['q1', 'q2'],
      tempoSegundos: 90,
      avaliacao: { tituloAtividade: 'Heróis B1', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'ed_ok',
    });

    expect(editada.modoEdicao).toBe('in_place');
    expect(editada.sala.titulo).toBe('Sala Atualizada');
    expect(editada.sala.modalidade).toBe('herois');
    expect(editada.sala.questaoIds).toEqual(['q1', 'q2']);
    expect(editada.sala.revision).toBe(2);
  });

  it('após respostas, exige confirmação para mudança incompatível e cria nova versão preservando respostas originais', async () => {
    const { store, service, prof } = criarCenarioEdicao();
    const { sala } = await service.criarSala(prof, {
      titulo: 'Prova 1',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'remota',
      prazoEmMs: 500_000,
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      avaliacao: { tituloAtividade: 'Prova 1', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'cr_2',
    });

    const ana = { tipo: 'aluno', loginKey: 'ana', alunoId: 'a1', turmaId: 't1', professorUid: 'prof1' };
    await service.entrar(ana, sala.codigo, { requestId: 'ent_1' });
    await service.responder(ana, sala.codigo, { rodada: 1, resposta: { alternativaId: 'A' }, requestId: 'resp_1' });

    // Mudança segura de metadados/prazo funciona in-place com auditoria
    const metaRes = await service.editarSala(prof, sala.codigo, {
      expectedRevision: 1,
      titulo: 'Prova 1 - Prazo Estendido',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'remota',
      prazoEmMs: 900_000,
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      avaliacao: { tituloAtividade: 'Prova 1', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'ed_meta',
    });
    expect(metaRes.modoEdicao).toBe('metadados');
    expect(metaRes.sala.prazoEmMs).toBe(900_000);
    expect(metaRes.sala.historicoEdicoes).toHaveLength(1);

    // Mudança incompatível (adicionar questão) sem confirmarNovaVersao retorna 409
    await expect(
      service.editarSala(prof, sala.codigo, {
        expectedRevision: metaRes.sala.revision,
        titulo: 'Prova 1 v2',
        modalidade: 'quiz',
        finalidade: 'avaliativa',
        modoAplicacao: 'remota',
        prazoEmMs: 900_000,
        turmaIds: ['t1'],
        questaoIds: ['q1', 'q2'],
        tempoSegundos: 60,
        avaliacao: { tituloAtividade: 'Prova 1', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
        requestId: 'ed_incomp_sem_conf',
      }),
    ).rejects.toMatchObject({ status: 409 });

    // Com confirmarNovaVersao: true, cria nova aplicação vinculada e preserva respostas da origem
    const v2Res = await service.editarSala(prof, sala.codigo, {
      expectedRevision: metaRes.sala.revision,
      titulo: 'Prova 1 v2',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'remota',
      prazoEmMs: 900_000,
      turmaIds: ['t1'],
      questaoIds: ['q1', 'q2'],
      tempoSegundos: 60,
      avaliacao: { tituloAtividade: 'Prova 1', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
      confirmarNovaVersao: true,
      requestId: 'ed_incomp_conf',
    });

    expect(v2Res.modoEdicao).toBe('nova_versao');
    expect(v2Res.sala.codigo).not.toBe(sala.codigo);
    expect(v2Res.sala.origemCodigo).toBe(sala.codigo);
    expect(v2Res.sala.questaoIds).toEqual(['q1', 'q2']);

    // Resposta original da Ana na sala antiga continua intacta
    const respOriginal = store.docs.get(`aulaGamificadaSalas/${sala.codigo}/respostas/1_${sala.roster[0]}`);
    expect(respOriginal?.resposta?.alternativaId).toBe('A');
    expect(store.docs.get(`aulaGamificadaSalas/${sala.codigo}`)?.arquivada).toBe(true);
  });
});
