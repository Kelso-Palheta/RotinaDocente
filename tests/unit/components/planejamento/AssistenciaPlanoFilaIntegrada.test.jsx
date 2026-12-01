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

it('aceitar orientação no editor com estado real preserva avaliação ainda não aceita', async () => {
  const requisitar = vi.fn(async (_url, op) => ({
    ok: true,
    json: async () => ({
      sugestao: {
        texto: JSON.parse(op.body).contexto.campo === 'orientacao' ? 'Orientação proposta' : 'Avaliação pendente'
      }
    })
  }));

  function Editor() {
    const [plano, setPlano] = useState(inicial);
    return (
      <AssistenciaPlano
        plano={plano}
        onAplicar={setPlano}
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

  await screen.findByText('Avaliação pendente');
  await waitFor(() => expect(requisitar).toHaveBeenCalledTimes(2));

  fireEvent.click(screen.getAllByRole('button', { name: /aplicar no rascunho/i })[0]);
  expect(screen.getByText('Avaliação pendente')).toBeInTheDocument();
});

it('dois aceites sucessivos com estado real: orientação depois avaliação, ambos preservados no rascunho sem alterar outras propriedades', async () => {
  let planoFinal = null;
  const requisitar = vi.fn(async (_url, op) => ({
    ok: true,
    json: async () => ({
      sugestao: {
        texto: JSON.parse(op.body).contexto.campo === 'orientacao' ? 'Orientação prática gerada' : 'Critérios de avaliação gerados'
      }
    })
  }));

  function Editor() {
    const [plano, setPlano] = useState(inicial);
    const aplicarComLog = (p) => {
      planoFinal = p;
      setPlano(p);
    };
    return (
      <AssistenciaPlano
        plano={plano}
        onAplicar={aplicarComLog}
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

  await screen.findByText('Critérios de avaliação gerados');
  expect(screen.getByText('Orientação prática gerada')).toBeInTheDocument();

  // Aplica o primeiro item (orientação)
  const botoes1 = screen.getAllByRole('button', { name: /aplicar no rascunho/i });
  fireEvent.click(botoes1[0]);

  // Primeiro aplicado no estado real
  expect(planoFinal.etapas[0].orientacao).toBe('Orientação prática gerada');
  expect(planoFinal.contexto.avaliacao).toBe('');
  expect(planoFinal.objetivo).toBe('Comparar cores');
  expect(planoFinal.conteudo).toBe('Cores');

  // O segundo item permanece na fila e pode ser aplicado
  expect(screen.getByText('Critérios de avaliação gerados')).toBeInTheDocument();
  const botoes2 = screen.getAllByRole('button', { name: /aplicar no rascunho/i });
  expect(botoes2).toHaveLength(1);
  fireEvent.click(botoes2[0]);

  // Ambos preservados no rascunho com o estado real, nenhuma propriedade alheia modificada
  expect(planoFinal.etapas[0].orientacao).toBe('Orientação prática gerada');
  expect(planoFinal.contexto.avaliacao).toBe('Critérios de avaliação gerados');
  expect(planoFinal.objetivo).toBe('Comparar cores');
  expect(planoFinal.conteudo).toBe('Cores');
  expect(planoFinal.disciplina).toBe('Arte');
  expect(planoFinal.anoEscolar).toBe('1º ano EM');

  // Fila esvaziada após todos aplicados
  expect(screen.queryByText('Orientação prática gerada')).toBeNull();
  expect(screen.queryByText('Critérios de avaliação gerados')).toBeNull();
});

it('aceitar objetivo altera o contexto compartilhado, invalidando propostas dependentes restantes na fila e explicando a necessidade de nova geração', async () => {
  const planoComObjetivoVazio = {
    ...inicial,
    objetivo: ''
  };

  const requisitar = vi.fn(async (_url, op) => {
    const ctx = JSON.parse(op.body).contexto;
    const txt = ctx.campo === 'objetivo' ? 'Objetivo aceito pelo professor' : `Sugestão para ${ctx.campo}`;
    return { ok: true, json: async () => ({ sugestao: { texto: txt } }) };
  });

  function Editor() {
    const [plano, setPlano] = useState(planoComObjetivoVazio);
    return (
      <AssistenciaPlano
        plano={plano}
        onAplicar={setPlano}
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

  await screen.findByText('Objetivo aceito pelo professor');
  await waitFor(() => expect(requisitar).toHaveBeenCalledTimes(3)); // objetivo, orientacao, avaliacao

  // Aplica a primeira proposta (Objetivo de aprendizagem)
  const botoes = screen.getAllByRole('button', { name: /aplicar no rascunho/i });
  fireEvent.click(botoes[0]);

  // As propostas dependentes (orientacao e avaliacao) foram invalidadas porque o objetivo compartilhado mudou
  expect(screen.queryByText('Sugestão para orientacao')).toBeNull();
  expect(screen.queryByText('Sugestão para avaliacao')).toBeNull();

  // O aviso explica que as propostas dependentes foram invalidadas e precisam de nova geração
  expect(screen.getByRole('status')).toHaveTextContent(/invalidadas pela alteração e precisam de nova geração/i);

  // Nenhuma requisição automática adicional foi disparada
  expect(requisitar).toHaveBeenCalledTimes(3);
});

it('edição manual externa do plano descarta propostas pendentes da fila', async () => {
  const requisitar = vi.fn(async () => ({
    ok: true,
    json: async () => ({ sugestao: { texto: 'Sugestão pendente' } })
  }));

  function Editor() {
    const [plano, setPlano] = useState(inicial);
    return (
      <div>
        <button type="button" onClick={() => setPlano((p) => ({ ...p, conteudo: 'Conteúdo alterado manualmente' }))}>
          Editar manual
        </button>
        <AssistenciaPlano
          plano={plano}
          onAplicar={setPlano}
          obterToken={async () => 'token'}
          obterCredenciais={async () => ({
            headers: { 'x-user-ai-key': 'teste' },
            contaId: 'A',
            contaAtual: () => 'A'
          })}
          requisitar={requisitar}
        />
      </div>
    );
  }

  render(<Editor />);
  fireEvent.click(screen.getByRole('button', { name: /preencher campos vazios/i }));
  fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
  fireEvent.click(screen.getByRole('button', { name: /consultar ia para vazios/i }));

  await screen.findAllByText('Sugestão pendente');

  // Dispara edição manual externa
  fireEvent.click(screen.getByRole('button', { name: 'Editar manual' }));

  // Propostas antigas são descartadas
  await waitFor(() => {
    expect(screen.queryByText('Sugestão pendente')).toBeNull();
  });
});

it('troca de conta descarta propostas pendentes da fila', async () => {
  let conta = 'conta-1';
  const requisitar = vi.fn(async () => ({
    ok: true,
    json: async () => ({ sugestao: { texto: 'Sugestão da conta 1' } })
  }));

  function Editor() {
    const [plano, setPlano] = useState(inicial);
    const [, forcarRender] = useState(0);
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            conta = 'conta-2';
            forcarRender((n) => n + 1);
          }}
        >
          Trocar conta
        </button>
        <AssistenciaPlano
          plano={plano}
          onAplicar={setPlano}
          obterToken={async () => 'token'}
          obterCredenciais={async () => ({
            headers: { 'x-user-ai-key': 'teste' },
            contaId: conta,
            contaAtual: () => conta
          })}
          requisitar={requisitar}
        />
      </div>
    );
  }

  render(<Editor />);
  fireEvent.click(screen.getByRole('button', { name: /preencher campos vazios/i }));
  fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
  fireEvent.click(screen.getByRole('button', { name: /consultar ia para vazios/i }));

  await screen.findAllByText('Sugestão da conta 1');

  // Troca de conta
  fireEvent.click(screen.getByRole('button', { name: 'Trocar conta' }));

  // Propostas da conta anterior são descartadas
  await waitFor(() => {
    expect(screen.queryByText('Sugestão da conta 1')).toBeNull();
  });
});

it('falha parcial preserva as prévias válidas já obtidas na fila', async () => {
  let chamada = 0;
  const requisitar = vi.fn(async () => {
    chamada++;
    if (chamada === 1) {
      return { ok: true, json: async () => ({ sugestao: { texto: 'Primeira sugestão com sucesso' } }) };
    }
    return { ok: false, status: 503, json: async () => ({ message: 'Revisão dos termos pendente (IA-03)' }) };
  });

  function Editor() {
    const [plano, setPlano] = useState(inicial);
    return (
      <AssistenciaPlano
        plano={plano}
        onAplicar={setPlano}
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

  // Exibe erro da segunda chamada
  await screen.findByRole('alert');
  expect(screen.getByRole('alert')).toHaveTextContent('Revisão dos termos pendente (IA-03)');

  // A primeira sugestão obtida com sucesso é preservada na fila
  expect(screen.getByText('Primeira sugestão com sucesso')).toBeInTheDocument();
});
