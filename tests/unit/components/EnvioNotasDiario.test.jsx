import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { EnvioNotasDiario } from '@/components/formularios/EnvioNotasDiario';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});
it('atualizar acompanhamento mantém uma única tabela ao lado do envio ao Diário', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({
      aplicacao: { id: 'ap', titulo: 'Formulário', revisao: 1 },
      contagens: { totalHistorico: 1, ativos: 1, recebidos: 1, pendentes: 0 },
      destinatarios: [{ destId: 'a', alunoNome: 'Ana', enviado: true }],
    }),
  );
  render(
    <AcompanhamentoAplicacao
      aplicacaoId="ap"
      contaUid="p"
      obterHeaders={headers}
    />,
  );
  await screen.findByText('Formulário');
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar lista' }));
  await screen.findByText('Lista atualizada.');
  expect(screen.getAllByRole('table')).toHaveLength(1);
});
const headers = async () => ({ Authorization: 'Bearer docente' });
const props = {
  contaUid: 'p',
  aplicacao: { id: 'ap', revisao: 1, calculoNota: { revisao: 1 } },
  recebidos: 2,
  obterHeaders: headers,
};
const contexto = {
  contexto: { turmaId: 't', turmaNome: '103', anoLetivo: 2026 },
  alunos: [
    { alunoId: 'a', nome: 'Ana', situacao: 'disponivel' },
    { alunoId: 'b', nome: 'Bia', situacao: 'disponivel' },
    { alunoId: 'c', nome: 'Caio', situacao: 'nao_enviado' },
  ],
  bimestres: [
    {
      bimestre: '1',
      config: { simuladoMaxLanca: 10, simuladoMaxFinal: 4 },
      atividades: [{ id: 'at', nome: 'Auto', max: 2 }],
    },
  ],
};
const previa = {
  planoId: 'pl',
  hash: 'hash',
  expiraEmMs: Date.now() + 1800000,
  turmaNome: '103',
  anoLetivo: 2026,
  bimestre: '1',
  destino: { nome: 'Auto', max: 2 },
  alteracoes: 1,
  substituicoes: 0,
  alertaTeto: false,
  linhas: [
    {
      alunoId: 'a',
      nome: 'Ana',
      situacao: 'apto',
      notaOrigem: 7.2,
      valorMaximoOrigem: 10,
      aproveitamento: 0.72,
      notaAtual: null,
      notaNova: 1.44,
      totalAntes: null,
      totalDepois: 1.44,
      acao: 'lancar',
    },
  ],
};
function api(confirmar) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (url, options) => {
      if (url.endsWith('/destinos')) return Response.json(contexto);
      if (url.includes('/envios'))
        return Response.json({ envios: [], proximoCursor: null });
      if (url.endsWith('/confirmar'))
        return confirmar
          ? confirmar(options)
          : Response.json({ recibo: { id: 'rec', ...previa, tipo: 'envio' } });
      return Response.json(previa);
    });
}
async function abrir() {
  fireEvent.click(
    screen.getByRole('button', { name: 'Enviar notas ao Diário' }),
  );
  await screen.findByLabelText('Bimestre');
}
async function planejar() {
  fireEvent.change(screen.getByLabelText('Bimestre'), {
    target: { value: '1' },
  });
  fireEvent.change(screen.getByLabelText('Atividade existente'), {
    target: { value: 'at' },
  });
  fireEvent.click(screen.getByLabelText('Selecionar Ana'));
  fireEvent.click(screen.getByRole('button', { name: 'Gerar prévia' }));
  await screen.findByRole('button', {
    name: 'Confirmar lançamento de 1 notas',
  });
}
it('não consulta ao montar; seleção vazia, prévia explícita e commit separado sem publicar Portal', async () => {
  const f = api();
  render(<EnvioNotasDiario {...props} />);
  expect(f).not.toHaveBeenCalled();
  await abrir();
  expect(screen.getByLabelText('Selecionar Ana')).not.toBeChecked();
  expect(screen.getByLabelText('Selecionar Caio')).toBeDisabled();
  await planejar();
  expect(screen.getByText('1,44')).toBeInTheDocument();
  expect(f.mock.calls.some(([u]) => u.endsWith('/confirmar'))).toBe(false);
  fireEvent.click(
    screen.getByRole('button', { name: 'Confirmar lançamento de 1 notas' }),
  );
  await screen.findByText(/Recibo: rec/);
  expect(f.mock.calls.every(([u]) => u.startsWith('/api/formularios/'))).toBe(
    true,
  );
  const body = JSON.parse(
    f.mock.calls.find(([u]) => u.endsWith('/previa'))[1].body,
  );
  expect(body.alunoIds).toEqual(['a']);
  expect(body.anoLetivo).toBe(2026);
});
it('mudança de seleção invalida prévia; conflito e teto exigem reconhecimentos separados', async () => {
  const f = api();
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  await planejar();
  fireEvent.click(screen.getByLabelText('Selecionar Bia'));
  expect(
    screen.queryByRole('button', { name: /Confirmar lançamento/ }),
  ).toBeNull();
  f.mockImplementation(async (url) =>
    Response.json(
      url.endsWith('/previa')
        ? {
            ...previa,
            substituicoes: 1,
            alertaTeto: true,
            linhas: [{ ...previa.linhas[0], acao: 'substituir', notaAtual: 0 }],
          }
        : contexto,
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Gerar prévia' }));
  const confirmar = await screen.findByRole('button', {
    name: /Confirmar lançamento/,
  });
  expect(confirmar).toBeDisabled();
  fireEvent.click(screen.getByLabelText(/Confirmo as substituições/));
  expect(confirmar).toBeDisabled();
  fireEvent.click(screen.getByLabelText(/Reconheço o teto/));
  expect(confirmar).toBeEnabled();
});
it('rascunho pendente ou cache ilegível bloqueia prévia e preserva conteúdo', async () => {
  api();
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  localStorage.setItem(
    'diario:p:v2',
    JSON.stringify({ pendente: true, turmas: ['rascunho'] }),
  );
  fireEvent.change(screen.getByLabelText('Bimestre'), {
    target: { value: '1' },
  });
  fireEvent.change(screen.getByLabelText('Atividade existente'), {
    target: { value: 'at' },
  });
  fireEvent.click(screen.getByLabelText('Selecionar Ana'));
  fireEvent.click(screen.getByRole('button', { name: 'Gerar prévia' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/rascunho/i);
  expect(JSON.parse(localStorage.getItem('diario:p:v2')).turmas).toEqual([
    'rascunho',
  ]);
  localStorage.setItem('diario:p:v2', '{');
  fireEvent.click(screen.getByRole('button', { name: 'Gerar prévia' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/cache/i);
});
it('retry de confirmação usa mesmo requestId, sem sucesso otimista nem duplo clique', async () => {
  let tentativas = 0;
  const f = api(async () => {
    if (++tentativas === 1) throw Error('Sem rede');
    return Response.json({ recibo: { id: 'rec', ...previa } });
  });
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  await planejar();
  const botao = screen.getByRole('button', { name: /Confirmar lançamento/ });
  fireEvent.click(botao);
  fireEvent.click(botao);
  expect(await screen.findByRole('alert')).toHaveTextContent('Sem rede');
  expect(screen.queryByText(/Recibo:/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /Confirmar lançamento/ }));
  await screen.findByText(/Recibo: rec/);
  const chamadas = f.mock.calls.filter(([u]) => u.endsWith('/confirmar'));
  expect(chamadas).toHaveLength(2);
  expect(JSON.parse(chamadas[0][1].body).requestId).toBe(
    JSON.parse(chamadas[1][1].body).requestId,
  );
});
it('troca de conta descarta resposta tardia da sessão anterior', async () => {
  let resolver;
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    () =>
      new Promise((r) => {
        resolver = r;
      }),
  );
  const view = render(<EnvioNotasDiario {...props} />);
  fireEvent.click(
    screen.getByRole('button', { name: 'Enviar notas ao Diário' }),
  );
  await waitFor(() => expect(resolver).toBeTruthy());
  view.rerender(<EnvioNotasDiario {...props} contaUid="outra" />);
  await act(async () => resolver(Response.json(contexto)));
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('histórico permite prévia reversa e exige outra confirmação para desfazer', async () => {
  const f = api();
  f.mockImplementation(async (url) =>
    Response.json(
      url.endsWith('/destinos')
        ? contexto
        : url.includes('/envios')
          ? {
              envios: [
                {
                  id: 'antigo',
                  ...previa,
                  tipo: 'envio',
                  origemAlterada: true,
                },
              ],
              proximoCursor: null,
            }
          : url.endsWith('/desfazer/previa')
            ? {
                ...previa,
                tipo: 'desfazer',
                linhas: [
                  {
                    ...previa.linhas[0],
                    notaAtual: 1.44,
                    notaNova: null,
                    acao: 'remover',
                  },
                ],
              }
            : {
                recibo: {
                  id: 'undo',
                  ...previa,
                  tipo: 'desfazer',
                  envioOrigem: 'antigo',
                },
              },
    ),
  );
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  expect(
    await screen.findByText(/Origem alterada desde o envio/),
  ).toBeInTheDocument();
  expect(screen.getByText('Ver notas e origem')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Prévia para desfazer' }));
  await screen.findByText('Prévia de desfazer');
  expect(f.mock.calls.some(([u]) => u.endsWith('/confirmar'))).toBe(false);
  fireEvent.click(
    screen.getByRole('button', { name: 'Confirmar desfazer de 1 notas' }),
  );
  await screen.findByText(/Recibo: undo/);
});
it('selecionar página inclui somente aptos visíveis e opções de nova atividade e simulado têm escalas explícitas', async () => {
  const f = api();
  f.mockImplementation(async (url) =>
    Response.json(
      url.endsWith('/destinos')
        ? {
            ...contexto,
            alunos: Array.from({ length: 30 }, (_, i) => ({
              alunoId: `a${i}`,
              nome: `Aluno ${i}`,
              situacao: 'disponivel',
            })),
          }
        : url.includes('/envios')
          ? { envios: [] }
          : previa,
    ),
  );
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  fireEvent.click(
    screen.getByRole('button', { name: 'Selecionar aptos desta página' }),
  );
  expect(screen.getByText(/25 selecionados/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
  expect(screen.getByLabelText('Selecionar Aluno 25')).not.toBeChecked();
  fireEvent.change(screen.getByLabelText('Destino'), {
    target: { value: 'nova' },
  });
  expect(screen.getByLabelText('Nome da nova atividade')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Destino'), {
    target: { value: 'simulado' },
  });
  fireEvent.change(screen.getByLabelText('Bimestre'), {
    target: { value: '1' },
  });
  expect(
    screen.getByText(/Escala de lançamento: 10. Peso no total: 4./),
  ).toBeInTheDocument();
});
it('rascunho surgido enquanto obtém token impede o POST', async () => {
  let liberarToken;
  let bloquearToken = false;
  const h = () =>
    bloquearToken
      ? new Promise((r) => {
          liberarToken = r;
        })
      : headers();
  const f = api();
  render(<EnvioNotasDiario {...props} obterHeaders={h} />);
  await abrir();
  fireEvent.change(screen.getByLabelText('Bimestre'), {
    target: { value: '1' },
  });
  fireEvent.change(screen.getByLabelText('Atividade existente'), {
    target: { value: 'at' },
  });
  fireEvent.click(screen.getByLabelText('Selecionar Ana'));
  bloquearToken = true;
  fireEvent.click(screen.getByRole('button', { name: 'Gerar prévia' }));
  await waitFor(() => expect(liberarToken).toBeTruthy());
  localStorage.setItem(
    'diario:p:v2',
    JSON.stringify({ turmas: [], pendente: true }),
  );
  await act(async () => liberarToken(await headers()));
  expect(await screen.findByRole('alert')).toHaveTextContent(/rascunho/i);
  expect(f.mock.calls.some(([u]) => u.endsWith('/previa'))).toBe(false);
});
it('rascunho surgido durante commit é preservado com aviso, sem esconder recibo confirmado', async () => {
  let resolver;
  api(
    () =>
      new Promise((r) => {
        resolver = r;
      }),
  );
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  await planejar();
  fireEvent.click(screen.getByRole('button', { name: /Confirmar lançamento/ }));
  await waitFor(() => expect(resolver).toBeTruthy());
  const rascunho = JSON.stringify({
    turmas: ['edição durante rede'],
    pendente: true,
  });
  localStorage.setItem('diario:p:v2', rascunho);
  await act(async () =>
    resolver(Response.json({ recibo: { id: 'rec', ...previa } })),
  );
  expect(await screen.findByText(/Recibo: rec/)).toBeInTheDocument();
  expect(screen.getByText(/Surgiu um rascunho local/)).toBeInTheDocument();
  expect(localStorage.getItem('diario:p:v2')).toBe(rascunho);
});
it('retry depois de expirar a prévia mantém requestId para obter recibo de commit com resposta perdida', async () => {
  let tentativas = 0;
  const f = api(async () => {
    if (++tentativas === 1) throw Error('Resposta perdida');
    return Response.json({ recibo: { id: 'rec', ...previa } });
  });
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  await planejar();
  fireEvent.click(screen.getByRole('button', { name: /Confirmar lançamento/ }));
  await screen.findByRole('alert');
  vi.spyOn(Date, 'now').mockReturnValue(previa.expiraEmMs + 1000);
  fireEvent.click(screen.getByRole('button', { name: /Confirmar lançamento/ }));
  await screen.findByText(/Recibo: rec/);
  const chamadas = f.mock.calls.filter(([u]) => u.endsWith('/confirmar'));
  expect(chamadas).toHaveLength(2);
  expect(JSON.parse(chamadas[0][1].body).requestId).toBe(
    JSON.parse(chamadas[1][1].body).requestId,
  );
});
it('teclado fecha diálogo com Escape e restaura foco ao botão', async () => {
  api();
  render(<EnvioNotasDiario {...props} />);
  await abrir();
  expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(
    true,
  );
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Enviar notas ao Diário' }),
  ).toHaveFocus();
});
