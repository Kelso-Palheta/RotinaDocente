// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';
import { criarHandlerRevisaoAutonoma } from '@/infraestrutura/revisao-autonoma/httpServidor';
import { LoteBStore } from '../helpers/loteBStore';

const ANA = { tipo: 'aluno', loginKey: 'a'.repeat(64) };
const OUTRA = { tipo: 'aluno', loginKey: 'b'.repeat(64) };

function reqHttp(path, { method = 'GET', body = null, ator = ANA.loginKey } = {}) {
  return new Request(`http://localhost/api/revisao-autonoma/${path}`, {
    method,
    headers: {
      origin: 'http://localhost',
      'x-aluno': ator,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function criarAmbiente({ f = 25, m = 20, d = 15, serie = '8º ano', textoExtra = '' } = {}) {
  const store = new LoteBStore();
  let seq = 0;
  const service = new RevisaoAutonomaService({ store, agora: () => 10_000, gerarId: () => `r13_${++seq}` });

  store.docs.set('professores/p1/turmas/data', {
    turmas: [{ id: 't1', nome: 'Turma 1', alunos: [{ id: 'a1', nome: 'Ana' }] }],
  });
  store.docs.set(`alunoLogin/${ANA.loginKey}/vinculos/p1`, { professorUid: 'p1', turmaId: 't1', alunoId: 'a1' });

  const add = (nivel, count) => {
    for (let i = 1; i <= count; i++) {
      const id = `q_${nivel}_${i}`;
      store.docs.set(`aulaGamificadaDocentes/p1/questoes/${id}`, {
        id,
        professorId: 'p1',
        disciplina: 'Ciências',
        anoEscolar: serie,
        conteudo: 'Ecologia',
        dificuldade: nivel,
        tipo: 'multipla_escolha',
        status: 'revisada',
        revisaoAutonomaLiberada: true,
        turmaIdsRevisaoAutonoma: ['t1'],
        revision: 1,
        enunciado: `Enunciado ${id}${textoExtra}`,
        alternativas: [{ id: 'A', texto: 'Certa' }, { id: 'B', texto: 'Errada' }],
        respostaCorreta: 'A',
        explicacao: `Explicação ${id}`,
      });
    }
  };
  add('facil', f);
  add('medio', m);
  add('dificil', d);

  const handler = criarHandlerRevisaoAutonoma({
    service,
    autenticar: async (req) => ({ tipo: 'aluno', loginKey: req.headers.get('x-aluno') || ANA.loginKey }),
  });

  return { store, service, handler };
}

describe('Revisão autônoma Lote A — correções R1 (reforço legado) e limites/conclusão V2', () => {
  it('R1: schema 1 concluída com erros + repetirSessaoId + usarTodas:true grava todos os erros sem snapshot vazio, retoma 200 e preserva auth/idempotência', async () => {
    const { store, handler } = criarAmbiente({ f: 6, m: 2, d: 2 });
    const base = { professorId: 'p1', disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia' };

    // 1. Cria e conclui sessão legada real (schema 1) errando 3 questões de propósito
    const resOrig = await handler(reqHttp('sessoes', {
      method: 'POST',
      body: { ...base, dificuldade: 'facil', quantidade: 4, requestId: 'leg_orig' },
    }));
    expect(resOrig.status).toBe(200);
    let atual = (await resOrig.json()).sessao;
    expect(atual.schema).toBeUndefined();

    for (let i = 0; i < 4; i++) {
      const alt = i < 3 ? 'B' : 'A';
      const resp = await handler(reqHttp(`sessoes/${atual.id}/responder`, {
        method: 'POST',
        body: { questaoId: atual.questao.id, alternativaId: alt, expectedRevision: atual.revision, requestId: `r_${i}` },
      }));
      expect(resp.status).toBe(200);
      const rBody = await resp.json();
      const av = await handler(reqHttp(`sessoes/${atual.id}/avancar`, {
        method: 'POST',
        body: { expectedRevision: rBody.sessao.revision, requestId: `a_${i}` },
      }));
      expect(av.status).toBe(200);
      atual = (await av.json()).sessao;
    }
    expect(atual.fase).toBe('concluida');
    expect(atual.erros).toBe(3);

    // 2. Repetir erros da sessão legada enviando usarTodas: true via HTTP real
    const resRep = await handler(reqHttp('sessoes', {
      method: 'POST',
      body: { ...base, dificuldade: 'facil', usarTodas: true, repetirSessaoId: atual.id, requestId: 'leg_rep_todas' },
    }));
    expect(resRep.status).toBe(200);
    const { sessao: repetida } = await resRep.json();
    expect(repetida.total).toBe(3);
    expect(repetida.usarTodas).toBe(true);
    expect(repetida.questao).not.toBeNull();
    expect(JSON.stringify(repetida)).not.toContain('respostaCorreta');
    expect(JSON.stringify(repetida)).not.toContain('Explicação');

    const salva = store.docs.get(`revisaoAutonomaAlunos/${ANA.loginKey}/sessoes/${repetida.id}`);
    expect(salva.questoes).toHaveLength(3);

    // 3. Idempotência com mesmo requestId e conflito 409 com parâmetros distintos
    const resReplay = await handler(reqHttp('sessoes', {
      method: 'POST',
      body: { ...base, dificuldade: 'facil', usarTodas: true, repetirSessaoId: atual.id, requestId: 'leg_rep_todas' },
    }));
    expect(resReplay.status).toBe(200);
    expect((await resReplay.json()).sessao.id).toBe(repetida.id);

    const resConflito = await handler(reqHttp('sessoes', {
      method: 'POST',
      body: { ...base, dificuldade: 'facil', usarTodas: false, quantidade: 2, repetirSessaoId: atual.id, requestId: 'leg_rep_todas' },
    }));
    expect(resConflito.status).toBe(409);

    // 4. Retomada GET retorna HTTP 200 e bloqueia outra conta (404)
    const resGet = await handler(reqHttp(`sessoes/${repetida.id}`));
    expect(resGet.status).toBe(200);
    expect((await resGet.json()).sessao.id).toBe(repetida.id);

    const resOutra = await handler(reqHttp(`sessoes/${repetida.id}`, { ator: OUTRA.loginKey }));
    expect(resOutra.status).toBe(404);

    // 5. Conclui integralmente a sessão de reforço e verifica recusa após revogação
    let ref = repetida;
    for (let i = 0; i < 3; i++) {
      const r = await handler(reqHttp(`sessoes/${ref.id}/responder`, {
        method: 'POST',
        body: { questaoId: ref.questao.id, alternativaId: 'A', expectedRevision: ref.revision, requestId: `ref_r_${i}` },
      }));
      expect(r.status).toBe(200);
      const a = await handler(reqHttp(`sessoes/${ref.id}/avancar`, {
        method: 'POST',
        body: { expectedRevision: (await r.json()).sessao.revision, requestId: `ref_a_${i}` },
      }));
      expect(a.status).toBe(200);
      ref = (await a.json()).sessao;
    }
    expect(ref.fase).toBe('concluida');
    expect(ref.acertos).toBe(3);

    // 6. Revogação bloqueia nova criação / retomada
    store.docs.get(`alunoLogin/${ANA.loginKey}/vinculos/p1`).revogado = true;
    const resGetRev = await handler(reqHttp(`sessoes/${repetida.id}`));
    expect(resGetRev.status).toBe(403);
  });

  it('R1: reforço de sessão sem erros elegíveis ou acima de 60 retorna 422 sem gravar sessão vazia', async () => {
    const { store, handler } = criarAmbiente({ f: 5, m: 0, d: 0 });
    const base = { professorId: 'p1', disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia' };
    const rOrig = await handler(reqHttp('sessoes', {
      method: 'POST',
      body: { ...base, dificuldade: 'facil', quantidade: 2, requestId: 'sem_erro' },
    }));
    let s = (await rOrig.json()).sessao;
    for (let i = 0; i < 2; i++) {
      const rr = await handler(reqHttp(`sessoes/${s.id}/responder`, {
        method: 'POST',
        body: { questaoId: s.questao.id, alternativaId: 'A', expectedRevision: s.revision, requestId: `ok_r_${i}` },
      }));
      const ra = await handler(reqHttp(`sessoes/${s.id}/avancar`, {
        method: 'POST',
        body: { expectedRevision: (await rr.json()).sessao.revision, requestId: `ok_a_${i}` },
      }));
      s = (await ra.json()).sessao;
    }
    const chavesAntes = [...store.docs.keys()].filter((k) => k.includes('/sessoes/')).length;
    const rRep = await handler(reqHttp('sessoes', {
      method: 'POST',
      body: { ...base, dificuldade: 'facil', usarTodas: true, repetirSessaoId: s.id, requestId: 'rep_vazio' },
    }));
    expect(rRep.status).toBe(422);
    const chavesDepois = [...store.docs.keys()].filter((k) => k.includes('/sessoes/')).length;
    expect(chavesDepois).toBe(chavesAntes);
  });

  it.each([
    [1, [1]],
    [25, [4, 4, 4, 4, 4, 4, 1]],
    [26, [4, 4, 4, 4, 4, 4, 2]],
    [60, [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]],
  ])('Plataforma V2 com %i questões conclui fim a fim sem perda/duplicação, com fases esperadas e 100 pts/acerto', async (total, fasesEsperadas) => {
    const { store, handler } = criarAmbiente({ f: 25, m: 20, d: 15 });
    const res = await handler(reqHttp('sessoes', {
      method: 'POST',
      body: {
        professorId: 'p1',
        disciplina: 'Ciências',
        anoEscolar: '8º ano',
        conteudo: 'Ecologia',
        estrategia: 'progressiva',
        quantidade: total,
        estrelasPorFase: 3,
        novaTentativa: true,
        requestId: `v2_${total}`,
      },
    }));
    expect(res.status).toBe(200);
    let atual = (await res.json()).sessao;
    expect(atual.schema).toBe(2);
    expect(atual.total).toBe(total);
    expect(atual.totalFases).toBe(fasesEsperadas.length);

    const salva = store.docs.get(`revisaoAutonomaAlunos/${ANA.loginKey}/sessoes/${atual.id}`);
    expect(salva.fases.map((f) => f.eventos.length)).toEqual(fasesEsperadas);
    const ranks = salva.questoes.map((q) => ['facil', 'medio', 'dificil'].indexOf(q.dificuldade));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));

    const respondidas = [];
    for (let fase = 0; fase < fasesEsperadas.length; fase++) {
      for (const ev of atual.eventos) {
        const abr = await handler(reqHttp(`sessoes/${atual.id}/abrir`, {
          method: 'POST',
          body: { eventoId: ev.id, expectedRevision: atual.revision, requestId: `ab_${fase}_${ev.id}` },
        }));
        expect(abr.status).toBe(200);
        const sAbr = (await abr.json()).sessao;
        respondidas.push(sAbr.aberto.questao.id);

        const resp = await handler(reqHttp(`sessoes/${atual.id}/responder`, {
          method: 'POST',
          body: { eventoId: ev.id, questaoId: sAbr.aberto.questao.id, alternativaId: 'A', expectedRevision: sAbr.revision, requestId: `rs_${fase}_${ev.id}` },
        }));
        expect(resp.status).toBe(200);
        const sResp = (await resp.json()).sessao;

        const conf = await handler(reqHttp(`sessoes/${atual.id}/confirmar`, {
          method: 'POST',
          body: { eventoId: ev.id, expectedRevision: sResp.revision, requestId: `cf_${fase}_${ev.id}` },
        }));
        expect(conf.status).toBe(200);
        atual = (await conf.json()).sessao;
      }
      const av = await handler(reqHttp(`sessoes/${atual.id}/avancar`, {
        method: 'POST',
        body: { expectedRevision: atual.revision, requestId: `av_${fase}` },
      }));
      expect(av.status).toBe(200);
      atual = (await av.json()).sessao;
    }

    expect(atual.fase).toBe('concluida');
    expect(atual.acertos).toBe(total);
    expect(atual.pontosJogo).toBe(total * 100);
    expect(respondidas).toHaveLength(total);
    expect(new Set(respondidas).size).toBe(total);
  });

  it('rejeita usarTodas > 60 (limite operacional) e sessão acima de 900000 bytes (mesmo < 60) sem gravar', async () => {
    const amb65 = criarAmbiente({ f: 30, m: 25, d: 10 });
    const res65 = await amb65.handler(reqHttp('sessoes', {
      method: 'POST',
      body: {
        professorId: 'p1',
        disciplina: 'Ciências',
        anoEscolar: '8º ano',
        conteudo: 'Ecologia',
        estrategia: 'progressiva',
        usarTodas: true,
        requestId: 'acima_60',
      },
    }));
    expect(res65.status).toBe(422);
    expect([...amb65.store.docs.keys()].some((k) => k.includes('/sessoes/'))).toBe(false);

    // 40 questões válidas dentro do teto de campos (~25 KB/questão -> ~1,0 MB > 900.000 bytes, abaixo do limite operacional 60)
    const ambBytes = criarAmbiente({ f: 40, m: 0, d: 0, textoExtra: ` ${'x'.repeat(7500)}` });
    for (const [k, doc] of ambBytes.store.docs.entries()) {
      if (k.includes('/questoes/')) {
        doc.explicacao = `Explicação ${'e'.repeat(7500)}`;
        doc.alternativas = Array.from({ length: 10 }, (_, idx) => ({
          id: String.fromCharCode(65 + idx),
          texto: `Alternativa ${idx} ${'a'.repeat(950)}`,
        }));
      }
    }
    const resBytes = await ambBytes.handler(reqHttp('sessoes', {
      method: 'POST',
      body: {
        professorId: 'p1',
        disciplina: 'Ciências',
        anoEscolar: '8º ano',
        conteudo: 'Ecologia',
        estrategia: 'progressiva',
        quantidade: 40,
        requestId: 'acima_bytes',
      },
    }));
    expect(resBytes.status).toBe(422);
    expect((await resBytes.json()).error).toMatch(/grande demais/i);
    expect([...ambBytes.store.docs.keys()].some((k) => k.includes('/sessoes/'))).toBe(false);
  });
});
