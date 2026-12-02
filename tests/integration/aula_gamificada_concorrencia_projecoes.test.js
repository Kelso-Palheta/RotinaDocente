// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { cenarioLoteB } from '../helpers/loteBCenario';

describe('Lote B — desacoplamento de recebimento e projeções concorrentes', () => {
  it('responder() grava apenas documentos privados (2 escritas, 0 em sala/projeções) e estado(professor) consolida em lote', async () => {
    const c = cenarioLoteB(5);
    await c.service.estado(c.professor, 'LTB001');
    const versaoInicial = c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura;
    expect(versaoInicial).toBe(1);

    c.store.zerar();
    const r0 = await c.service.responder(c.alunos[0], 'LTB001', {
      rodada: 1,
      requestId: 'resp_0',
      resposta: { alternativaId: 'B' },
    });
    expect(r0.recibo.status).toBe('confirmado');
    // Apenas respostas/{r}_{id} e participantes/{id} -> 2 escritas privadas, 0 listas
    expect(c.store.custo.listas).toBe(0);
    expect(c.store.custo.escritas).toBe(2);
    expect(c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura).toBe(versaoInicial);

    // Demais alunos respondem sem alterar sala/projeções
    await Promise.all(
      c.alunos.slice(1).map((a, idx) =>
        c.service.responder(a, 'LTB001', {
          rodada: 1,
          requestId: `resp_${idx + 1}`,
          resposta: { alternativaId: 'B' },
        }),
      ),
    );
    expect(c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura).toBe(versaoInicial);

    // estado(professor) consolida todas as 5 respostas em um único lote (+1 versaoLeitura)
    const profEstado = (await c.service.estado(c.professor, 'LTB001')).estado;
    expect(profEstado.respondentes).toHaveLength(5);
    expect(c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura).toBe(versaoInicial + 1);

    // Novo estado(professor) sem novas respostas não reescreve projeções
    c.store.zerar();
    const profSemDelta = (await c.service.estado(c.professor, 'LTB001')).estado;
    expect(profSemDelta.respondentes).toHaveLength(5);
    expect(c.store.custo.escritas).toBe(0);
    expect(c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura).toBe(versaoInicial + 1);

    // estado(aluno) preserva O(1): <= 8 leituras, 0 listagens, 0 escritas
    c.store.zerar();
    const alunoEstado = (await c.service.estado(c.alunos[0], 'LTB001')).estado;
    expect(alunoEstado.eu.recibo.reciboId).toBe(r0.recibo.reciboId);
    expect(c.store.custo.listas).toBe(0);
    expect(c.store.custo.escritas).toBe(0);
    expect(c.store.custo.leituras).toBeLessThanOrEqual(8);
  });

  it('idempotência antes e depois da consolidação devolve o mesmo recibo sem duplicar pontos ou respondentes', async () => {
    const c = cenarioLoteB(2);
    await c.service.estado(c.professor, 'LTB001');

    const first = await c.service.responder(c.alunos[0], 'LTB001', {
      rodada: 1,
      requestId: 'idem_0',
      resposta: { alternativaId: 'B' },
    });

    // Replay antes da consolidação
    c.store.zerar();
    const replayAntes = await c.service.responder(c.alunos[0], 'LTB001', {
      rodada: 1,
      requestId: 'idem_0',
      resposta: { alternativaId: 'B' },
    });
    expect(replayAntes.recibo).toEqual(first.recibo);
    expect(c.store.custo.escritas).toBe(0);

    // Consolida
    const est1 = (await c.service.estado(c.professor, 'LTB001')).estado;
    expect(est1.respondentes).toHaveLength(1);
    const versaoPos = c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura;

    // Replay após a consolidação
    c.store.zerar();
    const replayDepois = await c.service.responder(c.alunos[0], 'LTB001', {
      rodada: 1,
      requestId: 'idem_0',
      resposta: { alternativaId: 'B' },
    });
    expect(replayDepois.recibo).toEqual(first.recibo);
    expect(c.store.custo.escritas).toBe(0);
    expect(c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura).toBe(versaoPos);
  });

  it('recupera respostas confirmadas após falha transitória na consolidação docente sem perder dados', async () => {
    const c = cenarioLoteB(3);
    await c.service.estado(c.professor, 'LTB001');

    await Promise.all(
      c.alunos.map((a, i) =>
        c.service.responder(a, 'LTB001', {
          rodada: 1,
          requestId: `rec_${i}`,
          resposta: { alternativaId: 'B' },
        }),
      ),
    );

    // Simula falha transitória durante a consolidação em estado(professor)
    const origTx = c.store.transaction.bind(c.store);
    let falhar = true;
    c.store.transaction = (fn, opts) => {
      if (falhar) {
        falhar = false;
        return Promise.reject(Object.assign(new Error('Falha transitória simulada'), { status: 503 }));
      }
      return origTx(fn, opts);
    };

    await expect(c.service.estado(c.professor, 'LTB001')).rejects.toMatchObject({ status: 503 });

    // Tentativa seguinte consolida todas as 3 respostas confirmadas sem perda
    const recuperado = (await c.service.estado(c.professor, 'LTB001')).estado;
    expect(recuperado.respondentes).toHaveLength(3);
  });

  it('comandar (encerrar, revelar, encerrar_sala) imediato após responder sem estado(professor) prévio lê canônicos e sincroniza notas', async () => {
    const c = cenarioLoteB(3, {
      finalidade: 'avaliativa',
      avaliacao: {
        anoLetivo: 2026,
        bimestre: '1',
        disciplina: 'Ciências',
        conteudo: 'Água',
        valorPontos: 10,
        modoNota: 'proporcional_acertos',
        atividadeId: 'ativ_lote_b',
        atividadeNome: 'Quiz Lote B',
      },
      totalRodadas: 1,
    });
    c.store.docs.set('professores/prof/turmas/data', {
      turmas: [
        {
          id: 't',
          anoLetivo: 2026,
          alunos: c.alunos.map((_, i) => ({ id: `a${i}`, nome: `Aluno ${i}` })),
          bimestres: {
            1: {
              atividades: [{ id: 'ativ_lote_b', nome: 'Quiz Lote B', max: 10 }],
              notas: {},
            },
          },
        },
      ],
    });
    await c.service.estado(c.professor, 'LTB001');

    // Alunos respondem (2 certas 'B', 1 errada 'A') sem chamar estado(professor) antes do comando
    await c.service.responder(c.alunos[0], 'LTB001', { rodada: 1, requestId: 'n0', resposta: { alternativaId: 'B' } });
    await c.service.responder(c.alunos[1], 'LTB001', { rodada: 1, requestId: 'n1', resposta: { alternativaId: 'B' } });
    await c.service.responder(c.alunos[2], 'LTB001', { rodada: 1, requestId: 'n2', resposta: { alternativaId: 'A' } });

    const rEnc = await c.service.comandar(c.professor, 'LTB001', {
      acao: 'encerrar_rodada',
      expectedRevision: 1,
      rodada: 1,
      requestId: 'cmd_enc',
    });
    expect(rEnc.estado.respondentes).toHaveLength(3);

    await c.service.comandar(c.professor, 'LTB001', {
      acao: 'revelar',
      expectedRevision: 2,
      rodada: 1,
      requestId: 'cmd_rev',
    });
    const rFim = await c.service.comandar(c.professor, 'LTB001', {
      acao: 'encerrar_sala',
      expectedRevision: 3,
      rodada: 1,
      requestId: 'cmd_fim',
    });
    expect(rFim.estado.sala.fase).toBe('encerrada');
    expect(rFim.estado.ranking.map((p) => p.pontos)).toEqual([1000, 1000, 0]);

    // Em fase encerrada, estado(professor) e estado(aluno) leem em O(1) sem listagens
    c.store.zerar();
    await c.service.estado(c.professor, 'LTB001');
    expect(c.store.custo.listas).toBe(0);
    expect(c.store.custo.leituras).toBeLessThanOrEqual(3);
  });
});
