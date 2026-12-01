// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { LoteBStore } from '../helpers/loteBStore';

function criarCenarioCusto(numAlunos = 30) {
  const store = new LoteBStore();
  let t = 10_000;
  let seq = 0;
  const service = new AulaGamificadaService({
    store,
    agora: () => (t += 100),
    gerarCodigo: () => `CST${String(++seq).padStart(3, '0')}`,
    gerarId: () => `id_${++seq}`,
    geradorIA: async () => [],
  });

  const prof = { tipo: 'professor', uid: 'prof1' };
  const alunosTurma = Array.from({ length: numAlunos }, (_, i) => ({
    id: `a${i + 1}`,
    nome: `Estudante ${i + 1}`,
  }));
  store.docs.set('professores/prof1/turmas/data', {
    revision: 1,
    turmas: [
      {
        id: 't1',
        nome: 'Turma 1',
        anoLetivo: 2026,
        alunos: alunosTurma,
        bimestres: { 1: { atividades: [], notas: {} } },
      },
    ],
  });

  const questaoIds = [];
  for (let i = 1; i <= 5; i++) {
    const qid = `q${i}`;
    questaoIds.push(qid);
    store.docs.set(`aulaGamificadaDocentes/prof1/questoes/${qid}`, {
      id: qid,
      professorId: 'prof1',
      disciplina: 'Matemática',
      anoEscolar: '1º ano',
      conteudo: 'Álgebra',
      tipo: 'multipla_escolha',
      dificuldade: 'medio',
      status: 'revisada',
      revision: 1,
      enunciado: `Questão ${i}?`,
      alternativas: [
        { id: 'A', texto: 'Certa' },
        { id: 'B', texto: 'Errada' },
      ],
      respostaCorreta: 'A',
      explicacao: 'Explicação.',
    });
  }

  const atores = alunosTurma.map((a, idx) => {
    const lk = `lk_${idx + 1}`;
    store.docs.set(`alunoLogin/${lk}/vinculos/prof1`, {
      professorUid: 'prof1',
      turmaId: 't1',
      alunoId: a.id,
      revogado: false,
    });
    return { tipo: 'aluno', loginKey: lk, alunoId: a.id, turmaId: 't1', professorUid: 'prof1' };
  });

  return { store, service, prof, atores, questaoIds };
}

describe('P0-D: Orçamento completo de 2 turmas (30 alunos cada) com Lote B + polling espaçado', () => {
  it('mede operações canônicas, relatório, Diário, portal e projeta 15min/50min para 2 turmas', async () => {
    const { store, service, prof, atores, questaoIds } = criarCenarioCusto(30);

    store.zerar();
    const { sala } = await service.criarSala(prof, {
      titulo: 'Turma A',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      modoAplicacao: 'ao_vivo',
      turmaIds: ['t1'],
      questaoIds,
      tempoSegundos: 60,
      avaliacao: {
        tituloAtividade: 'Quiz',
        disciplina: 'Matemática',
        bimestre: '1',
        anoLetivo: '2026',
        valorMaximo: 10,
      },
      requestId: 'c_1',
    });
    const criarLeituras = store.custo.leituras;
    const criarEscritas = store.custo.escritas;

    store.zerar();
    for (let i = 0; i < atores.length; i++) {
      await service.entrar(atores[i], sala.codigo, { requestId: `e_${i}` });
    }
    const entrarLeituras = store.custo.leituras;
    const entrarEscritas = store.custo.escritas;

    store.zerar();
    let rev = 1;
    await service.comandar(prof, sala.codigo, { acao: 'iniciar', rodada: 1, expectedRevision: rev++, requestId: 'cmd_ini' });
    for (let r = 1; r <= 5; r++) {
      for (let i = 0; i < atores.length; i++) {
        await service.responder(atores[i], sala.codigo, { rodada: r, resposta: { alternativaId: 'A' }, requestId: `r_${r}_${i}` });
      }
      await service.comandar(prof, sala.codigo, { acao: 'encerrar_rodada', rodada: r, expectedRevision: rev++, requestId: `cmd_end_${r}` });
      await service.comandar(prof, sala.codigo, { acao: 'revelar', rodada: r, expectedRevision: rev++, requestId: `cmd_rev_${r}` });
      await service.comandar(prof, sala.codigo, { acao: 'ranking', rodada: r, expectedRevision: rev++, requestId: `cmd_rnk_${r}` });
      if (r < 5) {
        await service.comandar(prof, sala.codigo, { acao: 'proxima', rodada: r, expectedRevision: rev++, requestId: `cmd_prx_${r}` });
      }
    }
    await service.comandar(prof, sala.codigo, { acao: 'encerrar_sala', rodada: 5, expectedRevision: rev++, requestId: 'cmd_enc' });
    const jogoLeituras = store.custo.leituras;
    const jogoEscritas = store.custo.escritas;

    store.zerar();
    await service.estado(atores[0], sala.codigo);
    const pollAluno = store.custo.leituras;
    store.zerar();
    await service.estado(prof, sala.codigo);
    const pollDocente = store.custo.leituras;

    store.zerar();
    await service.relatorioSala(prof, sala.codigo);
    const relatorioLeituras = store.custo.leituras;
    const fin = await service.finalizarAvaliacao(prof, sala.codigo, { expectedRevision: rev, publicarPortal: true, requestId: 'fin_1' });
    const prev = await service.sincronizarDiario(prof, sala.codigo, { expectedRevision: fin.revision, dryRun: true, requestId: 'prev_1' });
    await service.sincronizarDiario(prof, sala.codigo, { expectedRevision: fin.revision, diarioRevisionEsperada: prev.previa.diarioRevision, dryRun: false, requestId: 'sync_1' });
    const fechamentoLeituras = store.custo.leituras - relatorioLeituras;
    const fechamentoEscritas = store.custo.escritas;

    const basePorTurmaLeituras = criarLeituras + entrarLeituras + jogoLeituras + relatorioLeituras + fechamentoLeituras;
    const basePorTurmaEscritas = criarEscritas + entrarEscritas + jogoEscritas + fechamentoEscritas;
    // Polling ao vivo espaçado: 15s aluno (4/min) e 10s docente (6/min)
    const pollingPorMinuto = 30 * 4 * pollAluno + 6 * pollDocente;
    const total1Turma15m = basePorTurmaLeituras + pollingPorMinuto * 15;
    const total2Turmas15m = total1Turma15m * 2;
    const total2Turmas50m = (basePorTurmaLeituras + pollingPorMinuto * 50) * 2;

    console.log('ORCAMENTO_DUAS_TURMAS_P0D=' + JSON.stringify({
      pollAluno,
      pollDocente,
      pollingPorMinuto,
      basePorTurmaLeituras,
      basePorTurmaEscritas,
      total1Turma15m,
      total2Turmas15m,
      total2Turmas50m,
      escritas2Turmas: basePorTurmaEscritas * 2,
    }));

    expect(pollAluno).toBeLessThanOrEqual(8);
    expect(pollDocente).toBeLessThanOrEqual(3);
    // 2 turmas x 15 min com polling 15s/10s cabe com folga no limite diário gratuito de 50k leituras e 20k escritas
    expect(total2Turmas15m).toBeLessThan(50_000);
    expect(basePorTurmaEscritas * 2).toBeLessThan(20_000);
  });
});
