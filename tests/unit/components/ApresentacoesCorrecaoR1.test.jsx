import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { EstudioApresentacoesConteudo } from '@/components/apresentacoes/EstudioApresentacoesConteudo';
import SlideVisual from '@/components/apresentacoes/SlideVisual';
import PlayerSlides from '@/components/apresentacoes/PlayerSlides';
import { normalizarApresentacao } from '@/dominio/apresentacoes/modelo';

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
vi.mock('@/components/apresentacoes/Solido3D', () => ({
  default: ({ solido }) => <div data-testid="solido-3d-mock">{solido?.forma}</div>,
}));

function criarProjetoSalvo(titulo = 'Título anterior') {
  return normalizarApresentacao({
    id: 'proj-r1',
    titulo,
    temaVisual: 'vibrante',
    slides: [
      { id: 's1', layout: 'capa', titulo, subtitulo: 'Sub', pontos: ['P1'], notas: 'NOTA_1', narracao: '' },
      { id: 's2', layout: 'conteudo', titulo: 'Slide 2', subtitulo: '', pontos: ['P2'], notas: 'NOTA_2', narracao: '' },
    ],
  });
}

function criarRespostaGeminiValida(titulo = 'Gerado') {
  return Response.json({
    apresentacao: normalizarApresentacao({
      id: 'proj-gerado',
      titulo,
      temaVisual: 'vibrante',
      slides: [
        { id: 's1', layout: 'capa', titulo, subtitulo: '', pontos: ['A'], notas: '', narracao: '' },
        { id: 's2', layout: 'conteudo', titulo: 'B', subtitulo: '', pontos: ['B'], notas: '', narracao: '' },
        { id: 's3', layout: 'conteudo', titulo: 'C', subtitulo: '', pontos: ['C'], notas: '', narracao: '' },
      ],
    }),
  });
}

