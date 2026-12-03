// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BancoQuestoes } from '@/components/aula-gamificada/BancoQuestoes';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { criarHandlerAulaGamificada } from '@/infraestrutura/aula-gamificada/httpServidor';
import { hashFonteQuestao } from '@/dominio/aula-gamificada/variantes';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function storeMemoriaComQuestao(questaoInicial) {
  const docs = new Map([[`aulaGamificadaDocentes/prof-1/questoes/${questaoInicial.id}`, structuredClone(questaoInicial)]]);
  const snap = (p) => (docs.has(p) ? structuredClone(docs.get(p)) : null);
  return {
    docs,
    get: async (p) => snap(p),
    list: async (col) =>
      [...docs.entries()]
        .filter(([k]) => k.startsWith(`${col}/`) && !k.slice(col.length + 1).includes('/'))
        .map(([, v]) => structuredClone(v)),
    set: async (p, v) => docs.set(p, structuredClone(v)),
    transaction: async (fn) => {
      const staged = [];
      const tx = {
        get: async (p) => snap(p),
        set: (p, v) => staged.push(['set', p, v]),
        delete: (p) => staged.push(['delete', p]),
      };
      const res = await fn(tx);
      for (const [op, p, v] of staged) {
        if (op === 'set') docs.set(p, structuredClone(v));
        if (op === 'delete') docs.delete(p);
      }
      return res;
    },
  };
}

