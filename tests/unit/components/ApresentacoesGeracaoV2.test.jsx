import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { EstudioApresentacoesConteudo } from '@/components/apresentacoes/EstudioApresentacoesConteudo';
import { criarHandlerApresentacoes } from '@/infraestrutura/apresentacoes/http';
import { ApresentacoesService } from '@/aplicacao/apresentacoes/ApresentacoesService';
import { GeminiGratisGateway } from '@/infraestrutura/apresentacoes/GeminiGratisGateway';

vi.mock('@/hooks/useAIConfig', () => ({
  useAIConfig: () => ({
    provider: 'gemini',
    temChave: true,
    getAIHeaders: () => ({ 'x-user-ai-provider': 'gemini', 'x-user-ai-key': 'chave-teste-free' }),
  }),
}));
vi.mock('@/components/ai/ModalConectarIA', () => ({ ModalConectarIA: () => null }));
vi.mock('@/components/aula-gamificada/api', () => ({
  listarPlanos: async () => ({ planos: [] }),
  obterPlano: vi.fn(),
}));
vi.mock('@/components/apresentacoes/SlideVisual', () => ({
  default: ({ slide }) => <div data-testid="slide-preview">{slide.titulo}</div>,
}));

function criarRespostaGemini(titulo = 'Apresentação Gerada') {
  return Response.json({
    candidates: [
      {
        finishReason: 'STOP',
        content: {
          parts: [
            {
              text: JSON.stringify({
                titulo,
                temaVisual: 'vibrante',
                slides: [
                  { layout: 'capa', titulo, subtitulo: '6º ano', pontos: ['Introdução'] },
                  { layout: 'conteudo', titulo: 'Conceito Central', pontos: ['Definição clara'] },
                  { layout: 'comparacao', titulo: 'Antes e Depois', pontos: ['Comparar A', 'Comparar B'] },
                  { layout: 'sequencia', titulo: 'Etapas', pontos: ['Passo 1', 'Passo 2'] },
                  { layout: 'conteudo', titulo: 'Aplicação', pontos: ['Exemplo prático'] },
                  { layout: 'conteudo', titulo: 'Síntese', pontos: ['Resumo final'] },
                ],
              }),
            },
          ],
        },
      },
    ],
  });
}

function conectarPonteHTTP({ geminiFetch, uidAtual = () => 'docente-1' }) {
  const ia = new GeminiGratisGateway({ fetch: geminiFetch });
  const service = new ApresentacoesService({ ia, store: { obterPlano: vi.fn() } });
  const handler = criarHandlerApresentacoes({
    autenticar: async () => ({ tipo: 'professor', uid: uidAtual() }),
    service,
    tipo: 'gerar',
  });

  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init = {}) => {
    if (String(url).includes('/api/apresentacoes/gerar')) {
      const bytes = new TextEncoder().encode(init.body || '{}');
      const req = {
        method: init.method || 'POST',
        url: `https://app.rotinadocente.test${url}`,
        headers: new Headers({
          origin: 'https://app.rotinadocente.test',
          ...(init.headers || {}),
        }),
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(bytes);
            controller.close();
          },
        }),
        signal: init.signal,
      };
      return handler(req);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });
}

function preencherFormularioBasico() {
  fireEvent.change(screen.getByLabelText('Tema da apresentação'), {
    target: { value: 'Sistema Solar' },
  });
  fireEvent.click(
    screen.getByLabelText('Minha chave pertence a projeto Free do Gemini, sem faturamento habilitado.')
  );
}

