import { describe, expect, it } from 'vitest';
import { cenarioParcial } from '../helpers/jogosRemotosParciais';

describe('jogos remotos: notas parciais sem encerramento', () => {
  it('calcula todas questões congeladas somente para concluído; pendente e ausente ficam sem nota', async () => {
    const c = await cenarioParcial(); await c.concluir(0);
    await c.service.entrar(c.alunos[1], c.sala.codigo); await c.responder(1, 1);
    const r = await c.relatorio();
    expect(r.alunos[0]).toMatchObject({ concluida: true, elegiveis: 2, notaFinal: 10 });
    expect(r.alunos[1]).toMatchObject({ concluida: false, situacao: 'em_andamento', notaFinal: null });
    expect(r.alunos[2]).toMatchObject({ concluida: false, situacao: 'nao_participou', notaFinal: null });
    expect(r.resumoTurma).toMatchObject({ concluidos: 1, pendentes: 2 });
    await expect(c.service.relatorioSala(c.alunos[1], c.sala.codigo)).rejects.toMatchObject({ status: 403 });
  });

  it('revisa concluído com justificativa e auditoria; recusa pendente sem escrita', async () => {
    const c = await cenarioParcial(); await c.concluir(0);
    const r = await c.relatorio();
    const body = { expectedRevision: r.revision, notaRevisada: 7, justificativa: 'Critério docente revisto', requestId: 'rev_1' };
    const antes = c.store.custo.escritas;
    await expect(c.service.revisarNotaAvaliacao(c.professor, c.sala.codigo, { ...body, participanteId: r.alunos[1].participanteId })).rejects.toMatchObject({ status: 409 });
    expect(c.store.custo.escritas).toBe(antes);
    const res = await c.service.revisarNotaAvaliacao(c.professor, c.sala.codigo, { ...body, participanteId: r.alunos[0].participanteId });
    expect(res.relatorio.alunos[0].notaFinal).toBe(7);
    expect(res.relatorio.auditoria).toEqual(expect.arrayContaining([expect.objectContaining({ professorId: c.professor.uid, justificativa: body.justificativa })]));
  });

  it('envia seleção congelada, preserva sala/prazo/pendentes; conclusão tardia só entra em novo lote', async () => {
    const c = await cenarioParcial(); await c.concluir(0);
    await c.service.entrar(c.alunos[1], c.sala.codigo); await c.responder(1, 1);
    const salaAntes = structuredClone(c.store.docs.get(`aulaGamificadaSalas/${c.sala.codigo}`));
    const ausenteAntes = structuredClone((await c.relatorio()).alunos[2]);
    const { previa } = await c.previa(); expect(previa.linhasDetalhadas).toHaveLength(1);
    expect(previa).toMatchObject({ parcial: true, salaRevision: salaAntes.revision });
    await c.avancar(1, 1); await c.responder(1, 2); await c.avancar(1, 2);
    const resultado = await c.confirmar(previa, { requestId: 'replay_seguro' }); expect(resultado.sincronizadas).toBe(1);
    const diario = c.store.docs.get(c.diarioPath); const coluna = `ag_${c.sala.codigo}_t1`;
    expect(diario.turmas[0].bimestres[2].notas).toEqual({ a1: { [coluna]: 10 } });
    expect(c.store.docs.get(`aulaGamificadaSalas/${c.sala.codigo}`)).toEqual(salaAntes);
    expect((await c.relatorio()).alunos[2]).toEqual(ausenteAntes);
    expect(c.store.docs.get(`aulaGamificadaSalas/${c.sala.codigo}/avaliacao/estado`).finalizada).not.toBe(true);
    expect([...c.store.docs.keys()].filter(k => k.startsWith('aulaGamificadaPortal/'))).toEqual([]);
    expect(c.store.docs.get(`entregas/ag_${c.sala.codigo}_t1_a1`)).toMatchObject({ status: 'corrigido', notaFinal: 10 });
    expect(c.store.docs.has(`entregas/ag_${c.sala.codigo}_t1_a2`)).toBe(false);
    const escritas = c.store.custo.escritas; await c.confirmar(previa, { requestId: 'replay_seguro' }); expect(c.store.custo.escritas).toBe(escritas);
    await expect(c.confirmar(previa, { requestId: 'replay_seguro', participanteIds: [] })).rejects.toMatchObject({ status: 409 });
    const { previa: segundo } = await c.previa(); await c.confirmar(segundo);
    expect(c.store.docs.get(c.diarioPath).turmas[0].bimestres[2].notas.a2[coluna]).toBe(10);
    expect(c.store.docs.get(c.diarioPath).turmas[0].bimestres[2].atividades).toHaveLength(1);
    await c.service.entrar(c.alunos[2], c.sala.codigo); await expect(c.responder(2, 1)).resolves.toBeTruthy();
  });

  it('nega lote vazio, seleção inelegível/adulterada e remoção de ausentes sem escrita', async () => {
    const c = await cenarioParcial(); let n = c.store.custo.escritas;
    await expect(c.previa()).rejects.toMatchObject({ status: 422 }); expect(c.store.custo.escritas).toBe(n);
    await c.concluir(0); const r = await c.relatorio();
    for (const extra of [{ participanteIds: [] }, { participanteIds: [r.alunos[1].participanteId] }, { reconciliarAusentes: true }, { zerarAusentes: true }]) {
      n = c.store.custo.escritas; await expect(c.previa(extra)).rejects.toMatchObject({ status: 422 }); expect(c.store.custo.escritas).toBe(n);
    }
    const { previa } = await c.previa(); n = c.store.custo.escritas;
    await expect(c.confirmar(previa, { participanteIds: [r.alunos[0].participanteId, r.alunos[1].participanteId] })).rejects.toMatchObject({ status: 409 });
    await expect(c.confirmar(previa, { previaId: undefined })).rejects.toMatchObject({ status: 409 });
    expect(c.store.custo.escritas).toBe(n);
  });

  it.each(['nota', 'matricula', 'ano', 'escala'])('recusa prévia obsoleta por %s sem escrita', async tipo => {
    const c = await cenarioParcial(); await c.concluir(0); const { previa } = await c.previa();
    const d = c.store.docs.get(c.diarioPath); const turma = d.turmas[0];
    if (tipo === 'nota') turma.bimestres[2].notas.a1 = { qualquer: 3 };
    if (tipo === 'matricula') turma.alunos = turma.alunos.filter(a => a.id !== 'a1');
    if (tipo === 'ano') turma.anoLetivo = 2027;
    if (tipo === 'escala') turma.bimestres[2].atividades.push({ id: `ag_${c.sala.codigo}_t1`, max: 5 });
    const n = c.store.custo.escritas;
    await expect(c.confirmar(previa)).rejects.toMatchObject({ status: expect.any(Number) }); expect(c.store.custo.escritas).toBe(n);
  });

  it('zero legítimo e sobrescrita confirmada preservam nota de pendente', async () => {
    const c = await cenarioParcial(); await c.concluir(0, false);
    const coluna = `ag_${c.sala.codigo}_t1`; const b = c.store.docs.get(c.diarioPath).turmas[0].bimestres[2];
    b.atividades.push({ id: coluna, nome: 'Parcial', max: 10 }); b.notas = { a1: { [coluna]: 8 }, a2: { [coluna]: 6 } };
    const { previa } = await c.previa(); expect(previa.linhasDetalhadas).toEqual([expect.objectContaining({ notaAtual: 8, notaNova: 0 })]);
    const n = c.store.custo.escritas; await expect(c.confirmar(previa)).rejects.toMatchObject({ status: 409 }); expect(c.store.custo.escritas).toBe(n);
    await c.confirmar(previa, { confirmarSobrescrita: true });
    expect(c.store.docs.get(c.diarioPath).turmas[0].bimestres[2].notas).toEqual({ a1: { [coluna]: 0 }, a2: { [coluna]: 6 } });
    await expect(c.service.sincronizarDiario({ tipo: 'professor', uid: 'outro' }, c.sala.codigo, { parcial: true, dryRun: true, requestId: 'outro' })).rejects.toMatchObject({ status: 403 });
  });

  it('confirmações simultâneas do mesmo request são idempotentes; outro request exige nova prévia', async () => {
    const c = await cenarioParcial(); await c.concluir(0); const { previa } = await c.previa();
    const [a, b] = await Promise.all([c.confirmar(previa, { requestId: 'concorrente' }), c.confirmar(previa, { requestId: 'concorrente' })]);
    expect(a).toEqual(b); expect(c.store.docs.get(c.diarioPath).revision).toBe(2);
    const n = c.store.custo.escritas;
    await expect(c.confirmar(previa, { requestId: 'outro_lote' })).rejects.toMatchObject({ status: 409 });
    expect(c.store.custo.escritas).toBe(n);
  });

  it('revisão após prévia e coluna/turma adulteradas exigem nova prévia', async () => {
    const c = await cenarioParcial(); await c.concluir(0); const { previa } = await c.previa();
    for (const extra of [{ turmaIds: ['t1', 'outra'] }, { colunaPorTurma: { t1: { nomeColuna: 'Outra coluna' } } }]) {
      const n = c.store.custo.escritas; await expect(c.confirmar(previa, extra)).rejects.toMatchObject({ status: expect.any(Number) }); expect(c.store.custo.escritas).toBe(n);
    }
    await c.service.revisarNotaAvaliacao(c.professor, c.sala.codigo, { expectedRevision: previa.salaRevision, participanteId: previa.participanteIds[0],
      notaRevisada: 9, justificativa: 'Revisão após gerar prévia', requestId: 'revisao_obsoleta' });
    const n = c.store.custo.escritas; await expect(c.confirmar(previa)).rejects.toMatchObject({ status: 409 }); expect(c.store.custo.escritas).toBe(n);
  });

  it('turma arquivada não tem matrícula vigente para novo lote parcial', async () => {
    const c = await cenarioParcial(); await c.concluir(0);
    c.store.docs.get(c.diarioPath).turmas[0].arquivada = true;
    const n = c.store.custo.escritas;
    await expect(c.previa()).rejects.toMatchObject({ status: 422 }); expect(c.store.custo.escritas).toBe(n);
  });

  it.each(['matricula', 'ano', 'escala'])('valida %s já na criação da prévia sem escrita', async tipo => {
    const c = await cenarioParcial(); await c.concluir(0); const turma = c.store.docs.get(c.diarioPath).turmas[0];
    if (tipo === 'matricula') turma.alunos = turma.alunos.filter(a => a.id !== 'a1');
    if (tipo === 'ano') turma.anoLetivo = 2027;
    if (tipo === 'escala') turma.bimestres[2].atividades.push({ id: `ag_${c.sala.codigo}_t1`, max: 5 });
    const n = c.store.custo.escritas; await expect(c.previa()).rejects.toMatchObject({ status: 422 }); expect(c.store.custo.escritas).toBe(n);
  });

  it('seleção explícita de subconjunto não inclui outros concluídos', async () => {
    const c = await cenarioParcial(); await c.concluir(0); await c.concluir(1);
    const r = await c.relatorio(); const { previa } = await c.previa({ participanteIds: [r.alunos[1].participanteId] });
    expect(previa.linhasDetalhadas.map(l => l.alunoId)).toEqual(['a2']); await c.confirmar(previa);
    expect(Object.keys(c.store.docs.get(c.diarioPath).turmas[0].bimestres[2].notas)).toEqual(['a2']);
    expect(c.store.docs.has(`entregas/ag_${c.sala.codigo}_t1_a1`)).toBe(false);
  });
});
