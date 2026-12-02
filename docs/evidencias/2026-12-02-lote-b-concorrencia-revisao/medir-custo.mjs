import { cenarioLoteB } from '../../../tests/helpers/loteBCenario.js';
for (const rodadas of [1, 5, 20]) {
  const c = cenarioLoteB(30, { rodada: rodadas, totalRodadas: rodadas });
  const root = 'aulaGamificadaSalas/LTB001';
  c.store.docs.set(`${root}/conteudos/${rodadas - 1}`, c.store.docs.get(`${root}/conteudos/0`));
  for (let r = 1; r <= rodadas; r++) for (let i = 0; i < 30; i++) {
    c.store.docs.set(`${root}/respostas/${r}_t:a${i}`, {
      id: `${r}_t:a${i}`, rodada: r, participanteId: `t:a${i}`, pontos: 1000,
      resposta: { alternativaId: 'B' },
      ultimoRecibo: { reciboId: `r${r}_${i}`, rodadaId: String(r), resposta: { alternativaId: 'B' } },
    });
  }
  await c.service.estado(c.professor, 'LTB001');
  c.store.zerar();
  await c.service.estado(c.professor, 'LTB001');
  console.log(JSON.stringify({ rodadas, n: 30, custo: c.store.custo }));
}
