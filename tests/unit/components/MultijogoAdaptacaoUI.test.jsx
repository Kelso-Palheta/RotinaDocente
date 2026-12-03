// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BancoQuestoes } from '@/components/aula-gamificada/BancoQuestoes';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Lote B UI — Prontidão multijogo, aprovação conjunta e padrão 4 alternativas', () => {
  it('exibe prontidão por formato, sinaliza legado <4 alternativas e envia apenas formatos faltantes no retry', async () => {
    const fetchMock = vi.fn(async (url, opts) => {
      if (String(url).includes('/variantes/aprovar')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({
            questao: {
              ...questaoBase,
              variantes: {
                ...questaoBase.variantes,
                pares: { ...questaoBase.variantes.pares, status: 'pronta', aprovada: true },
              },
            },
          }),
        };
      }
      if (String(url).includes('/adaptar')) {
        const body = JSON.parse(opts.body);
        expect(body.formatos).toEqual(['pares']);
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({
            questao: {
              ...questaoBase,
              variantes: {
                ...questaoBase.variantes,
                pares: {
                  formato: 'pares',
                  status: 'aguardando_revisao',
                  aprovada: false,
                  dados: { pares: [] },
                },
              },
            },
          }),
        };
      }
      return { ok: true, status: 200, headers: new Headers(), json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    const questaoBase = {
      id: 'q-ui-1',
      revision: 2,
      status: 'revisada',
      tipo: 'multipla_escolha',
      dificuldade: 'medio',
      disciplina: 'Biologia',
      anoEscolar: '1º ano EM',
      conteudo: 'Célula',
      enunciado: 'Qual organela realiza respiração celular?',
      alternativas: [
        { id: 'A', texto: 'Mitocôndria' },
        { id: 'B', texto: 'Ribossomo' },
        { id: 'C', texto: 'Lisossomo' },
      ],
      respostaCorreta: 'A',
      variantes: {
        multipla_escolha: { formato: 'multipla_escolha', status: 'pronta', aprovada: true },
        pares: { formato: 'pares', status: 'pendente', aprovada: false, dados: null },
        ordenacao: {
          formato: 'ordenacao',
          status: 'contexto_insuficiente',
          aprovada: false,
          dados: null,
          motivoPendencia: 'Sem critério sequencial.',
        },
      },
    };

    const onQuestaoAtualizada = vi.fn();
    render(
      <BancoQuestoes
        questoes={[questaoBase]}
        turmas={[]}
        obterToken={async () => 'tok-1'}
        onQuestaoAtualizada={onQuestaoAtualizada}
      />
    );

    expect(screen.getByText(/Complementar para 4 alternativas/i)).toBeTruthy();
    expect(screen.getByText(/Múltipla escolha: Pronta/i)).toBeTruthy();
    expect(screen.getByText(/Pares: Pendente/i)).toBeTruthy();
    expect(screen.getByText(/Ordenação: Contexto insuficiente/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Preparar formatos faltantes/i }));
    await waitFor(() => expect(onQuestaoAtualizada).toHaveBeenCalledTimes(1));
  });

  it('permite aprovar variantes aguardando revisão em conjunto', async () => {
    const questaoAguardando = {
      id: 'q-ui-2',
      revision: 2,
      status: 'revisada',
      tipo: 'multipla_escolha',
      dificuldade: 'facil',
      disciplina: 'História',
      anoEscolar: '1º ano EM',
      conteudo: 'Independência',
      enunciado: 'Em que ano ocorreu a Independência do Brasil?',
      alternativas: [
        { id: 'A', texto: '1822' },
        { id: 'B', texto: '1889' },
        { id: 'C', texto: '1500' },
        { id: 'D', texto: '1930' },
      ],
      respostaCorreta: 'A',
      variantes: {
        multipla_escolha: { formato: 'multipla_escolha', status: 'pronta', aprovada: true },
        pares: { formato: 'pares', status: 'aguardando_revisao', aprovada: false, dados: { pares: [] } },
        ordenacao: { formato: 'ordenacao', status: 'contexto_insuficiente', aprovada: false, dados: null },
      },
    };

    const fetchMock = vi.fn(async (url, opts) => {
      expect(String(url)).toContain('/questoes/q-ui-2/variantes/aprovar');
      const body = JSON.parse(opts.body);
      expect(body.formatos).toEqual(['pares']);
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({
          questao: {
            ...questaoAguardando,
            variantes: {
              ...questaoAguardando.variantes,
              pares: { ...questaoAguardando.variantes.pares, status: 'pronta', aprovada: true },
            },
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const onQuestaoAtualizada = vi.fn();
    render(
      <BancoQuestoes
        questoes={[questaoAguardando]}
        turmas={[]}
        obterToken={async () => 'tok-1'}
        onQuestaoAtualizada={onQuestaoAtualizada}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Aprovar variantes/i }));
    await waitFor(() => expect(onQuestaoAtualizada).toHaveBeenCalledTimes(1));
  });
});
