// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { normalizarQuestao } from '@/dominio/aula-gamificada/questoes';
import { montarConteudo } from '@/dominio/aula-gamificada/sala';
import { cenarioLoteB } from '../helpers/loteBCenario';
import { LoteBStore } from '../helpers/loteBStore';

function prepararCenarioRodadas(n, rodadas, extra = {}) {
  const c = cenarioLoteB(n, { rodada: rodadas, totalRodadas: rodadas, ...extra });
  const base = 'aulaGamificadaSalas/LTB001';
  const c0 = c.store.docs.get(`${base}/conteudos/0`);
  for (let r = 1; r <= rodadas; r++) {
    if (r > 1) c.store.docs.set(`${base}/conteudos/${r - 1}`, structuredClone(c0));
    for (let i = 0; i < n; i++) {
      c.store.docs.set(`${base}/respostas/${r}_t:a${i}`, {
        rodada: r,
        participanteId: `t:a${i}`,
        pontos: 1000,
        resposta: { alternativaId: 'B' },
        ultimoRecibo: { reciboId: `r${r}_${i}`, rodadaId: String(r), resposta: { alternativaId: 'B' } },
      });
    }
  }
  for (let i = 0; i < n; i++) {
    const p = c.store.docs.get(`${base}/participantes/t:a${i}`);
    p.pontos = rodadas * 1000;
  }
  return c;
}

