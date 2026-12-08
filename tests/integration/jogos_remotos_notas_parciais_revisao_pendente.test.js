import { expect, it } from 'vitest';
import { cenarioParcial } from '../helpers/jogosRemotosParciais';

it('revisões de lotes anteriores preservam recibos e pendências até o reenvio de cada participante', async () => {
  const c = await cenarioParcial(); await c.concluir(0); await c.concluir(1);
  const pids = (await c.relatorio()).alunos.slice(0, 2).map(a => a.participanteId);
  for (const pid of pids) { const { previa } = await c.previa({ participanteIds: [pid] }); await c.confirmar(previa); }
  const revisar = async (i, requestId) => c.service.revisarNotaAvaliacao(c.professor, c.sala.codigo, {
    participanteId: pids[i], expectedRevision: (await c.relatorio()).revision, notaRevisada: 7 + i, justificativa: 'Revisão docente após envio parcial', requestId,
  });
  const r = await revisar(0, 'rev_lote_anterior');
  expect(r.relatorio.sincronizacaoParcial.porParticipante).toMatchObject({ [pids[0]]: { notaEnviada: 10 }, [pids[1]]: { notaEnviada: 10 } });
  expect(r.relatorio.sincronizacaoParcial.pendentesRevisao).toEqual([pids[0]]);
  expect(r.relatorio.pendenciasAtualizacao.diarioPendente).toBe(true);
  const replay = await c.service.revisarNotaAvaliacao(c.professor, c.sala.codigo, {
    participanteId: pids[0], expectedRevision: r.revision - 1, notaRevisada: 7, justificativa: 'Revisão docente após envio parcial', requestId: 'rev_lote_anterior',
  });
  expect(replay.relatorio.sincronizacaoParcial).toEqual(r.relatorio.sincronizacaoParcial);
  expect(replay.relatorio.pendenciasAtualizacao).toEqual(r.relatorio.pendenciasAtualizacao);
  await revisar(1, 'rev_segundo_lote');
  let atual = await c.relatorio(); expect(atual.sincronizacaoParcial.pendentesRevisao).toEqual(pids);
  const { previa: previaAna } = await c.previa({ participanteIds: [pids[0]] }); await c.confirmar(previaAna, { confirmarSobrescrita: true });
  atual = await c.relatorio();
  expect(atual.sincronizacaoParcial.pendentesRevisao).toEqual([pids[1]]);
  expect(atual.pendenciasAtualizacao.diarioPendente).toBe(true);
  expect(atual.sincronizacaoParcial.porParticipante).toMatchObject({ [pids[0]]: { notaEnviada: 7, versaoRevisao: 1 }, [pids[1]]: { notaEnviada: 10, versaoRevisao: 0 } });
  const { previa: previaBruno } = await c.previa({ participanteIds: [pids[1]] }); await c.confirmar(previaBruno, { confirmarSobrescrita: true });
  atual = await c.relatorio(); expect(atual.sincronizacaoParcial.pendentesRevisao).toEqual([]);
  expect(atual.pendenciasAtualizacao.diarioPendente).toBe(false);
  expect(c.store.docs.get(c.diarioPath).turmas[0].bimestres[2].notas).toEqual({ a1: { ag_PAR123_t1: 7 }, a2: { ag_PAR123_t1: 8 } });
});