describe('S1 UI Estúdio -> HTTP -> Service -> Gateway', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('exibe estados explícitos sem porcentagem falsa e conclui em Pronto para revisão', async () => {
    let resolverGemini;
    const geminiFetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverGemini = resolve;
        })
    );
    conectarPonteHTTP({ geminiFetch });

    const repo = { listar: async () => [], salvar: vi.fn() };
    render(<EstudioApresentacoesConteudo uid="docente-1" obterToken={async () => 'tok'} repositorio={repo} />);

    preencherFormularioBasico();
    fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));

    await waitFor(() => {
      const status = screen.getByText(/Estado da geração:/);
      expect(status.textContent).toMatch(/Validando entrada|Aguardando geração/);
      expect(status.textContent).not.toMatch(/\d+%/);
    });

    await act(async () => {
      resolverGemini(criarRespostaGemini('Sistema Solar Completo'));
    });

    await waitFor(() => {
      expect(screen.getByText(/Estado da geração:/).textContent).toContain('Pronto para revisão');
    });
    expect(screen.getByLabelText('Título da apresentação')).toHaveValue('Sistema Solar Completo');
    expect(geminiFetch).toHaveBeenCalledTimes(1);
  });

  it('bloqueia duplo clique síncrono disparando apenas 1 chamada', async () => {
    let resolverGemini;
    const geminiFetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverGemini = resolve;
        })
    );
    conectarPonteHTTP({ geminiFetch });

    const repo = { listar: async () => [] };
    render(<EstudioApresentacoesConteudo uid="docente-1" obterToken={async () => 'tok'} repositorio={repo} />);

    preencherFormularioBasico();
    const botao = screen.getByRole('button', { name: 'Gerar rascunho com Gemini' });
    fireEvent.click(botao);
    fireEvent.click(botao);

    await waitFor(() => expect(geminiFetch).toHaveBeenCalledTimes(1));

    await act(async () => {
      resolverGemini(criarRespostaGemini('Sistema Solar'));
    });
  });

  it('permite cancelar geração em andamento, preserva rascunho anterior e descarta resposta tardia', async () => {
    let resolverGemini;
    const geminiFetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverGemini = resolve;
        })
    );
    conectarPonteHTTP({ geminiFetch });

    const repo = { listar: async () => [], salvar: vi.fn(async (_uid, p) => ({ projeto: p, revision: 1 })) };
    render(<EstudioApresentacoesConteudo uid="docente-1" obterToken={async () => 'tok'} repositorio={repo} />);

    fireEvent.click(screen.getByRole('button', { name: 'Criar em branco' }));
    fireEvent.change(screen.getByLabelText('Título da apresentação'), {
      target: { value: 'Rascunho Preservado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar neste navegador' }));
    await screen.findByText(/Salvo neste navegador · versão 1/);

    preencherFormularioBasico();
    fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));

    const cancelar = await screen.findByRole('button', { name: /Cancelar geração/i });
    expect(cancelar).toBeEnabled();
    fireEvent.click(cancelar);

    await waitFor(() => {
      expect(screen.getByText(/Estado da geração:/).textContent).toContain('Cancelado');
    });

    await act(async () => {
      resolverGemini(criarRespostaGemini('Resposta Tardia Indesejada'));
    });

    expect(screen.getByLabelText('Título da apresentação')).toHaveValue('Rascunho Preservado');
    expect(screen.queryByDisplayValue('Resposta Tardia Indesejada')).not.toBeInTheDocument();
  });

  it('em falha 429 mostra estado Falha e preserva projeto anterior', async () => {
    const geminiFetch = vi.fn().mockResolvedValue(
      Response.json({ error: { code: 429, message: 'Quota exceeded' } }, { status: 429 })
    );
    conectarPonteHTTP({ geminiFetch });

    const repo = { listar: async () => [], salvar: vi.fn(async (_uid, p) => ({ projeto: p, revision: 1 })) };
    render(<EstudioApresentacoesConteudo uid="docente-1" obterToken={async () => 'tok'} repositorio={repo} />);

    fireEvent.click(screen.getByRole('button', { name: 'Criar em branco' }));
    fireEvent.change(screen.getByLabelText('Título da apresentação'), {
      target: { value: 'Meu Projeto Anterior' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar neste navegador' }));
    await screen.findByText(/Salvo neste navegador · versão 1/);

    preencherFormularioBasico();
    fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));

    await waitFor(() => {
      expect(screen.getByText(/Estado da geração:/).textContent).toContain('Falha');
    });
    expect(screen.getByLabelText('Título da apresentação')).toHaveValue('Meu Projeto Anterior');
    expect(geminiFetch).toHaveBeenCalledTimes(1);
  });

  it('descarta resposta tardia quando o uid do professor muda durante a geração', async () => {
    let resolverGemini;
    const geminiFetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverGemini = resolve;
        })
    );
    let uid = 'docente-1';
    conectarPonteHTTP({ geminiFetch, uidAtual: () => uid });

    const repo = { listar: async () => [] };
    const { rerender } = render(
      <EstudioApresentacoesConteudo uid="docente-1" obterToken={async () => 'tok'} repositorio={repo} />
    );

    preencherFormularioBasico();
    fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));
    await waitFor(() => expect(geminiFetch).toHaveBeenCalledTimes(1));

    uid = 'docente-2';
    rerender(
      <EstudioApresentacoesConteudo uid="docente-2" obterToken={async () => 'tok'} repositorio={repo} />
    );

    await act(async () => {
      resolverGemini(criarRespostaGemini('Vazamento entre contas'));
    });

    expect(screen.queryByDisplayValue('Vazamento entre contas')).not.toBeInTheDocument();
  });
});
