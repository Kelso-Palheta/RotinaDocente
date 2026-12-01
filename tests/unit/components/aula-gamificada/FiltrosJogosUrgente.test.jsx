// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PrepararSala } from '@/components/aula-gamificada/PrepararSala';
import { EditarSalaModal } from '@/components/aula-gamificada/EditarSalaModal';
import {
  SEM_SERIE_VALOR,
  extrairOpcoesFiltrosQuestoes,
  filtrarQuestoesPorMetadados,
  normalizarTextoBusca,
} from '@/dominio/aula-gamificada/filtrosQuestoes';

describe('Priority 2: Filtros por série, disciplina, conteúdo e busca (Professor)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('domínio distingue 1º ano EF de 1º ano EM, normaliza acentos/case e preserva itens sem metadado', () => {
    const questoes = [
      { id: 'q1', anoEscolar: '1º ano EF', disciplina: 'Matemática', conteudo: 'Frações', enunciado: 'Metade?', status: 'revisada', tipo: 'multipla_escolha' },
      { id: 'q2', anoEscolar: '1º ano EM', disciplina: 'Matemática', conteudo: 'Funções', enunciado: 'Reta?', status: 'revisada', tipo: 'multipla_escolha' },
      { id: 'q3', anoEscolar: '', disciplina: 'História', conteudo: '', enunciado: 'Legado sem série', status: 'revisada', tipo: 'multipla_escolha' },
    ];
    const opcoes = extrairOpcoesFiltrosQuestoes(questoes);
    expect(opcoes.series).toEqual(['1º ano EF', '1º ano EM']);
    expect(opcoes.temSemSerie).toBe(true);
    expect(opcoes.temSemConteudo).toBe(true);
    expect(normalizarTextoBusca('FRAÇÕES')).toBe('fracoes');

    expect(filtrarQuestoesPorMetadados(questoes, { busca: 'fracoes' }).map((q) => q.id)).toEqual(['q1']);
    expect(filtrarQuestoesPorMetadados(questoes, { anoEscolar: '1º ano EF' }).map((q) => q.id)).toEqual(['q1']);
    expect(filtrarQuestoesPorMetadados(questoes, { anoEscolar: SEM_SERIE_VALOR }).map((q) => q.id)).toEqual(['q3']);
  });

  it('PrepararSala filtra sem chamadas de rede, preserva selecionadas fora do filtro e seleciona apenas visíveis elegíveis', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const turmas = [{ id: 't1', nome: '1ºA', alunos: [{ id: 'a1', nome: 'Ana' }] }];
    const questoes = [
      { id: 'q1', anoEscolar: '6º ano', disciplina: 'Ciências', conteudo: 'Água', enunciado: 'Ciclo da água', status: 'revisada', tipo: 'multipla_escolha', dificuldade: 'facil' },
      { id: 'q2', anoEscolar: '7º ano', disciplina: 'Ciências', conteudo: 'Células', enunciado: 'Mitocôndria', status: 'revisada', tipo: 'multipla_escolha', dificuldade: 'medio' },
      { id: 'q3', anoEscolar: '7º ano', disciplina: 'Ciências', conteudo: 'Células', enunciado: 'Rascunho não revisado', status: 'rascunho', tipo: 'multipla_escolha', dificuldade: 'medio' },
    ];

    render(
      <PrepararSala
        turmas={turmas}
        questoes={questoes}
        modalidadeInicial="quiz"
        questaoIdsIniciais={['q1']}
        obterToken={async () => 'tok'}
      />,
    );

    // Filtra por 7º ano -> q1 (6º ano) continua selecionada e preservada fora do filtro
    fireEvent.change(screen.getByLabelText(/Filtrar questões por série/i), { target: { value: '7º ano' } });
    expect(screen.getByText(/1 selecionada\(s\) fora do filtro atual/i)).toBeInTheDocument();
    expect(screen.getByText(/Exibindo 2 de 3 questões/i)).toBeInTheDocument();

    // Selecionar visíveis elegíveis seleciona apenas q2 (revisada), mantendo q1 e ignorando q3 (rascunho)
    fireEvent.click(screen.getByRole('button', { name: /Selecionar visíveis elegíveis/i }));
    expect(screen.getByText(/Questões da partida \(2 selecionadas\)/i)).toBeInTheDocument();

    // Busca sem resultado + Limpar filtros
    fireEvent.change(screen.getByLabelText(/Buscar questões/i), { target: { value: 'inexistente' } });
    expect(screen.getByText(/Nenhuma questão encontrada/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Limpar filtros/i })[0]);
    expect(screen.getByText(/Exibindo 3 de 3 questões/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('EditarSalaModal preserva epoch exato do prazo quando apenas título é editado (America/Belem)', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url.includes('/catalogo')) {
        return { ok: true, json: async () => ({ turmas: [], questoes: [] }) };
      }
      return { ok: true, json: async () => ({ modoEdicao: 'metadados', sala: { codigo: 'SAL1', revision: 2 } }) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const prazoOriginalMs = new Date(2026, 11, 15, 14, 37, 42).getTime();
    render(
      <EditarSalaModal
        estado={{
          codigo: 'SAL1',
          revision: 1,
          titulo: 'Título Antigo',
          modalidade: 'quiz',
          modoAplicacao: 'remota',
          prazoEmMs: prazoOriginalMs,
          turmaIds: ['t1'],
          questaoIds: ['q1'],
          finalidade: 'revisao',
        }}
        obterToken={async () => 'tok'}
      />,
    );

    const inputTitulo = screen.getByLabelText(/Título da sala/i);
    fireEvent.change(inputTitulo, { target: { value: 'Título Novo' } });
    fireEvent.click(screen.getByRole('button', { name: /Salvar edição da sala/i }));

    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/salas/SAL1/editar'), expect.anything()),
    );
    const callEditar = fetchMock.mock.calls.find(([u]) => u.includes('/salas/SAL1/editar'));
    const body = JSON.parse(callEditar[1].body);
    expect(body.prazoEmMs).toBe(prazoOriginalMs);
  });
});
