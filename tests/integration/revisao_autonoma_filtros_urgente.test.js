// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';
import { LoteBStore } from '../helpers/loteBStore';

const LOGIN_KEY = 'a'.repeat(64);

function criarCenarioRevisaoFiltros() {
  const store = new LoteBStore();
  let seq = 0;
  const service = new RevisaoAutonomaService({
    store,
    agora: () => 50_000,
    gerarId: () => `sess_${++seq}`,
  });

  store.docs.set(`alunoLogin/${LOGIN_KEY}/vinculos/prof1`, {
    professorUid: 'prof1',
    turmaId: 't1',
    alunoId: 'a1',
    revogado: false,
  });
  store.docs.set('professores/prof1/turmas/data', {
    turmas: [{ id: 't1', nome: 'Turma Única', alunos: [{ id: 'a1', nome: 'Ana' }] }],
  });

  store.docs.set('aulaGamificadaDocentes/prof1/questoes/q_ef', {
    id: 'q_ef',
    professorId: 'prof1',
    disciplina: 'Matemática',
    anoEscolar: '1º ano EF',
    conteudo: 'Números',
    dificuldade: 'facil',
    tipo: 'multipla_escolha',
    status: 'revisada',
    revision: 1,
    revisaoAutonomaLiberada: true,
    turmaIdsRevisaoAutonoma: ['t1'],
    enunciado: 'Questão do 1º EF',
    alternativas: [{ id: 'A', texto: '1' }, { id: 'B', texto: '2' }],
    respostaCorreta: 'A',
    explicacao: 'Segredo EF',
  });
  store.docs.set('aulaGamificadaDocentes/prof1/questoes/q_em', {
    id: 'q_em',
    professorId: 'prof1',
    disciplina: 'Matemática',
    anoEscolar: '1º ano EM',
    conteudo: 'Números',
    dificuldade: 'facil',
    tipo: 'multipla_escolha',
    status: 'revisada',
    revision: 1,
    revisaoAutonomaLiberada: true,
    turmaIdsRevisaoAutonoma: ['t1'],
    enunciado: 'Questão do 1º EM',
    alternativas: [{ id: 'A', texto: '10' }, { id: 'B', texto: '20' }],
    respostaCorreta: 'A',
    explicacao: 'Segredo EM',
  });

  return { service, aluno: { tipo: 'aluno', loginKey: LOGIN_KEY } };
}

describe('Priority 2: Revisão Autônoma — série preservada no catálogo e aplicada no servidor', () => {
  it('separa mesmo tema em séries distintas sem expor gabarito e restringe sessão à série escolhida', async () => {
    const { service, aluno } = criarCenarioRevisaoFiltros();
    const cat = await service.catalogo(aluno);

    expect(cat.conteudos).toHaveLength(2);
    expect(cat.conteudos.map((c) => c.anoEscolar).sort()).toEqual(['1º ano EF', '1º ano EM']);
    expect(JSON.stringify(cat)).not.toContain('respostaCorreta');
    expect(JSON.stringify(cat)).not.toContain('Segredo');

    const { sessao } = await service.criarSessao(aluno, {
      professorId: 'prof1',
      disciplina: 'Matemática',
      anoEscolar: '1º ano EM',
      conteudo: 'Números',
      dificuldade: 'facil',
      quantidade: 1,
      requestId: 'req_em_1',
    });

    expect(sessao.questao.enunciado).toBe('Questão do 1º EM');
  });
});