describe('Lote B R2 UI→HTTP→Persistência — Edição real de variantes e controle de versão (M-R8/M-R9)', () => {
  it('exibe ordenação na sequência de respostaCorreta, edita gabarito/pares/ordem via HTTP real e bloqueia versão obsoleta', async () => {
    const baseOrig = {
      id: 'q-ed-1',
      revision: 2,
      status: 'revisada',
      professorId: 'prof-1',
      tipo: 'pares',
      dificuldade: 'medio',
      disciplina: 'Biologia',
      anoEscolar: '1º ano EM',
      conteudo: 'Organização celular',
      enunciado: 'Associe cada estrutura à sua escala.',
      pares: [
        { id: 'par1', esquerda: { id: 'e1', texto: 'Célula' }, direita: { id: 'd1', texto: 'Unidade básica' } },
        { id: 'par2', esquerda: { id: 'e2', texto: 'Tecido' }, direita: { id: 'd2', texto: 'Conjunto celular' } },
      ],
      respostaCorreta: [
        { esquerdaId: 'e1', direitaId: 'd1' },
        { esquerdaId: 'e2', direitaId: 'd2' },
      ],
      explicacao: 'Hierarquia biológica.',
    };
    const hashFonte = hashFonteQuestao(baseOrig);
    const questao = {
      ...baseOrig,
      familiaId: 'q-ed-1',
      origemQuestaoId: 'q-ed-1',
      hashFonte,
      variantes: {
        pares: {
          formato: 'pares',
          status: 'pronta',
          origem: 'original',
          revisaoFonte: 2,
          hashFonte,
          aprovada: true,
          dados: { enunciado: baseOrig.enunciado, pares: baseOrig.pares, respostaCorreta: baseOrig.respostaCorreta, explicacao: baseOrig.explicacao },
        },
        multipla_escolha: {
          formato: 'multipla_escolha',
          status: 'aguardando_revisao',
          origem: 'ia',
          revisaoFonte: 2,
          hashFonte,
          versaoVariante: 1,
          hashVariante: 'hv_mc_1',
          aprovada: false,
          dados: {
            enunciado: 'Qual é a menor unidade viva?',
            alternativas: [
              { id: 'A', texto: 'Tecido' },
              { id: 'B', texto: 'Célula' },
              { id: 'C', texto: 'Órgão' },
              { id: 'D', texto: 'Sistema' },
            ],
            respostaCorreta: 'A',
            explicacao: 'Antes da correção.',
          },
        },
        ordenacao: {
          formato: 'ordenacao',
          status: 'aguardando_revisao',
          origem: 'ia',
          revisaoFonte: 2,
          hashFonte,
          versaoVariante: 1,
          hashVariante: 'hv_ord_1',
          aprovada: false,
          dados: {
            enunciado: 'Ordene do menor para o maior nível.',
            criterioOrdenacao: 'Complexidade estrutural',
            // Array físico propositalmente embaralhado em relação à respostaCorreta ['o1', 'o2', 'o3']!
            itens: [
              { id: 'o3', texto: 'Órgão' },
              { id: 'o1', texto: 'Célula' },
              { id: 'o2', texto: 'Tecido' },
            ],
            respostaCorreta: ['o1', 'o2', 'o3'],
            explicacao: 'Célula -> Tecido -> Órgão.',
          },
        },
      },
    };

    const store = storeMemoriaComQuestao(questao);
    const service = new AulaGamificadaService({ store, agora: () => 5000, gerarId: () => 'id-1' });
    const handler = criarHandlerAulaGamificada({
      service,
      autenticar: async () => ({ tipo: 'professor', uid: 'prof-1' }),
    });

    vi.stubGlobal('fetch', async (url, init = {}) => {
      const partes = String(url).replace('/api/aula-gamificada/', '').split('/');
      const headers = new Headers(init.headers || {});
      headers.set('origin', 'http://localhost');
      const req = new Request(`http://localhost${url}`, {
        method: init.method || 'GET',
        headers,
        body: init.body,
      });
      return handler(req, { params: Promise.resolve({ partes }) });
    });

    const onQuestaoAtualizada = vi.fn();
    render(
      <BancoQuestoes
        questoes={[questao]}
        turmas={[]}
        obterToken={async () => 'tok-prof-1'}
        onQuestaoAtualizada={onQuestaoAtualizada}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Conferir e editar conteúdo das variantes/i }));

    // Confere que a prévia da ordenação respeita respostaCorreta ['o1', 'o2', 'o3'] -> 1º é 'Célula'
    expect(screen.getByLabelText('Item 1 da ordenação').value).toBe('Célula');
    expect(screen.getByLabelText('Item 2 da ordenação').value).toBe('Tecido');
    expect(screen.getByLabelText('Item 3 da ordenação').value).toBe('Órgão');

    // Corrige gabarito da múltipla escolha de A para B e ajusta texto da alternativa D
    fireEvent.click(screen.getByLabelText('Marcar alternativa B como correta'));
    fireEvent.change(screen.getByLabelText('Alternativa D da variante'), {
      target: { value: 'Organismo' },
    });

    // Ajusta critério da ordenação e sobe Item 2 ('Tecido' <-> 'Célula')
    fireEvent.change(screen.getByLabelText(/Critério de ordenação/i), {
      target: { value: 'Ordem pedagógica revisada' },
    });
    fireEvent.click(screen.getByLabelText('Subir item 2'));
    expect(screen.getByLabelText('Item 1 da ordenação').value).toBe('Tecido');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Aprovar variantes' }));
    });

    await waitFor(() => expect(onQuestaoAtualizada).toHaveBeenCalledTimes(1));
    const persistida = await store.get('aulaGamificadaDocentes/prof-1/questoes/q-ed-1');
    expect(persistida.variantes.multipla_escolha.aprovada).toBe(true);
    expect(persistida.variantes.multipla_escolha.dados.respostaCorreta).toBe('B');
    expect(persistida.variantes.multipla_escolha.dados.alternativas.find((a) => a.id === 'D').texto).toBe('Organismo');
    expect(persistida.variantes.ordenacao.dados.criterioOrdenacao).toBe('Ordem pedagógica revisada');
    expect(persistida.variantes.ordenacao.dados.respostaCorreta).toEqual(['o2', 'o1', 'o3']);

    // Versão antiga (versaoVariante: 1 quando já avançou para 2) retorna 409!
    await expect(
      service.aprovarVariantes({ tipo: 'professor', uid: 'prof-1' }, 'q-ed-1', {
        formatos: ['ordenacao'],
        versoesVariantes: { ordenacao: 1 },
        expectedRevision: 2,
        requestId: 'stale-attempt',
      })
    ).rejects.toMatchObject({ status: 409 });
  });
});
