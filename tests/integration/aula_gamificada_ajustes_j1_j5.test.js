// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { LoteBStore } from '../helpers/loteBStore';

function criarCenario() {
  const store = new LoteBStore();
  let t = 10_000;
  let seq = 0;
  const service = new AulaGamificadaService({
    store,
    agora: () => (t += 100),
    gerarCodigo: () => `AJU${String(++seq).padStart(3, '0')}`,
    gerarId: () => `id_${++seq}`,
    geradorIA: async () => [],
  });
  const prof = { tipo: 'professor', uid: 'prof1' };
  const ana = { tipo: 'aluno', loginKey: 'a'.repeat(64) };

  store.docs.set('professores/prof1/turmas/data', {
    revision: 1,
    turmas: [
      {
        id: 't1',
        nome: '1ºA',
        anoLetivo: 2026,
        alunos: [{ id: 'a1', nome: 'Ana' }],
        bimestres: {
          1: {
            atividades: [{ id: 'NOTA_ORIGINAL', nome: 'Avaliação anterior', max: 10 }],
            notas: { a1: { NOTA_ORIGINAL: 7 } },
          },
        },
      },
    ],
  });
  store.docs.set(`alunoLogin/${ana.loginKey}/vinculos/prof1`, {
    professorUid: 'prof1',
    turmaId: 't1',
    alunoId: 'a1',
    revogado: false,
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
      enunciado: `Questão ${id}?`,
      alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }],
      respostaCorreta: 'A',
      explicacao: 'Ok',
    });
  }

  return { store, service, prof, ana };
}

describe('Regressão J1 e J3: nova versão sem colunaPorTurma e transição ao_vivo -> remota -> ao_vivo', () => {
  it('J1: nova versão não herda avaliacao.colunaPorTurma e prévia aponta para coluna própria', async () => {
    const { store, service, prof, ana } = criarCenario();
    const { sala } = await service.criarSala(prof, {
      titulo: 'Original',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      avaliacao: {
        tituloAtividade: 'Prova',
        disciplina: 'Ciências',
        bimestre: '1',
        anoLetivo: '2026',
        valorMaximo: 10,
        colunaPorTurma: { t1: { atvId: 'NOTA_ORIGINAL', nomeColuna: 'Avaliação anterior' } },
      },
      requestId: 'c1',
    });

    await service.comandar(prof, sala.codigo, { acao: 'iniciar', rodada: 1, expectedRevision: 1, requestId: 'ini' });
    await service.entrar(ana, sala.codigo, { requestId: 'ent' });
    await service.responder(ana, sala.codigo, { rodada: 1, resposta: { alternativaId: 'A' }, requestId: 'resp' });

    const v2 = await service.editarSala(prof, sala.codigo, {
      titulo: 'Nova Versão',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      turmaIds: ['t1'],
      questaoIds: ['q1', 'q2'],
      tempoSegundos: 60,
      expectedRevision: 2,
      confirmarNovaVersao: true,
      avaliacao: {
        tituloAtividade: 'Prova v2',
        disciplina: 'Ciências',
        bimestre: '1',
        anoLetivo: '2026',
        valorMaximo: 10,
        colunaPorTurma: { t1: { atvId: 'NOTA_ORIGINAL', nomeColuna: 'Avaliação anterior' } },
      },
      requestId: 'ed_v2',
    });

    expect(v2.modoEdicao).toBe('nova_versao');
    expect(v2.sala.avaliacao.colunaPorTurma).toBeUndefined();
    expect(store.docs.get(`aulaGamificadaSalas/${sala.codigo}`).avaliacao.colunaPorTurma.t1.atvId).toBe('NOTA_ORIGINAL');

    // Finaliza e gera prévia da nova versão -> deve apontar para ag_<novoCodigo>_t1 e preservar NOTA_ORIGINAL
    await service.comandar(prof, v2.sala.codigo, { acao: 'encerrar_sala', rodada: 1, expectedRevision: 1, requestId: 'enc_v2' });
    const fin = await service.finalizarAvaliacao(prof, v2.sala.codigo, { expectedRevision: 2, zerarAusentes: true, requestId: 'fin_v2' });
    const prev = await service.sincronizarDiario(prof, v2.sala.codigo, { expectedRevision: fin.revision, dryRun: true, requestId: 'prev_v2' });
    expect(prev.previa.conflitos).toEqual([]);
    expect(prev.previa.alteracoes[0]?.atvId).toBe(`ag_${v2.sala.codigo}_t1`);
  });

  it('J3: alternar ao_vivo -> remota -> ao_vivo antes de início mantém projeções consistentes e GET 200', async () => {
    const { service, prof } = criarCenario();
    const { sala } = await service.criarSala(prof, {
      titulo: 'Transição',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'ao_vivo',
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      avaliacao: { tituloAtividade: 'Prova', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'c3',
    });

    // Materializa projeção inicial ao_vivo
    const get1 = await service.estado(prof, sala.codigo);
    expect(get1.estado.sala.modoAplicacao).toBe('ao_vivo');

    // Ao vivo -> remota
    const edRem = await service.editarSala(prof, sala.codigo, {
      titulo: 'Transição',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'remota',
      prazoEmMs: 1_000_000,
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      expectedRevision: 1,
      avaliacao: { tituloAtividade: 'Prova', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'to_rem',
    });
    const get2 = await service.estado(prof, sala.codigo);
    expect(get2.estado.sala.modoAplicacao).toBe('remota');

    // Remota -> ao vivo
    await service.editarSala(prof, sala.codigo, {
      titulo: 'Transição',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'ao_vivo',
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      expectedRevision: edRem.sala.revision,
      avaliacao: { tituloAtividade: 'Prova', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 },
      requestId: 'to_vivo',
    });
    const get3 = await service.estado(prof, sala.codigo);
    expect(get3.estado.sala.modoAplicacao).toBe('ao_vivo');
  });
});
