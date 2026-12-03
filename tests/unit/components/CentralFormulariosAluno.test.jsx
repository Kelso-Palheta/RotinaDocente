import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { FormularioAluno } from '@/components/formularios/FormularioAluno';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';

const pushMock = vi.fn();
const routerMock = { push: pushMock, replace: pushMock };
vi.mock('../../../frontend/node_modules/next/navigation.js', () => ({
  useRouter: () => routerMock,
}));

describe('CF-09 e CF-15: Link autenticado, redirecionamento seguro e preservação em falha de rede', () => {
  afterEach(() => {
    cleanup();
    pushMock.mockReset();
    vi.restoreAllMocks();
  });

  it('redireciona para /aluno?next=... sem credencial na URL quando retorna 401', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({ message: 'Faça login' }, { status: 401 })
    );

    render(<FormularioAluno aplicacaoId="ap-123" />);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/aluno?next=%2Faluno%2Fformularios%2Fap-123');
    });
    expect(pushMock.mock.calls[0][0]).not.toMatch(/loginKey|token|segredo/i);
  });

  it('preserva texto digitado e não exibe sucesso quando envio falha na rede', async () => {
    const modelo = criarModeloJogosEstudantes('form-1');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    // GET inicial
    fetchSpy.mockResolvedValueOnce(
      Response.json({
        aplicacao: {
          aplicacaoId: 'ap-1',
          versaoId: 'v-1',
          titulo: 'Jogos Escolares 1º A',
          prazoEmMs: Date.now() + 86_400_000,
          estadoEfetivo: 'aberta',
          situacao: 'pendente',
        },
        formulario: { ...modelo, versaoId: 'v-1' },
        rascunho: null,
        recibo: null,
      })
    );

    // POST enviar -> falha 503
    fetchSpy.mockResolvedValueOnce(
      Response.json({ message: 'Serviço temporariamente indisponível.' }, { status: 503 })
    );

    render(<FormularioAluno aplicacaoId="ap-1" />);

    await screen.findByText('Jogos Escolares — participação e autoavaliação');
    const campoReflexao = screen.getByLabelText(/Como você avalia sua participação, considerando suas possibilidades, e o que gostaria de melhorar\?/i);
    fireEvent.change(campoReflexao, { target: { value: 'Minha reflexão importante preservada.' } });

    fireEvent.click(screen.getByRole('button', { name: 'Enviar avaliação' }));

    await screen.findByRole('alert');
    expect(campoReflexao).toHaveValue('Minha reflexão importante preservada.');
    expect(screen.queryByText(/Recibo confirmado/i)).not.toBeInTheDocument();
  });
});
