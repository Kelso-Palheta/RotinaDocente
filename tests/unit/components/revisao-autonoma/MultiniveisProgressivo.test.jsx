// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RevisaoAutonoma } from '@/components/revisao-autonoma/RevisaoAutonoma';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';
import { criarHandlerRevisaoAutonoma } from '@/infraestrutura/revisao-autonoma/httpServidor';
import { LoteBStore } from '../../../helpers/loteBStore';

const ALUNO = { tipo: 'aluno', loginKey: 'a'.repeat(64) };

function montarBackendIntegrado({ f = 10, m = 10, d = 6, doisProfessores = false } = {}) {
  const store = new LoteBStore();
  let seq = 0;
  const service = new RevisaoAutonomaService({ store, agora: () => 5000, gerarId: () => `ui_${++seq}` });

  store.docs.set('professores/p1/turmas/data', {
    turmas: [{ id: 't1', nome: 'Turma A', alunos: [{ id: 'a1', nome: 'Ana' }] }],
  });
  store.docs.set(`alunoLogin/${ALUNO.loginKey}/vinculos/p1`, {
    professorUid: 'p1', turmaId: 't1', alunoId: 'a1',
  });

  const add = (uid, turmaId, nivel, total, prefix = 'q') => {
    for (let i = 1; i <= total; i++) {
      const id = `${uid}_${prefix}_${nivel}_${i}`;
      store.docs.set(`aulaGamificadaDocentes/${uid}/questoes/${id}`, {
        id, professorId: uid, disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia',
        dificuldade: nivel, tipo: 'multipla_escolha', status: 'revisada', revisaoAutonomaLiberada: true,
        turmaIdsRevisaoAutonoma: [turmaId], revision: 1,
        enunciado: `Enunciado ${id}?`,
        alternativas: [{ id: 'A', texto: 'Correta' }, { id: 'B', texto: 'Errada' }],
        respostaCorreta: 'A', explicacao: `Explicação ${id}`,
      });
    }
  };
  add('p1', 't1', 'facil', f);
  add('p1', 't1', 'medio', m);
  add('p1', 't1', 'dificil', d);

  if (doisProfessores) {
    store.docs.set('professores/p2/turmas/data', {
      turmas: [{ id: 't2', nome: 'Turma B', alunos: [{ id: 'a2', nome: 'Ana B' }] }],
    });
    store.docs.set(`alunoLogin/${ALUNO.loginKey}/vinculos/p2`, {
      professorUid: 'p2', turmaId: 't2', alunoId: 'a2',
    });
    add('p2', 't2', 'facil', 4, 'p2');
  }

  const handler = criarHandlerRevisaoAutonoma({
    service,
    autenticar: async () => ALUNO,
  });

  const fetcher = vi.fn(async (url, init = {}) => {
    const u = String(url);
    const path = u.startsWith('http') ? u : `http://localhost${u}`;
    const req = new Request(path, {
      method: init.method || 'GET',
      headers: {
        origin: 'http://localhost',
        ...(init.headers || {}),
      },
      ...(init.body ? { body: init.body } : {}),
    });
    return handler(req);
  });

  return { store, service, fetcher };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const escolher = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('RevisaoAutonoma UI -> HTTP -> Serviço (Todos os níveis · progressivo)', () => {
  it('seleciona Todos os níveis · progressivo (3/2/1 em 6), ativa Usar todas com 26 questões (>24) na Plataforma e grava snapshot sem gabarito', async () => {
    const { store, fetcher } = montarBackendIntegrado({ f: 10, m: 10, d: 6 });
    vi.stubGlobal('fetch', fetcher);

    render(<RevisaoAutonoma />);
    await screen.findByText('Prepare sua aventura');

    escolher('Disciplina', 'Ciências');
    escolher('Conteúdo', 'Ecologia');

    const checkProg = screen.getByLabelText('Todos os níveis · progressivo');
    fireEvent.click(checkProg);

    // Pede 6 desafios inicialmente -> mostra composição real prevista 3 fáceis, 2 médias e 1 difícil
    expect(screen.getByLabelText('Dificuldade').disabled).toBe(true);
    expect(screen.getByTestId('resumo-configuracao').textContent).toContain('3 fáceis, 2 médias e 1 difícil');

    // Ativa Usar todas as questões disponíveis -> 26 questões em 7 fases (última fase parcial com 2 desafios)
    fireEvent.click(screen.getByLabelText('Usar todas as questões disponíveis'));
    expect(screen.getByTestId('resumo-configuracao').textContent).toContain('26 questões nesta partida');
    expect(screen.getByTestId('resumo-configuracao').textContent).toContain('7 fases');
    expect(screen.getByTestId('resumo-configuracao').textContent).toContain('última fase parcial com 2 desafios');
    expect(screen.getByTestId('resumo-configuracao').textContent).toContain('10 fáceis, 10 médias e 6 difíceis');

    fireEvent.click(screen.getByRole('button', { name: /Começar a jogar/ }));
    await screen.findByText(/Aventura do Conhecimento/i);

    const salva = [...store.docs.entries()].find(([k]) => k.includes('/sessoes/'))[1];
    expect(salva).toMatchObject({
      schema: 2,
      estrategia: 'progressiva',
      usarTodas: true,
      composicao: { facil: 10, medio: 10, dificil: 6, total: 26 },
    });
    expect(salva.fases.map((f) => f.eventos.length)).toEqual([4, 4, 4, 4, 4, 4, 2]);
    expect(salva.questoes.map((q) => q.dificuldade)).toEqual([
      ...Array(10).fill('facil'),
      ...Array(10).fill('medio'),
      ...Array(6).fill('dificil'),
    ]);
  });

  it('suporta Quiz com 14 questões (>10) via UI -> HTTP -> Serviço -> JogoAutonomo sem vazar gabaritos', async () => {
    const { store, fetcher } = montarBackendIntegrado({ f: 6, m: 5, d: 3 });
    vi.stubGlobal('fetch', fetcher);

    render(<RevisaoAutonoma />);
    await screen.findByText('Prepare sua aventura');

    escolher('Jogo', 'quiz');
    escolher('Disciplina', 'Ciências');
    escolher('Conteúdo', 'Ecologia');
    fireEvent.click(screen.getByLabelText('Todos os níveis · progressivo'));
    escolher('Quantidade de desafios', '14');

    expect(screen.getByTestId('resumo-configuracao').textContent).toContain('14 desafios selecionados');
    fireEvent.click(screen.getByRole('button', { name: /Começar a jogar/ }));

    await screen.findByLabelText('Treino individual');
    const salva = [...store.docs.entries()].find(([k]) => k.includes('/sessoes/'))[1];
    expect(salva).toMatchObject({ schema: 3, modalidade: 'quiz', estrategia: 'progressiva' });
    expect(salva.questoes).toHaveLength(14);
  });

  it('exige escolha explícita quando há dois professores no mesmo tema, não troca origem ao revogar no focus e recupera retry lento', async () => {
    const { store, fetcher } = montarBackendIntegrado({ f: 4, m: 2, d: 0, doisProfessores: true });
    let falharProximoPost = true;
    const fetcherComFalha = vi.fn(async (url, init) => {
      if (init?.method === 'POST' && falharProximoPost) {
        falharProximoPost = false;
        return new Response(JSON.stringify({ error: 'Instabilidade temporária' }), { status: 503 });
      }
      return fetcher(url, init);
    });
    vi.stubGlobal('fetch', fetcherComFalha);

    render(<RevisaoAutonoma />);
    await screen.findByText('Prepare sua aventura');

    escolher('Disciplina', 'Ciências');
    escolher('Conteúdo', 'Ecologia');
    fireEvent.click(screen.getByLabelText('Todos os níveis · progressivo'));

    // Botão segue desabilitado porque há 2 professores no mesmo tema
    expect(screen.getByRole('button', { name: /Começar a jogar/ }).disabled).toBe(true);
    const selectOrigem = screen.getByLabelText('Turma e professor');
    expect(selectOrigem.options).toHaveLength(3); // Escolha + P1 + P2

    // Escolhe P2 e dispara focus após revogar P2 -> não pode trocar silenciosamente para P1
    fireEvent.change(selectOrigem, { target: { value: selectOrigem.options[2].value } });
    store.docs.get(`alunoLogin/${ALUNO.loginKey}/vinculos/p2`).revogado = true;
    fireEvent(window, new Event('focus'));

    await waitFor(() => expect(screen.queryByText(/Turma B/)).toBeNull());
    expect(screen.getByRole('button', { name: /Começar a jogar/ }).disabled).toBe(true);

    // Reescolhe explicitamente o conteúdo do professor remanescente (P1) e testa retry com falha 503 inicial e retomada com mesmo requestId
    fireEvent.click(screen.getByLabelText('Todos os níveis · progressivo'));
    fireEvent.click(screen.getByLabelText('Todos os níveis · progressivo'));
    fireEvent.click(screen.getByRole('button', { name: /Começar a jogar/ }));
    const btnTentarNovamente = await screen.findByRole('button', { name: 'Tentar o mesmo envio novamente' });
    fireEvent.click(btnTentarNovamente);

    await screen.findByText(/Aventura do Conhecimento/i);
    const posts = fetcherComFalha.mock.calls.filter(([, i]) => i?.method === 'POST');
    expect(posts).toHaveLength(2);
    expect(JSON.parse(posts[0][1].body).requestId).toBe(JSON.parse(posts[1][1].body).requestId);
  });
});
