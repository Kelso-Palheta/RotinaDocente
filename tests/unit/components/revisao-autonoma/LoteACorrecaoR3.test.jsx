// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RevisaoAutonoma } from '@/components/revisao-autonoma/RevisaoAutonoma';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';
import { criarHandlerRevisaoAutonoma } from '@/infraestrutura/revisao-autonoma/httpServidor';
import { LoteBStore } from '../../../helpers/loteBStore';

const ALUNO = { tipo: 'aluno', loginKey: 'a'.repeat(64) };

function montarBackend({ f = 30, m = 25, d = 10 } = {}) {
  const store = new LoteBStore();
  let seq = 0;
  const service = new RevisaoAutonomaService({ store, agora: () => 5000, gerarId: () => `r3_${++seq}` });

  store.docs.set('professores/p1/turmas/data', {
    turmas: [{ id: 't1', nome: 'Turma A', alunos: [{ id: 'a1', nome: 'Ana' }] }],
  });
  store.docs.set(`alunoLogin/${ALUNO.loginKey}/vinculos/p1`, {
    professorUid: 'p1', turmaId: 't1', alunoId: 'a1',
  });

  const add = (nivel, total) => {
    for (let i = 1; i <= total; i++) {
      const id = `q_${nivel}_${i}`;
      store.docs.set(`aulaGamificadaDocentes/p1/questoes/${id}`, {
        id, professorId: 'p1', disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia',
        dificuldade: nivel, tipo: 'multipla_escolha', status: 'revisada', revisaoAutonomaLiberada: true,
        turmaIdsRevisaoAutonoma: ['t1'], revision: 1,
        enunciado: `Enunciado ${id}?`,
        alternativas: [{ id: 'A', texto: 'Correta' }, { id: 'B', texto: 'Errada' }],
        respostaCorreta: 'A', explicacao: `Explicação ${id}`,
      });
    }
  };
  add('facil', f);
  add('medio', m);
  add('dificil', d);

  const handler = criarHandlerRevisaoAutonoma({
    service,
    autenticar: async () => ALUNO,
  });

  const fetcher = vi.fn(async (url, init = {}) => {
    const u = String(url);
    const path = u.startsWith('http') ? u : `http://localhost${u}`;
    return handler(new Request(path, {
      method: init.method || 'GET',
      headers: { origin: 'http://localhost', ...(init.headers || {}) },
      ...(init.body ? { body: init.body } : {}),
    }));
  });

  return { store, handler, fetcher };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const escolher = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('RevisaoAutonoma R3 (UI -> HTTP -> Serviço -> Snapshot com acervo > 60)', () => {
  it('com 65 questões disponíveis e seleção progressiva de 6 (usarTodas desligado), mostra 2 fases na prévia e grava snapshot com 6 questões', async () => {
    const { store, fetcher } = montarBackend({ f: 30, m: 25, d: 10 });
    vi.stubGlobal('fetch', fetcher);

    render(<RevisaoAutonoma />);
    await screen.findByText('Prepare sua aventura');

    escolher('Disciplina', 'Ciências');
    escolher('Conteúdo', 'Ecologia');
    fireEvent.click(screen.getByLabelText('Todos os níveis · progressivo'));

    // usarTodas acima de 60 fica bloqueado e exibe mensagem clara de limite operacional
    const checkTodas = screen.getByLabelText('Usar todas as questões disponíveis');
    expect(checkTodas.disabled).toBe(true);
    expect(checkTodas.checked).toBe(false);
    expect(screen.getByText(/acima do limite de 60 por sessão/i)).toBeTruthy();

    // Quantidade efetiva 6 -> 2 fases (última parcial com 2) e composição 3/2/1 (não 0 fases!)
    const resumo6 = screen.getByTestId('resumo-configuracao').textContent;
    expect(resumo6).toContain('6 questões nesta partida');
    expect(resumo6).toContain('2 fases');
    expect(resumo6).toContain('última fase parcial com 2 desafios');
    expect(resumo6).toContain('3 fáceis, 2 médias e 1 difícil');
    expect(resumo6).toContain('65 liberadas pelo professor');

    // Altera para 5 -> prévia reflete 2/2/1 (R2) e 2 fases; depois volta para 6
    escolher('Quantidade de desafios', '5');
    const resumo5 = screen.getByTestId('resumo-configuracao').textContent;
    expect(resumo5).toContain('5 questões nesta partida · 2 fases');
    expect(resumo5).toContain('2 fáceis, 2 médias e 1 difícil');

    escolher('Quantidade de desafios', '6');
    const btnIniciar = screen.getByRole('button', { name: /Começar a jogar/ });
    expect(btnIniciar.disabled).toBe(false);
    fireEvent.click(btnIniciar);

    await screen.findByText(/Aventura do Conhecimento/i);
    const salva = [...store.docs.entries()].find(([k]) => k.includes('/sessoes/'))[1];
    expect(salva).toMatchObject({
      schema: 2,
      estrategia: 'progressiva',
      composicao: { facil: 3, medio: 2, dificil: 1, total: 6 },
    });
    expect(salva.questoes).toHaveLength(6);
    expect(salva.fases.map((f) => f.eventos.length)).toEqual([4, 2]);
  });

  it('requisição HTTP com usarTodas:true em acervo de 65 é rejeitada claramente (422) sem criar sessão', async () => {
    const { store, handler } = montarBackend({ f: 30, m: 25, d: 10 });
    const res = await handler(new Request('http://localhost/api/revisao-autonoma/sessoes', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost', 'x-aluno': ALUNO.loginKey },
      body: JSON.stringify({
        professorId: 'p1',
        disciplina: 'Ciências',
        anoEscolar: '8º ano',
        conteudo: 'Ecologia',
        estrategia: 'progressiva',
        usarTodas: true,
        requestId: 'r3_rejeita_todas',
      }),
    }));
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error).toMatch(/65 questões.*limite máximo de 60/i);
    expect([...store.docs.keys()].some((k) => k.includes('/sessoes/'))).toBe(false);
  });
});