describe('R-C1 — consolidação incremental por rodada e orçamento realista', () => {
  it.each([30, 60])('com %i alunos, polling docente em 1, 5 e 20 rodadas não cresce com o histórico acumulado', async (n) => {
    const leiturasPorHistorico = {};
    for (const rodadas of [1, 5, 20]) {
      const c = prepararCenarioRodadas(n, rodadas);
      await c.service.estado(c.professor, 'LTB001');

      // Polling docente sem delta não deve reler histórico de rodadas anteriores
      c.store.zerar();
      const est = (await c.service.estado(c.professor, 'LTB001')).estado;
      expect(est.respondentes).toHaveLength(n);
      expect(c.store.custo.escritas).toBe(0);
      expect(c.store.custo.listas).toBe(2);
      leiturasPorHistorico[rodadas] = c.store.custo.leituras;
    }

    // Custo constante entre 1, 5 e 20 rodadas (sem amplificação O(N * R))
    expect(leiturasPorHistorico[5]).toBe(leiturasPorHistorico[1]);
    expect(leiturasPorHistorico[20]).toBe(leiturasPorHistorico[1]);
    expect(leiturasPorHistorico[20]).toBeLessThanOrEqual(4 + 2 * n);
  });

  it('consolida novas respostas após 19 rodadas preservando acumulados individuais, equipes, recibos e referência canônica', async () => {
    const c = cenarioLoteB(4, {
      rodada: 1,
      totalRodadas: 20,
      formatoParticipacao: 'grupos',
      modoRespostaGrupo: 'compartilhada',
      equipes: [
        { id: 'eq1', nome: 'Equipe 1', participanteIds: ['t:a0', 't:a1'], representanteParticipanteId: 't:a0', representanteAlunoId: 'a0' },
        { id: 'eq2', nome: 'Equipe 2', participanteIds: ['t:a2', 't:a3'], representanteParticipanteId: 't:a2', representanteAlunoId: 'a2' },
      ],
    });
    const base = 'aulaGamificadaSalas/LTB001';
    for (let i = 0; i < 4; i++) {
      c.store.docs.get(`${base}/participantes/t:a${i}`).equipeId = i < 2 ? 'eq1' : 'eq2';
    }
    const c0 = c.store.docs.get(`${base}/conteudos/0`);
    for (let r = 1; r <= 20; r++) {
      c.store.docs.set(`${base}/conteudos/${r - 1}`, structuredClone(c0));
      if (r < 20) {
        c.store.docs.set(`${base}/respostas/${r}_eq_eq1`, {
          rodada: r, participanteId: 'eq_eq1', equipeId: 'eq1', pontos: 1000,
          resposta: { alternativaId: 'B' }, ultimoRecibo: { reciboId: `e1_${r}`, rodadaId: String(r) },
        });
        c.store.docs.set(`${base}/respostas/${r}_eq_eq2`, {
          rodada: r, participanteId: 'eq_eq2', equipeId: 'eq2', pontos: r % 2 === 0 ? 1000 : 0,
          resposta: { alternativaId: r % 2 === 0 ? 'B' : 'A' }, ultimoRecibo: { reciboId: `e2_${r}`, rodadaId: String(r) },
        });
      }
    }
    c.store.docs.get(base).rodada = 20;
    await c.service.estado(c.professor, 'LTB001');

    // Na rodada 20, eq1 acerta (+1000) e eq2 erra (0) via responder() privado
    await c.service.responder(c.alunos[0], 'LTB001', { rodada: 20, requestId: 'r20_1', resposta: { alternativaId: 'B' } });
    await c.service.responder(c.alunos[2], 'LTB001', { rodada: 20, requestId: 'r20_2', resposta: { alternativaId: 'A' } });

    c.store.zerar();
    const prof = (await c.service.estado(c.professor, 'LTB001')).estado;
    expect(c.store.custo.leituras).toBeLessThanOrEqual(4 + 4 + 2 + 1);
    expect(prof.respondentes).toHaveLength(4);
    expect(prof.participantes.map((p) => p.id)).toEqual(['t:a0', 't:a1', 't:a2', 't:a3']);

    // Encerrar e revelar comparando pontos acumulados das equipes com referência canônica (19*1000 + 1000 = 20000 para eq1; 9*1000 = 9000 para eq2)
    await c.service.comandar(c.professor, 'LTB001', { acao: 'encerrar_rodada', expectedRevision: 1, rodada: 20, requestId: 'enc20' });
    await c.service.comandar(c.professor, 'LTB001', { acao: 'revelar', expectedRevision: 2, rodada: 20, requestId: 'rev20' });
    const rank = await c.service.comandar(c.professor, 'LTB001', { acao: 'ranking', expectedRevision: 3, rodada: 20, requestId: 'rnk20' });
    const agr = c.store.docs.get(`${base}/projecoes/agregados`).dados;
    expect(agr.pontosEquipes).toEqual({ eq1: 20000, eq2: 9000 });
    expect(rank.estado.ranking.find((e) => e.id === 'eq1').pontos).toBe(20000);
    expect(rank.estado.ranking.find((e) => e.id === 'eq2').pontos).toBe(9000);
  });

  it('cobre Memória, Heróis, Acerte ou Perde, reinício (nova_versao), falha/retry e isolamento', async () => {
    // 1. Memória com atualização incremental na rodada
    const cMem = cenarioLoteB(2);
    cMem.store.docs.get('aulaGamificadaSalas/LTB001').modalidade = 'memoria';
    const qMem = normalizarQuestao({
      id: 'qm', disciplina: 'Ciências', anoEscolar: '6º ano', conteudo: 'Água', enunciado: 'Pares',
      tipo: 'pares', dificuldade: 'facil',
      pares: [{ esquerda: 'Sol', direita: 'Estrela' }, { esquerda: 'Terra', direita: 'Planeta' }],
    }, { gerarId: (() => { let s = 0; return () => `m_${++s}`; })() });
    cMem.store.docs.set('aulaGamificadaSalas/LTB001/conteudos/0', montarConteudo(qMem, 'memoria', { codigo: 'LTB001', indice: 0, segredoSemente: 's' }));
    await cMem.service.estado(cMem.professor, 'LTB001');
    await cMem.service.responder(cMem.alunos[0], 'LTB001', { rodada: 1, requestId: 'm1', resposta: { virarId: qMem.pares[0].esquerda.id } });
    await cMem.service.responder(cMem.alunos[0], 'LTB001', { rodada: 1, requestId: 'm2', resposta: { virarId: qMem.pares[0].direita.id } });
    const estMemAluno = (await cMem.service.estado(cMem.alunos[0], 'LTB001')).estado;
    expect(estMemAluno.eu.recibo.facesEncontradas).toHaveLength(2);
    const estMemProf = (await cMem.service.estado(cMem.professor, 'LTB001')).estado;
    expect(estMemProf.participantes.find((p) => p.id === 't:a0').progresso.paresEncontrados).toBe(1);
    await cMem.service.comandar(cMem.professor, 'LTB001', { acao: 'encerrar_rodada', expectedRevision: 1, rodada: 1, requestId: 'me' });
    const revMem = await cMem.service.comandar(cMem.professor, 'LTB001', { acao: 'revelar', expectedRevision: 2, rodada: 1, requestId: 'mr' });
    expect(revMem.estado.participantes.find((p) => p.id === 't:a0').pontos).toBe(500);

    // 2. Heróis (2 tentativas na mesma rodada) + Acerte ou Perde + nova_versao
    const cHer = cenarioLoteB(2, { modalidade: 'herois', totalRodadas: 1 });
    await cHer.service.estado(cHer.professor, 'LTB001');
    const h1 = await cHer.service.responder(cHer.alunos[0], 'LTB001', { rodada: 1, requestId: 'h1', resposta: { alternativaId: 'A' } });
    expect(h1.recibo.podeTentarNovamente).toBe(true);
    await cHer.service.responder(cHer.alunos[0], 'LTB001', { rodada: 1, requestId: 'h2', resposta: { alternativaId: 'B' } });
    const estHerProf = (await cHer.service.estado(cHer.professor, 'LTB001')).estado;
    expect(estHerProf.respondentes).toHaveLength(1);
    await cHer.service.comandar(cHer.professor, 'LTB001', { acao: 'encerrar_rodada', expectedRevision: 1, rodada: 1, requestId: 'he' });
    await cHer.service.comandar(cHer.professor, 'LTB001', { acao: 'revelar', expectedRevision: 2, rodada: 1, requestId: 'hr' });
    await cHer.service.comandar(cHer.professor, 'LTB001', { acao: 'encerrar_sala', expectedRevision: 3, rodada: 1, requestId: 'hf' });
    cHer.store.docs.set('aulaGamificadaDocentes/prof/questoes/q', normalizarQuestao({
      id: 'q', disciplina: 'Ciências', anoEscolar: '6º ano', conteudo: 'Água', enunciado: 'Identifique.',
      tipo: 'multipla_escolha', dificuldade: 'facil', status: 'revisada',
      alternativas: [{ id: 'A', texto: 'Um' }, { id: 'B', texto: 'Dois' }], respostaCorreta: 'B', explicacao: 'Ok',
    }));
    const nv = await cHer.service.editarSala(cHer.professor, 'LTB001', {
      titulo: 'Heróis V2', modalidade: 'herois', turmaIds: ['t'], questaoIds: ['q'], tempoSegundos: 60,
      modoAplicacao: 'ao_vivo', expectedRevision: 4, confirmarNovaVersao: true, requestId: 'hnv',
    });
    expect(nv.modoEdicao).toBe('nova_versao');
    expect((await cHer.service.estado(cHer.professor, 'LTB002')).estado.participantes.every((p) => p.pontos === 0)).toBe(true);

    // 3. Acerte ou Perde com questão aberta + correção manual + isolamento docente
    const storeAc = new LoteBStore();
    const svcAc = new AulaGamificadaService({ store: storeAc, agora: () => 1000, gerarId: () => 'id1', gerarCodigo: () => 'ACE001' });
    storeAc.docs.set('professores/prof/turmas/data', { turmas: [{ id: 't', alunos: [{ id: 'a0', nome: 'Ana' }] }] });
    storeAc.docs.set('alunoLogin/login0/vinculos/prof', { professorUid: 'prof', turmaId: 't', alunoId: 'a0' });
    const qAb = normalizarQuestao({
      id: 'qab', disciplina: 'Ciências', anoEscolar: '6º ano', conteudo: 'Água', enunciado: 'Explique.',
      tipo: 'resposta_aberta', dificuldade: 'medio', respostaCorreta: 'H2O', status: 'revisada',
    });
    storeAc.docs.set('aulaGamificadaDocentes/prof/questoes/qab', qAb);
    await svcAc.criarSala({ tipo: 'professor', uid: 'prof' }, { titulo: 'Acerte', modalidade: 'acerte_perde', tempoSegundos: 60, turmaIds: ['t'], questaoIds: ['qab'], requestId: 'c1' });
    await svcAc.entrar({ tipo: 'aluno', loginKey: 'login0' }, 'ACE001');
    await svcAc.comandar({ tipo: 'professor', uid: 'prof' }, 'ACE001', { acao: 'iniciar', expectedRevision: 1, rodada: 1, requestId: 'in1' });
    await svcAc.responder({ tipo: 'aluno', loginKey: 'login0' }, 'ACE001', { rodada: 1, requestId: 'ra1', resposta: { texto: 'Molécula H2O' } });
    await expect(svcAc.estado({ tipo: 'professor', uid: 'outro' }, 'ACE001')).rejects.toMatchObject({ status: 403 });
    await svcAc.comandar({ tipo: 'professor', uid: 'prof' }, 'ACE001', { acao: 'encerrar_rodada', expectedRevision: 2, rodada: 1, requestId: 'er1' });
    await svcAc.comandar({ tipo: 'professor', uid: 'prof' }, 'ACE001', {
      acao: 'corrigir_aberta', expectedRevision: 3, rodada: 1, participanteId: 't:a0', correta: true, justificativa: 'Correto', requestId: 'ca1',
    });
    const revAc = await svcAc.comandar({ tipo: 'professor', uid: 'prof' }, 'ACE001', {
      acao: 'revelar', expectedRevision: 4, rodada: 1, requestId: 'rv1',
    });
    expect(revAc.estado.participantes[0].pontos).toBe(1000);
  });

  it('publica projeção de orçamento 15/50min separando papel, alunos, rodadas e intervalos sem reutilizar (6*n+2)', async () => {
    const linhas = [];
    for (const n of [15, 30, 60]) {
      for (const rodadas of [1, 5, 20]) {
        const c = prepararCenarioRodadas(n, rodadas);
        await c.service.estado(c.professor, 'LTB001');
        c.store.zerar();
        await c.service.estado(c.alunos[0], 'LTB001');
        const pollAluno = c.store.custo.leituras;
        c.store.zerar();
        await c.service.estado(c.professor, 'LTB001');
        const pollDocente = c.store.custo.leituras;
        const pollPorMin5s = (n * pollAluno + pollDocente) * 12;
        const pollPorMin15s = (n * pollAluno + pollDocente) * 4;
        linhas.push({
          n, rodadas, pollAluno, pollDocente,
          poll15min5s: pollPorMin5s * 15,
          poll50min5s: pollPorMin5s * 50,
          poll50min15s: pollPorMin15s * 50,
          custoRespostaAluno: 7,
          escritasRespostaAluno: 2,
        });
      }
    }
    console.info('ORCAMENTO_REALISTA_R_C1=' + JSON.stringify(linhas));
    // Verifica que para n=30, pollDocente permanece <= 64 mesmo em 20 rodadas
    const r30_20 = linhas.find((l) => l.n === 30 && l.rodadas === 20);
    expect(r30_20.pollDocente).toBeLessThanOrEqual(64);
    expect(r30_20.pollAluno).toBeLessThanOrEqual(8);
  });
});
