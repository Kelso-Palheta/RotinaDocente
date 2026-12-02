// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RevisaoAutonoma } from '@/components/revisao-autonoma/RevisaoAutonoma';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';
import { criarHandlerRevisaoAutonoma } from '@/infraestrutura/revisao-autonoma/httpServidor';
import { LoteBStore } from '../../../tests/helpers/loteBStore';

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

it('reproduz prévia zerada com acervo maior que60 e seleção válida de6', async () => {
  const { fetcher } = montarBackendIntegrado({ f: 30, m: 25, d: 10 });
  vi.stubGlobal('fetch', fetcher);
  render(<RevisaoAutonoma />);
  await screen.findByText('Prepare sua aventura');
  escolher('Disciplina', 'Ciências');
  escolher('Conteúdo', 'Ecologia');
  fireEvent.click(screen.getByLabelText('Todos os níveis · progressivo'));
  const resumo = screen.getByTestId('resumo-configuracao').textContent;
  console.log('REPRO_PREVIA', resumo);
  expect(resumo).toContain('6 questões nesta partida');
  expect(resumo).toContain('0 fases');
  expect(screen.getByRole('button', { name: /Começar a jogar/ }).disabled).toBe(false);
});
