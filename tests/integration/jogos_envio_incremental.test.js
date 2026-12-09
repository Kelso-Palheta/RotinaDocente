import { describe, expect, it } from 'vitest';
import { cenarioParcial } from '../helpers/jogosRemotosParciais';

describe('envio incremental de jogos: custo de escrita real', () => {
  it.each([true, false])('reabrir e repetir notas idênticas, incluindo zero (%s), não escreve documentos', async correta => {
    const c = await cenarioParcial(); await c.concluir(0, correta);
    const { previa } = await c.previa(); await c.confirmar(previa);
    const antes = structuredClone([...c.store.docs]);
    const n = c.store.custo.escritas;
    await c.relatorio();
    const { previa: repetida } = await c.previa();
    expect(repetida.alteracoes).toHaveLength(0);
    expect(repetida.linhasDetalhadas[0]).toMatchObject({ acao: 'sem_alteracao', notaAtual: correta ? 10 : 0 });
    expect(c.store.custo.escritas).toBe(n);
    expect([...c.store.docs]).toEqual(antes);
  });

  it('lote misto grava somente entrega nova e preserva ledger e entrega anteriores', async () => {
    const c = await cenarioParcial(); await c.concluir(0);
    const { previa } = await c.previa(); await c.confirmar(previa);
    const entregaPath = `entregas/ag_${c.sala.codigo}_t1_a1`;
    const entrega = structuredClone(c.store.docs.get(entregaPath));
    const estadoPath = `aulaGamificadaSalas/${c.sala.codigo}/avaliacao/estado`;
    const pid = previa.participanteIds[0];
    const anterior = structuredClone(c.store.docs.get(estadoPath).sincronizacaoParcial.porParticipante[pid]);
    await c.concluir(1);
    const { previa: misto } = await c.previa();
    expect(misto.alteracoes.map(a => a.alunoId)).toEqual(['a2']);
    const n = c.store.custo.escritas;
    const resultado = await c.confirmar(misto);
    expect(resultado.sincronizadas).toBe(1);
    expect(c.store.custo.escritas - n).toBe(4); // Diário, nova entrega, ledger e recibo.
    expect(c.store.docs.get(entregaPath)).toEqual(entrega);
    expect(c.store.docs.get(estadoPath).sincronizacaoParcial.porParticipante[pid]).toEqual(anterior);
  });

  it('nota já existente sem ledger é sem alteração, mas edição manual exige consentimento atual', async () => {
    const c = await cenarioParcial(); await c.concluir(0);
    const b = c.store.docs.get(c.diarioPath).turmas[0].bimestres[2];
    b.atividades.push({ id: `ag_${c.sala.codigo}_t1`, nome: 'Legado', max: 10 });
    b.notas.a1 = { [`ag_${c.sala.codigo}_t1`]: 10 };
    let n = c.store.custo.escritas;
    expect((await c.previa()).previa.alteracoes).toHaveLength(0);
    expect(c.store.custo.escritas).toBe(n);
    b.notas.a1[`ag_${c.sala.codigo}_t1`] = 6;
    const { previa } = await c.previa();
    expect(previa.conflitos).toHaveLength(1);
    n = c.store.custo.escritas;
    await expect(c.confirmar(previa)).rejects.toMatchObject({ status: 409 });
    expect(c.store.custo.escritas).toBe(n);
    await c.confirmar(previa, { confirmarSobrescrita: true });
  });

  it('destino diferente gera alteração mesmo quando o destino anterior já contém a nota', async () => {
    const c = await cenarioParcial(); await c.concluir(0);
    const { previa } = await c.previa(); await c.confirmar(previa);
    c.store.docs.get(c.diarioPath).turmas[0].bimestres[2].atividades.push({ id: 'outra', nome: 'Outro destino', max: 10 });
    const { previa: outra } = await c.previa({ colunaPorTurma: { t1: { atvId: 'outra' } } });
    expect(outra.alteracoes).toHaveLength(1);
  });
});

it('Diário canônico vazio não ressuscita turma de armazenamento legado', async () => {
  const c = await cenarioParcial(); await c.concluir(0);
  c.store.docs.set(`users/${c.professor.uid}/turmas/data`, structuredClone(c.store.docs.get(c.diarioPath)));
  c.store.docs.set(c.diarioPath, { revision: 2, turmas: [] });
  const n = c.store.custo.escritas;
  expect((await c.relatorio()).alunos[0].envioDiario.situacao).toBe('bloqueado');
  await expect(c.previa()).rejects.toMatchObject({ status: 422 });
  expect(c.store.custo.escritas).toBe(n);
});

it('relatório confere célula atual apesar de recibo antigo e revisão numérica idêntica não grava', async () => {
  const c = await cenarioParcial(); await c.concluir(0);
  const { previa } = await c.previa(); await c.confirmar(previa);
  const pid = previa.participanteIds[0];
  let r = await c.relatorio(); expect(r.alunos[0].envioDiario.situacao).toBe('sem_alteracao');
  await c.service.revisarNotaAvaliacao(c.professor, c.sala.codigo, { participanteId: pid, expectedRevision: r.revision, notaRevisada: 10, justificativa: 'Conferência sem alteração numérica', requestId: 'mesma_nota' });
  const n = c.store.custo.escritas;
  expect((await c.previa()).previa.alteracoes).toHaveLength(0);
  expect(c.store.custo.escritas).toBe(n);
  c.store.docs.get(c.diarioPath).turmas[0].bimestres[2].notas.a1[`ag_${c.sala.codigo}_t1`] = 4;
  r = await c.relatorio(); expect(r.alunos[0].envioDiario).toMatchObject({ situacao: 'revisado', notaAtual: 4 });
  const { previa: nova } = await c.previa();
  expect(nova.conflitos[0]).toMatchObject({ notaExistente: 4, notaNova: 10 });
});

