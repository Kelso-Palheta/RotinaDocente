import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { criarHandlerAulaGamificada } from '@/infraestrutura/aula-gamificada/httpServidor';
import { normalizarEstadoSala } from '@/components/aula-gamificada/constantes';
import { EditarSalaModal } from '@/components/aula-gamificada/EditarSalaModal';
import { LoteBStore } from '../../../tests/helpers/loteBStore';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('J2: DTO real -> editor -> API serializada -> handler -> serviço materializa avaliação completa', async () => {
  const store = new LoteBStore();
  const prof = { tipo: 'professor', uid: 'p' };
  let seq = 0;
  const service = new AulaGamificadaService({ store, agora: () => 1000, gerarCodigo: () => 'EDT001', gerarId: () => `id${++seq}` });
  store.docs.set('professores/p/turmas/data', { turmas: [{ id: 't1', anoLetivo: 2026, alunos: [{ id: 'a1', nome: 'A' }], bimestres: { 4: { atividades: [], notas: {} } } }] });
  store.docs.set('aulaGamificadaDocentes/p/questoes/q1', { id: 'q1', status: 'revisada', revision: 1, disciplina: 'História', anoEscolar: '1º ano', conteudo: 'Brasil', tipo: 'multipla_escolha', dificuldade: 'medio', enunciado: 'Questão?', alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }], respostaCorreta: 'A', explicacao: 'Ok' });
  const { sala } = await service.criarSala(prof, { titulo: 'Revisão', modalidade: 'quiz', turmaIds: ['t1'], questaoIds: ['q1'], finalidade: 'revisao', tempoSegundos: 60, requestId: 'criar' });
  const estado = normalizarEstadoSala((await service.estado(prof, sala.codigo)).estado);
  const handler = criarHandlerAulaGamificada({ service, autenticar: async () => prof });
  let edicaoStatus;
  vi.stubGlobal('fetch', vi.fn(async (url, opts = {}) => {
    const pathname = new URL(url, 'https://local.test').pathname;
    const partes = pathname.replace('/api/aula-gamificada/', '').split('/');
    const response = await handler(new Request(`https://local.test${pathname}`, { ...opts, headers: { ...opts.headers, origin: 'https://local.test' } }), { params: { partes } });
    if (partes.at(-1) === 'editar') edicaoStatus = response.status;
    return response;
  }));
  render(<EditarSalaModal estado={estado} obterToken={async () => 'token_fixture'} />);
  fireEvent.change(screen.getByLabelText('Finalidade'), { target: { value: 'avaliativa' } });
  fireEvent.change(screen.getByLabelText('Título da atividade'), { target: { value: 'Prova Final' } });
  fireEvent.change(screen.getByLabelText('Disciplina'), { target: { value: 'História' } });
  fireEvent.change(screen.getByLabelText('Bimestre'), { target: { value: '4' } });
  fireEvent.change(screen.getByLabelText('Ano letivo'), { target: { value: '2026' } });
  fireEvent.change(screen.getByLabelText(/Valor máximo/), { target: { value: '10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar edição da sala' }));
  await vi.waitFor(() => expect(edicaoStatus).toBe(200));
  expect(await store.get(`atividades/ag_${sala.codigo}_t1`)).toMatchObject({ titulo: 'Prova Final', bimestre: '4', anoLetivo: '2026', notaMaxima: 10, turmaIds: ['t1'] });
});