describe('Correcao R1 — S-R1..S-R5', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('S-R1: durante salvamento nao exibe Cancelar geracao, mantem edicao bloqueada e nao perde rascunho', async () => {
    let resolverSalvar;
    const projetoInicial = criarProjetoSalvo('Título anterior');
    const repo = {
      listar: async () => [{ id: projetoInicial.id, titulo: projetoInicial.titulo, revision: 1 }],
      obter: async () => ({ projeto: projetoInicial, revision: 1 }),
      salvar: vi.fn(
        () =>
          new Promise((resolve) => {
            resolverSalvar = resolve;
          })
      ),
    };

    render(<EstudioApresentacoesConteudo uid="doc-1" obterToken={async () => 'tok'} repositorio={repo} />);
    const abrirBtn = await screen.findByRole('button', { name: 'Abrir' });
    fireEvent.click(abrirBtn);
    await screen.findByLabelText('Título da apresentação');

    fireEvent.click(screen.getByRole('button', { name: 'Salvar neste navegador' }));
    expect(repo.salvar).toHaveBeenCalledTimes(1);

    // Cancelar geração NÃO deve aparecer durante salvamento e inputs devem permanecer bloqueados
    expect(screen.queryByRole('button', { name: /Cancelar geração/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Título da apresentação')).toBeDisabled();

    await act(async () => {
      resolverSalvar({ projeto: projetoInicial, revision: 2 });
    });

    await waitFor(() => {
      expect(screen.getByLabelText('Título da apresentação')).toBeEnabled();
    });
    expect(screen.getByLabelText('Título da apresentação')).toHaveValue('Título anterior');
  });

  it('S-R2: cancelar durante obterToken pendente impede chamada fetch posterior', async () => {
    let resolverToken;
    const obterToken = vi.fn(
      () =>
        new Promise((resolve) => {
          resolverToken = resolve;
        })
    );
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const repo = { listar: async () => [] };

    render(<EstudioApresentacoesConteudo uid="doc-1" obterToken={obterToken} repositorio={repo} />);
    fireEvent.change(screen.getByLabelText('Tema da apresentação'), { target: { value: 'Energia' } });
    fireEvent.click(
      screen.getByLabelText('Minha chave pertence a projeto Free do Gemini, sem faturamento habilitado.')
    );
    fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));

    const cancelar = await screen.findByRole('button', { name: /Cancelar geração/i });
    fireEvent.click(cancelar);

    await act(async () => {
      resolverToken('token-tardio');
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/Estado da geração:/).textContent).toContain('Cancelado');
  });

  it('S-R3: Cancelar A -> iniciar B -> resolver/rejeitar A mantem B bloqueada e impede terceiro clique C', async () => {
    let resolverA;
    let resolverB;
    let chamada = 0;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      chamada += 1;
      if (chamada === 1) {
        return new Promise((resolve) => {
          resolverA = resolve;
        });
      }
      return new Promise((resolve) => {
        resolverB = resolve;
      });
    });

    const repo = { listar: async () => [] };
    render(<EstudioApresentacoesConteudo uid="doc-1" obterToken={async () => 'tok'} repositorio={repo} />);

    fireEvent.change(screen.getByLabelText('Tema da apresentação'), { target: { value: 'Água' } });
    fireEvent.click(
      screen.getByLabelText('Minha chave pertence a projeto Free do Gemini, sem faturamento habilitado.')
    );

    // Inicia A
    fireEvent.click(screen.getByRole('button', { name: 'Gerar rascunho com Gemini' }));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));

    // Cancela A e inicia B
    fireEvent.click(screen.getByRole('button', { name: /Cancelar geração/i }));
    const gerarBtn = screen.getByRole('button', { name: 'Gerar rascunho com Gemini' });
    fireEvent.click(gerarBtn);
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));

    // A termina tardiamente: B deve continuar bloqueada!
    await act(async () => {
      resolverA(criarRespostaGeminiValida('Resposta A'));
    });

    const btnDuranteB = screen.getByRole('button', { name: /Preparando/i });
    expect(btnDuranteB).toBeDisabled();
    fireEvent.click(btnDuranteB);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Agora resolve B
    await act(async () => {
      resolverB(criarRespostaGeminiValida('Resposta B'));
    });

    await waitFor(() => {
      expect(screen.getByLabelText('Título da apresentação')).toHaveValue('Resposta B');
    });
  });

  it('S-R4: comparacao mantem grupos estaveis entre Frente A e Frente B nas etapas 1..4', () => {
    const slideComparacao = {
      id: 'comp-1',
      layout: 'comparacao',
      titulo: 'Campo vs Cidade',
      subtitulo: 'Comparativo',
      pontos: ['A1', 'A2', 'B1', 'B2'],
      notas: 'NOTA_PRIVADA',
      midia: {},
    };

    const verificarEtapa = (etapa, esperadosA, esperadosB, ocultos) => {
      const { unmount } = render(<SlideVisual slide={slideComparacao} etapa={etapa} />);
      const frenteA = screen.getByRole('region', { name: 'Frente A' });
      const frenteB = screen.getByRole('region', { name: 'Frente B' });

      for (const item of esperadosA) expect(frenteA.textContent).toContain(item);
      for (const item of esperadosB) expect(frenteB.textContent).toContain(item);
      for (const item of ocultos) {
        expect(frenteA.textContent).not.toContain(item);
        expect(frenteB.textContent).not.toContain(item);
      }
      unmount();
    };

    verificarEtapa(1, ['A1'], [], ['A2', 'B1', 'B2']);
    verificarEtapa(2, ['A1', 'A2'], [], ['B1', 'B2']);
    verificarEtapa(3, ['A1', 'A2'], ['B1'], ['B2']);
    verificarEtapa(4, ['A1', 'A2'], ['B1', 'B2'], []);
  });

  it('S-R5: quiz e solido preservam imagem/alt, subtitulo e pontos sem expor notas ou gabarito oculto', async () => {
    const imgData = 'data:image/png;base64,AAAA';
    const slideQuiz = {
      id: 'q1',
      layout: 'quiz',
      titulo: 'Quiz Visual',
      subtitulo: 'Subtítulo do Quiz',
      pontos: ['Dica contextual do quiz'],
      quiz: {
        pergunta: 'Qual é a resposta?',
        alternativas: ['Op 1', 'Op 2', 'Op 3', 'Op 4'],
        correta: 1,
        explicacao: 'Explicação privada até revelar',
      },
      midia: { imagem: imgData, alt: 'Mapa ilustrativo do quiz' },
      notas: 'NOTA_QUIZ_SECRETA',
    };

    const slideSolido = {
      id: 'sol1',
      layout: 'solido',
      titulo: 'Cubo',
      subtitulo: 'Sólido com imagem',
      pontos: ['Seis faces quadradas'],
      solido: { forma: 'cubo', cor: '#6315D9' },
      midia: { imagem: imgData, alt: 'Planificação do cubo' },
      notas: 'NOTA_SOLIDO_SECRETA',
    };

    const { container, unmount } = render(
      <PlayerSlides
        projeto={{
          format: 'rotina-apresentacao',
          schemaVersion: 1,
          id: 'p-sr5',
          titulo: 'Teste SR5',
          temaVisual: 'vibrante',
          slides: [slideQuiz, slideSolido],
        }}
        onFechar={vi.fn()}
      />
    );

    expect(screen.getByText('Subtítulo do Quiz')).toBeInTheDocument();
    expect(screen.getByText('Dica contextual do quiz')).toBeInTheDocument();
    expect(screen.getByAltText('Mapa ilustrativo do quiz')).toHaveAttribute('src', imgData);
    expect(container.textContent).not.toContain('NOTA_QUIZ_SECRETA');
    expect(container.textContent).not.toContain('Resposta:');

    fireEvent.click(screen.getByRole('button', { name: 'Slide →' }));
    expect(screen.getByAltText('Planificação do cubo')).toHaveAttribute('src', imgData);
    expect(await screen.findByTestId('solido-3d-mock')).toBeInTheDocument();
    expect(container.textContent).not.toContain('NOTA_SOLIDO_SECRETA');
    unmount();
  });
});
