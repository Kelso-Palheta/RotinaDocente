// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';
import { criarHandlerRevisaoAutonoma } from '@/infraestrutura/revisao-autonoma/httpServidor';
import { LoteBStore } from '../helpers/loteBStore';

const ANA = { tipo: 'aluno', loginKey: 'a'.repeat(64) };
const OUTRA = { tipo: 'aluno', loginKey: 'b'.repeat(64) };

function post(path, body, atorKey = ANA.loginKey) {
  return new Request(`http://localhost/api/revisao-autonoma/${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost',
      'x-aluno': atorKey,
    },
    body: JSON.stringify(body),
  });
}

function criarAmbiente({ f = 10, m = 10, d = 10, serie = '8º ano' } = {}) {
  const store = new LoteBStore();
  let seq = 0;
  const service = new RevisaoAutonomaService({ store, agora: () => 5000, gerarId: () => `prg_${++seq}` });

  store.docs.set('professores/p1/turmas/data', {
    turmas: [{ id: 't1', nome: 'Turma 1', alunos: [{ id: 'a1', nome: 'Ana' }] }],
  });
  store.docs.set('professores/p2/turmas/data', {
    turmas: [{ id: 't2', nome: 'Turma 2', alunos: [{ id: 'a2', nome: 'Ana P2' }] }],
  });
  store.docs.set(`alunoLogin/${ANA.loginKey}/vinculos/p1`, { professorUid: 'p1', turmaId: 't1', alunoId: 'a1' });
  store.docs.set(`alunoLogin/${ANA.loginKey}/vinculos/p2`, { professorUid: 'p2', turmaId: 't2', alunoId: 'a2' });

  const adicionar = (uid, turmaId, prefixo, nivel, count, extra = {}) => {
    for (let i = 1; i <= count; i++) {
      const id = `${prefixo}_${nivel}_${i}`;
      store.docs.set(`aulaGamificadaDocentes/${uid}/questoes/${id}`, {
        id,
        professorId: uid,
        disciplina: 'Ciências',
        anoEscolar: serie,
        conteudo: 'Ecologia',
        dificuldade: nivel,
        tipo: 'multipla_escolha',
        status: 'revisada',
        revisaoAutonomaLiberada: true,
        turmaIdsRevisaoAutonoma: [turmaId],
        revision: 1,
        enunciado: `Enunciado secreto ${id}`,
        alternativas: [{ id: 'A', texto: 'Certa' }, { id: 'B', texto: 'Errada' }],
        respostaCorreta: 'A',
        explicacao: `Explicação ${id}`,
        ...extra,
      });
    }
  };

  adicionar('p1', 't1', 'p1q', 'facil', f);
  adicionar('p1', 't1', 'p1q', 'medio', m);
  adicionar('p1', 't1', 'p1q', 'dificil', d);

  // P2 tem o mesmo tema, mas deve ficar isolado
  adicionar('p2', 't2', 'p2q', 'facil', 2);

  // P1 também tem questões de outra série e de pares/ordenação no mesmo tema
  adicionar('p1', 't1', 'em', 'facil', 2, { anoEscolar: '1º ano EM' });
  adicionar('p1', 't1', 'em', 'medio', 2, { anoEscolar: '1º ano EM' });

  store.docs.set('aulaGamificadaDocentes/p1/questoes/par_f', {
    id: 'par_f', professorId: 'p1', disciplina: 'Ciências', anoEscolar: serie, conteudo: 'Ecologia', dificuldade: 'facil',
    tipo: 'pares', status: 'revisada', revisaoAutonomaLiberada: true, turmaIdsRevisaoAutonoma: ['t1'], revision: 1,
    enunciado: 'Pares fáceis', explicacao: 'Ok',
    pares: [{ id: 'pa', esquerda: { id: 'e1', texto: 'Produtor' }, direita: { id: 'd1', texto: 'Planta' } }, { id: 'pb', esquerda: { id: 'e2', texto: 'Consumidor' }, direita: { id: 'd2', texto: 'Herbívoro' } }],
    respostaCorreta: [{ esquerdaId: 'e1', direitaId: 'd1' }, { esquerdaId: 'e2', direitaId: 'd2' }],
  });
  store.docs.set('aulaGamificadaDocentes/p1/questoes/par_d', {
    id: 'par_d', professorId: 'p1', disciplina: 'Ciências', anoEscolar: serie, conteudo: 'Ecologia', dificuldade: 'dificil',
    tipo: 'pares', status: 'revisada', revisaoAutonomaLiberada: true, turmaIdsRevisaoAutonoma: ['t1'], revision: 1,
    enunciado: 'Pares difíceis', explicacao: 'Ok',
    pares: [{ id: 'pc', esquerda: { id: 'e3', texto: 'Decompositor' }, direita: { id: 'd3', texto: 'Fungo' } }, { id: 'pd', esquerda: { id: 'e4', texto: 'Ciclo' }, direita: { id: 'd4', texto: 'Matéria' } }],
    respostaCorreta: [{ esquerdaId: 'e3', direitaId: 'd3' }, { esquerdaId: 'e4', direitaId: 'd4' }],
  });

  const handler = criarHandlerRevisaoAutonoma({
    service,
    autenticar: async (req) => ({ tipo: 'aluno', loginKey: req.headers.get('x-aluno') || ANA.loginKey }),
  });

  return { store, service, handler };
}

describe('Revisão autônoma progressiva (Lote A — HTTP/serviço)', () => {
  it('Plataforma V2 suporta 26 questões (>24 / 7 fases com última parcial) ordenadas fácil -> médio -> difícil sem vazar gabarito', async () => {
    const { store, handler } = criarAmbiente({ f: 10, m: 10, d: 6 });

    const res = await handler(post('sessoes', {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      estrategia: 'progressiva',
      usarTodas: true,
      estrelasPorFase: 3,
      requestId: 'v2_26',
    }));
    expect(res.status).toBe(200);
    const { sessao } = await res.json();
    expect(sessao).toMatchObject({
      schema: 2,
      estrategia: 'progressiva',
      usarTodas: true,
      total: 26,
      totalFases: 7,
      composicao: { facil: 10, medio: 10, dificil: 6, total: 26 },
    });
    expect(JSON.stringify(sessao)).not.toContain('respostaCorreta');
    expect(JSON.stringify(sessao)).not.toContain('Enunciado secreto');

    // Confirma no documento salvo que todas as 26 questões são únicas e seguem facil -> medio -> dificil
    const salva = store.docs.get(`revisaoAutonomaAlunos/${ANA.loginKey}/sessoes/${sessao.id}`);
    const idsFases = salva.fases.flatMap((f) => f.eventos.map((e) => e.questaoId));
    expect(idsFases).toHaveLength(26);
    expect(new Set(idsFases).size).toBe(26);
    expect(salva.fases.map((f) => f.eventos.length)).toEqual([4, 4, 4, 4, 4, 4, 2]);
    expect(salva.questoes.map((q) => q.dificuldade)).toEqual([
      ...Array(10).fill('facil'),
      ...Array(10).fill('medio'),
      ...Array(6).fill('dificil'),
    ]);
  });

  it('jogos suportam >10 questões (ex.: 14 no Quiz) em ordem progressiva e respeitam compatibilidade de formato', async () => {
    const { store, handler } = criarAmbiente({ f: 8, m: 5, d: 3 });

    const resQuiz = await handler(post('sessoes', {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      modalidade: 'quiz',
      estrategia: 'progressiva',
      quantidade: 14,
      requestId: 'quiz_14',
    }));
    expect(resQuiz.status).toBe(200);
    const { sessao } = await resQuiz.json();
    expect(sessao).toMatchObject({ schema: 3, modalidade: 'quiz', estrategia: 'progressiva', total: 14 });
    const salva = store.docs.get(`revisaoAutonomaAlunos/${ANA.loginKey}/sessoes/${sessao.id}`);
    expect(salva.questoes).toHaveLength(14);
    expect(salva.questoes.every((q) => q.tipo === 'multipla_escolha')).toBe(true);
    const ranks = salva.questoes.map((q) => ['facil', 'medio', 'dificil'].indexOf(q.dificuldade));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));

    // Associação mistura fácil e difícil apenas do tipo pares
    const resAssoc = await handler(post('sessoes', {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      modalidade: 'associacao',
      estrategia: 'progressiva',
      usarTodas: true,
      novaTentativa: true,
      requestId: 'assoc_todas',
    }));
    expect(resAssoc.status).toBe(200);
    const bodyAssoc = await resAssoc.json();
    expect(bodyAssoc.sessao.total).toBe(2);
    expect(bodyAssoc.sessao.composicao).toEqual({ facil: 1, medio: 0, dificil: 1, total: 2 });
  });

  it('isola professores/séries/revogação, preserva legado e rejeita colisão fixa vs progressiva no mesmo requestId', async () => {
    const { store, handler } = criarAmbiente({ f: 4, m: 4, d: 4 });

    // P2 tem só 2 fáceis -> pedir 3 em P2 precisa falhar 422 sem pegar de P1
    const resP2 = await handler(post('sessoes', {
      professorId: 'p2',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      modalidade: 'quiz',
      estrategia: 'progressiva',
      quantidade: 3,
      requestId: 'isol_p2',
    }));
    expect(resP2.status).toBe(422);

    // Pedir usando série '1º ano EM' em P1 traz só 4 questões (2 fácil, 2 médio), nunca mistura 8º ano
    const resEM = await handler(post('sessoes', {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '1º ano EM',
      conteudo: 'Ecologia',
      modalidade: 'quiz',
      estrategia: 'progressiva',
      usarTodas: true,
      requestId: 'isol_em',
    }));
    expect(resEM.status).toBe(200);
    const bodyEM = await resEM.json();
    expect(bodyEM.sessao.composicao).toEqual({ facil: 2, medio: 2, dificil: 0, total: 4 });

    // Assinatura de idempotência distingue fixa de progressiva para mesmo requestId
    const resFixa = await handler(post('sessoes', {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      modalidade: 'quiz',
      dificuldade: 'facil',
      quantidade: 2,
      novaTentativa: true,
      requestId: 'mesmo_req',
    }));
    expect(resFixa.status).toBe(200);

    const resConflito = await handler(post('sessoes', {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      modalidade: 'quiz',
      estrategia: 'progressiva',
      quantidade: 2,
      requestId: 'mesmo_req',
    }));
    expect(resConflito.status).toBe(409);

    // Outra conta não acessa sessão criada e vínculo revogado bloqueia criação
    const sId = bodyEM.sessao.id;
    const resIntruso = await handler(new Request(`http://localhost/api/revisao-autonoma/sessoes/${sId}`, {
      headers: { 'x-aluno': OUTRA.loginKey },
    }));
    expect(resIntruso.status).toBe(404);

    store.docs.get(`alunoLogin/${ANA.loginKey}/vinculos/p2`).revogado = true;
    const resRevogado = await handler(post('sessoes', {
      professorId: 'p2',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      estrategia: 'progressiva',
      usarTodas: true,
      requestId: 'revogado_req',
    }));
    expect(resRevogado.status).toBe(403);
  });

  it('repetir erros e histórico funcionam na estratégia progressiva sem rotular a sessão como fácil', async () => {
    const { service } = criarAmbiente({ f: 4, m: 3, d: 2 });

    const { sessao: inicial } = await service.criarSessao(ANA, {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      modalidade: 'quiz',
      estrategia: 'progressiva',
      quantidade: 6,
      novaTentativa: true,
      requestId: 'j_6',
    });

    let atual = inicial;
    // Erra 1 fácil, 1 médio e 1 difícil; acerta os demais
    for (let i = 0; i < 6; i++) {
      const errar = i === 0 || i === 3 || i === 5;
      const resp = await service.responder(ANA, atual.id, {
        questaoId: atual.questao.id,
        resposta: { alternativaId: errar ? 'B' : 'A' },
        expectedRevision: atual.revision,
        requestId: `r_${i}`,
      });
      atual = (await service.avancar(ANA, resp.sessao.id, { expectedRevision: resp.sessao.revision, requestId: `av_${i}` })).sessao;
    }
    expect(atual.fase).toBe('concluida');
    expect(atual.erros).toBe(3);

    const hist = await service.historico(ANA);
    expect(hist.sessoes[0].estrategia).toBe('progressiva');
    expect(hist.sessoes[0].dificuldade).toBeNull();
    expect(hist.sessoes[0].composicao).toEqual({ facil: 3, medio: 2, dificil: 1, total: 6 });

    const { sessao: reforco } = await service.criarSessao(ANA, {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      modalidade: 'quiz',
      estrategia: 'progressiva',
      usarTodas: true,
      repetirSessaoId: atual.id,
      requestId: 'ref_prog',
    });
    expect(reforco.estrategia).toBe('progressiva');
    expect(reforco.composicao).toEqual({ facil: 1, medio: 1, dificil: 1, total: 3 });
  });
});
