import React, { useState } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { it, expect, vi, afterEach } from 'vitest';
import { AssistenciaPlano } from '@/components/assistencia-ia/AssistenciaPlano';

afterEach(cleanup);

const inicial = {
  tipo: 'normal',
  abrangencia: 'conteudo',
  escala: 'aula',
  disciplina: 'Arte',
  anoEscolar: '1º ano EM',
  conteudo: 'Cores',
  objetivo: 'Comparar cores',
  contexto: { avaliacao: '' },
  etapas: [{ id: 'e1', titulo: 'Prática', orientacao: '' }]
};

it('primeira resposta disponível com segunda pendente: aplicar desabilitado e sem mutação; ao resolver segunda, ambos aceites funcionam sequencialmente', async () => {
  let resolverSegunda;
  let planoAtual = inicial;
  const requisitar = vi.fn(async (_url, op) => {
    if (JSON.parse(op.body).contexto.campo === 'orientacao') {
      return { ok: true, json: async () => ({ sugestao: { texto: 'Orientação recebida' } }) };
    }
    return new Promise((resolve) => {
      resolverSegunda = resolve;
    });
  });

  function Editor() {
    const [plano, setPlano] = useState(inicial);
    const salvar = (p) => {
      planoAtual = p;
      setPlano(p);
    };
    return (
      <AssistenciaPlano
        plano={plano}
        onAplicar={salvar}
        obterToken={async () => 'token'}
        obterCredenciais={async () => ({
          headers: { 'x-user-ai-key': 'teste' },
          contaId: 'A',
          contaAtual: () => 'A'
        })}
        requisitar={requisitar}
      />
    );
  }

  render(<Editor />);
  fireEvent.click(screen.getByRole('button', { name: /preencher campos vazios/i }));
  fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
  fireEvent.click(screen.getByRole('button', { name: /consultar ia para vazios/i }));

  // Primeira resposta chegou
  await screen.findByText('Orientação recebida');
  await waitFor(() => expect(requisitar).toHaveBeenCalledTimes(2));

  // Segunda chamada ainda está pendente: botão aplicar DEVE estar desabilitado
  const botaoAplicar1 = screen.getByRole('button', { name: /aplicar no rascunho/i });
  expect(botaoAplicar1).toBeDisabled();

  // Tentar clicar não altera o plano
  fireEvent.click(botaoAplicar1);
  expect(planoAtual.etapas[0].orientacao).toBe('');

  // Resolve a segunda requisição
  await act(async () => {
    resolverSegunda({ ok: true, json: async () => ({ sugestao: { texto: 'Avaliação recebida' } }) });
  });

  // Ocupado encerra: botão "Consultando..." desaparece e status não trava em "Aguardando sugestão"
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Consultando...' })).toBeNull();
  });
  expect(screen.getByRole('status')).not.toHaveTextContent('Aguardando sugestão');

  // Ambas as propostas estão visíveis e com botões aplicar habilitados
  expect(screen.getByText('Orientação recebida')).toBeInTheDocument();
  expect(screen.getByText('Avaliação recebida')).toBeInTheDocument();

  const botoesHabilitados = screen.getAllByRole('button', { name: /aplicar no rascunho/i });
  expect(botoesHabilitados).toHaveLength(2);
  expect(botoesHabilitados[0]).not.toBeDisabled();
  expect(botoesHabilitados[1]).not.toBeDisabled();

  // Aceita a primeira proposta (orientação)
  fireEvent.click(botoesHabilitados[0]);
  expect(planoAtual.etapas[0].orientacao).toBe('Orientação recebida');
  expect(planoAtual.contexto.avaliacao).toBe('');

  // A segunda proposta continua na fila e é aceita em seguida
  expect(screen.getByText('Avaliação recebida')).toBeInTheDocument();
  const botaoRestante = screen.getByRole('button', { name: /aplicar no rascunho/i });
  expect(botaoRestante).not.toBeDisabled();
  fireEvent.click(botaoRestante);

  // Ambos os aceites concluídos com sucesso no estado real
  expect(planoAtual.etapas[0].orientacao).toBe('Orientação recebida');
  expect(planoAtual.contexto.avaliacao).toBe('Avaliação recebida');
  expect(planoAtual.objetivo).toBe('Comparar cores');
});

it('falha parcial na segunda chamada: encerra ocupado, exibe erro, libera UI e mantém primeira prévia válida para aplicação', async () => {
  let rejeitarSegunda;
  let planoAtual = inicial;
  const requisitar = vi.fn(async (_url, op) => {
    if (JSON.parse(op.body).contexto.campo === 'orientacao') {
      return { ok: true, json: async () => ({ sugestao: { texto: 'Orientação prévia' } }) };
    }
    return new Promise((resolve) => {
      rejeitarSegunda = resolve;
    });
  });

  function Editor() {
    const [plano, setPlano] = useState(inicial);
    const salvar = (p) => {
      planoAtual = p;
      setPlano(p);
    };
    return (
      <AssistenciaPlano
        plano={plano}
        onAplicar={salvar}
        obterToken={async () => 'token'}
        obterCredenciais={async () => ({
          headers: { 'x-user-ai-key': 'teste' },
          contaId: 'A',
          contaAtual: () => 'A'
        })}
        requisitar={requisitar}
      />
    );
  }

  render(<Editor />);
  fireEvent.click(screen.getByRole('button', { name: /preencher campos vazios/i }));
  fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
  fireEvent.click(screen.getByRole('button', { name: /consultar ia para vazios/i }));

  await screen.findByText('Orientação prévia');

  // Segunda chamada falha com 503 do gate
  await act(async () => {
    rejeitarSegunda({
      ok: false,
      status: 503,
      json: async () => ({ message: 'Revisão dos termos pendente (IA-03)' })
    });
  });

  // Alerta exibido e ocupado encerrado
  await screen.findByRole('alert');
  expect(screen.getByRole('alert')).toHaveTextContent('Revisão dos termos pendente (IA-03)');
  expect(screen.queryByRole('button', { name: 'Consultando...' })).toBeNull();

  // A prévia válida obtida na primeira chamada é mantida e pode ser aplicada
  expect(screen.getByText('Orientação prévia')).toBeInTheDocument();
  const botaoAplicar = screen.getByRole('button', { name: /aplicar no rascunho/i });
  expect(botaoAplicar).not.toBeDisabled();

  fireEvent.click(botaoAplicar);
  expect(planoAtual.etapas[0].orientacao).toBe('Orientação prévia');
});
