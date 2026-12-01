// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { LoteBStore } from '../helpers/loteBStore';

function criarCenarioDiario() {
  const store = new LoteBStore();
  let t = 10_000;
  let seq = 0;
  const service = new AulaGamificadaService({
    store,
    agora: () => (t += 100),
    gerarCodigo: () => `DIA${String(++seq).padStart(3, '0')}`,
    gerarId: () => `id_${++seq}`,
    geradorIA: async () => [],
  });

  const prof = { tipo: 'professor', uid: 'prof1' };
  store.docs.set('professores/prof1/turmas/data', {
    revision: 3,
    turmas: [
      {
        id: 't1',
        nome: '1º Ano A',
        anoLetivo: 2026,
        alunos: [
          { id: 'a1', nome: 'Ana Silva' },
          { id: 'a2', nome: 'Bruno Costa' },
        ],
        bimestres: {
          1: { atividades: [{ id: 'man_b1', nome: 'Prova B1', max: 10 }], notas: { a1: { man_b1: 8.5 } } },
          2: { atividades: [{ id: 'man_b2', nome: 'Trabalho B2', max: 5 }], notas: { a1: { man_b2: 4.5 } } },
        },
      },
      {
        id: 't2',
        nome: '1º Ano B',
        anoLetivo: 2026,
        alunos: [{ id: 'b1', nome: 'Carla Dias' }],
        bimestres: {
          1: { atividades: [], notas: {} },
          2: { atividades: [], notas: {} },
        },
      },
    ],
  });

  store.docs.set('aulaGamificadaDocentes/prof1/questoes/q1', {
    id: 'q1',
    professorId: 'prof1',
    disciplina: 'Matemática',
    anoEscolar: '1º ano',
    conteudo: 'Adição',
    tipo: 'multipla_escolha',
    dificuldade: 'medio',
    status: 'revisada',
    revision: 1,
    enunciado: '2 + 2?',
    alternativas: [
      { id: 'A', texto: '4' },
      { id: 'B', texto: '5' },
    ],
    respostaCorreta: 'A',
    explicacao: 'Soma básica.',
  });

  return { store, service, prof };
}

describe('P0-C: Fluxo completo avaliação -> relatório -> prévia -> Diário (2 turmas, bimestres, idempotência)', () => {
  it('sincroniza duas turmas no bimestre correto sem duplicar colunas nem apagar outros bimestres/revisões', async () => {
    const { store, service, prof } = criarCenarioDiario();
    const { sala } = await service.criarSala(prof, {
      titulo: 'Avaliação Bimestral',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'remota',
      prazoEmMs: 1_000_000,
      turmaIds: ['t1', 't2'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      avaliacao: {
        tituloAtividade: 'Quiz B2',
        disciplina: 'Matemática',
        bimestre: '2',
        anoLetivo: '2026',
        valorMaximo: 10,
      },
      requestId: 'req_criar_1',
    });

    const ana = { tipo: 'aluno', loginKey: 'ana', alunoId: 'a1', turmaId: 't1', professorUid: 'prof1' };
    const carla = { tipo: 'aluno', loginKey: 'carla', alunoId: 'b1', turmaId: 't2', professorUid: 'prof1' };
    for (const [k, a] of [['ana', ana], ['carla', carla]]) {
      store.docs.set(`alunoLogin/${k}/vinculos/prof1`, {
        professorUid: 'prof1',
        turmaId: a.turmaId,
        alunoId: a.alunoId,
        revogado: false,
      });
    }

    await service.entrar(ana, sala.codigo, { requestId: 'ent_a' });
    await service.responder(ana, sala.codigo, { rodada: 1, resposta: { alternativaId: 'A' }, requestId: 'resp_a' });
    await service.entrar(carla, sala.codigo, { requestId: 'ent_c' });
    await service.responder(carla, sala.codigo, { rodada: 1, resposta: { alternativaId: 'B' }, requestId: 'resp_c' });

    await service.comandar(prof, sala.codigo, { acao: 'encerrar_sala', rodada: 1, expectedRevision: 1, requestId: 'enc_1' });
    const fin = await service.finalizarAvaliacao(prof, sala.codigo, {
      expectedRevision: 2,
      zerarAusentes: false,
      publicarPortal: true,
      requestId: 'fin_1',
    });

    const previa = await service.sincronizarDiario(prof, sala.codigo, {
      expectedRevision: fin.revision,
      dryRun: true,
      requestId: 'prev_1',
    });
    expect(previa.previa.alteracoes).toHaveLength(2);
    expect(previa.previa.bimestre).toBe('2');

    const sync1 = await service.sincronizarDiario(prof, sala.codigo, {
      expectedRevision: fin.revision,
      diarioRevisionEsperada: previa.previa.diarioRevision,
      dryRun: false,
      requestId: 'sync_real_1',
    });
    expect(sync1.sincronizadas).toBe(2);

    // Retry idempotente não duplica coluna nem notas
    const syncRetry = await service.sincronizarDiario(prof, sala.codigo, {
      expectedRevision: fin.revision,
      diarioRevisionEsperada: previa.previa.diarioRevision,
      dryRun: false,
      requestId: 'sync_real_1',
    });
    expect(syncRetry.sincronizadas).toBe(2);

    const diario = store.docs.get('professores/prof1/turmas/data');
    expect(diario.revision).toBe(4);
    const t1 = diario.turmas.find((t) => t.id === 't1');
    const t2 = diario.turmas.find((t) => t.id === 't2');
    // Preserva B1 e atividade manual de B2
    expect(t1.bimestres['1'].notas.a1.man_b1).toBe(8.5);
    expect(t1.bimestres['2'].notas.a1.man_b2).toBe(4.5);
    expect(t1.bimestres['2'].atividades.filter((a) => a.id === `ag_${sala.codigo}_t1`)).toHaveLength(1);
    expect(t1.bimestres['2'].notas.a1[`ag_${sala.codigo}_t1`]).toBe(10);
    expect(t2.bimestres['2'].notas.b1[`ag_${sala.codigo}_t2`]).toBe(0);
  });
});