it('confirmação de plano legado idêntico revalida snapshot e termina sem nenhuma escrita', async () => {
  const { createHash } = await import('node:crypto');
  const ordenar = v => Array.isArray(v) ? v.map(ordenar) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordenar(v[k])])) : v;
  const digest = v => createHash('sha256').update(JSON.stringify(ordenar(v))).digest('hex');
  const c = await cenarioParcial(); await c.concluir(0);
  const { previa } = await c.previa(); await c.confirmar(previa);
  const { previa: legada } = await c.previa();
  const { sala, conteudos, participantes, respostas, avalDoc } = await c.service.carregarDadosRelatorio(c.sala.codigo);
  const relatorio = await c.relatorio();
  // Formato da prévia privada anterior ao envio incremental, que persistia até lotes idênticos.
  const alunos = relatorio.alunos.filter(a => legada.participanteIds.includes(a.participanteId)).map(({ envioDiario: _envioDiario, ...a }) => a);
  const planoPath = `aulaGamificadaDocentes/${c.professor.uid}/requisicoes/prev_parcial_${legada.previaId}`;
  c.store.docs.set(planoPath, { tipo: 'prev_parcial', professorId: c.professor.uid, codigo: c.sala.codigo,
    snapshotHash: digest({ diarioPath: c.diarioPath, diario: c.store.docs.get(c.diarioPath), sala: { revision: sala.revision, fase: sala.fase, prazoEmMs: sala.prazoEmMs, avaliacao: sala.avaliacao }, conteudos,
      participantes: legada.participanteIds.map(id => participantes.find(p => p.id === id)), alunos,
      respostas: respostas.filter(r => legada.participanteIds.includes(r.participanteId)).sort((a, b) => String(a.id).localeCompare(String(b.id))) }),
    parametrosHash: digest({ participanteIds: legada.participanteIds, turmaIds: ['t1'], colunaPorTurma: {} }), previa: legada, criadoEmMs: 10000 });
  expect(avalDoc.sincronizacaoParcial).toBeTruthy();
  const n = c.store.custo.escritas;
  const resultado = await c.confirmar(legada);
  expect(resultado.sincronizadas).toBe(0);
  expect(resultado.semAlteracoes).toBe(true);
  expect(c.store.custo.escritas).toBe(n);
});

it('plano legado sem alteração mantém no retorno revisões efetivas fora do recorte sem gravar ledger', async () => {
  const { createHash } = await import('node:crypto');
  const ordenar = v => Array.isArray(v) ? v.map(ordenar) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordenar(v[k])])) : v;
  const digest = v => createHash('sha256').update(JSON.stringify(ordenar(v))).digest('hex');
  const c = await cenarioParcial(); await c.concluir(0); await c.concluir(1);
  const { previa } = await c.previa(); await c.confirmar(previa);
  const r = await c.relatorio(); const primeiro = r.alunos[0].participanteId, outro = r.alunos[1].participanteId;
  await c.service.revisarNotaAvaliacao(c.professor, c.sala.codigo, { participanteId: outro, expectedRevision: r.revision, notaRevisada: 8, justificativa: 'Revisão pendente de outro aluno', requestId: 'pendente_fora_lote' });
  const { previa: legada } = await c.previa({ participanteIds: [primeiro] });
  const { sala, conteudos, participantes, respostas } = await c.service.carregarDadosRelatorio(c.sala.codigo);
  const alunos = (await c.relatorio()).alunos.filter(a => legada.participanteIds.includes(a.participanteId)).map(({ envioDiario: _envioDiario, ...a }) => a);
  c.store.docs.set(`aulaGamificadaDocentes/${c.professor.uid}/requisicoes/prev_parcial_${legada.previaId}`, {
    tipo: 'prev_parcial', professorId: c.professor.uid, codigo: c.sala.codigo,
    snapshotHash: digest({ diarioPath: c.diarioPath, diario: c.store.docs.get(c.diarioPath), sala: { revision: sala.revision, fase: sala.fase, prazoEmMs: sala.prazoEmMs, avaliacao: sala.avaliacao }, conteudos,
      participantes: legada.participanteIds.map(id => participantes.find(p => p.id === id)), alunos,
      respostas: respostas.filter(r => legada.participanteIds.includes(r.participanteId)).sort((a, b) => String(a.id).localeCompare(String(b.id))) }),
    parametrosHash: digest({ participanteIds: legada.participanteIds, turmaIds: ['t1'], colunaPorTurma: {} }), previa: legada, criadoEmMs: 10000,
  });
  const antes = structuredClone([...c.store.docs]); const n = c.store.custo.escritas;
  const resultado = await c.confirmar(legada);
  expect(resultado.pendencias).toEqual([{ tipo: 'revisao_parcial_pendente', participanteId: outro }]);
  expect(c.store.custo.escritas).toBe(n); expect([...c.store.docs]).toEqual(antes);
});
