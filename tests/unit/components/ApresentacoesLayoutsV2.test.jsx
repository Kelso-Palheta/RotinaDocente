import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import SlideVisual from '@/components/apresentacoes/SlideVisual';
import PlayerSlides from '@/components/apresentacoes/PlayerSlides';
import EditorSlides from '@/components/apresentacoes/EditorSlides';
import { LAYOUTS, TEMAS } from '@/dominio/apresentacoes/modelo';

const motionState = vi.hoisted(() => ({ reduced: false }));

vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion');
  return {
    ...actual,
    useReducedMotion: () => motionState.reduced,
  };
});

vi.mock('@/components/apresentacoes/Solido3D', () => ({
  default: ({ solido }) => (
    <div data-testid="solido-3d-mock" data-forma={solido?.forma} data-cor={solido?.cor}>
      Sólido {solido?.forma}
    </div>
  ),
}));

const SLIDES_POR_LAYOUT = {
  capa: {
    id: 's_capa',
    layout: 'capa',
    titulo: 'Revolução Industrial',
    subtitulo: 'Transformações do século XVIII',
    pontos: ['Máquina a vapor', 'Urbanização acelerada'],
    notas: 'NOTA_PRIVADA_CAPA',
    narracao: '',
    midia: {},
  },
  conteudo: {
    id: 's_conteudo',
    layout: 'conteudo',
    titulo: 'Fontes de Energia',
    subtitulo: 'Carvão e vapor',
    pontos: ['Uso intensivo de carvão mineral', 'Substituição da força manual'],
    notas: 'NOTA_PRIVADA_CONTEUDO',
    narracao: '',
    midia: {},
  },
  comparacao: {
    id: 's_comparacao',
    layout: 'comparacao',
    titulo: 'Artesanato vs Indústria',
    subtitulo: 'Dois modelos produtivos',
    pontos: ['Produção manual em oficina', 'Produção mecanizada em fábrica', 'Ritmo orgânico', 'Ritmo fabril'],
    notas: 'NOTA_PRIVADA_COMPARACAO',
    narracao: '',
    midia: {},
  },
  sequencia: {
    id: 's_sequencia',
    layout: 'sequencia',
    titulo: 'Etapas da Mecanização',
    subtitulo: 'Linha do tempo',
    pontos: ['Tear mecânico', 'Locomotiva a vapor', 'Linha de montagem'],
    notas: 'NOTA_PRIVADA_SEQUENCIA',
    narracao: '',
    midia: {},
  },
  grafico: {
    id: 's_grafico',
    layout: 'grafico',
    titulo: 'Crescimento Urbano',
    subtitulo: 'População em cidades (%)',
    pontos: ['Aumento contínuo nas metrópoles'],
    grafico: {
      rotulos: ['1750', '1800', '1850'],
      valores: [15, 28, 52],
      unidade: '%',
      fonte: 'Dados ilustrativos de aula.',
    },
    notas: 'NOTA_PRIVADA_GRAFICO',
    narracao: '',
    midia: {},
  },
  quiz: {
    id: 's_quiz',
    layout: 'quiz',
    titulo: 'Verificação Rápida',
    subtitulo: 'Responda com a turma',
    pontos: ['Qual combustível impulsionou a 1ª fase?'],
    quiz: {
      pergunta: 'Qual combustível impulsionou a 1ª fase?',
      alternativas: ['Petróleo', 'Carvão mineral', 'Energia solar', 'Gás natural'],
      correta: 1,
      explicacao: 'O carvão mineral alimentava as máquinas a vapor.',
    },
    notas: 'NOTA_PRIVADA_QUIZ',
    narracao: '',
    midia: {},
  },
  solido: {
    id: 's_solido',
    layout: 'solido',
    titulo: 'Geometria da Caldeira',
    subtitulo: 'Modelo espacial 3D',
    pontos: ['Cilindro pressurizado', 'Base circular'],
    solido: { forma: 'cilindro', cor: '#6315D9' },
    notas: 'NOTA_PRIVADA_SOLIDO',
    narracao: '',
    midia: {},
  },
};

describe('S2 Qualidade visual dos 7 layouts e acessibilidade', () => {
  afterEach(() => {
    cleanup();
    motionState.reduced = false;
    vi.restoreAllMocks();
  });

  it('renderiza estruturas visuais distintas para todos os 7 layouts sem expor notas privadas', () => {
    const estruturas = new Set();

    for (const layout of LAYOUTS) {
      const slide = SLIDES_POR_LAYOUT[layout];
      const { container, unmount } = render(
        <SlideVisual slide={slide} tema="vibrante" etapa={5} revelar={false} numero={1} total={7} />
      );
      const artigo = container.querySelector('article');
      expect(artigo).toHaveAttribute('data-layout', layout);
      expect(artigo).toHaveAttribute('data-tema', 'vibrante');
      expect(container.textContent).toContain(slide.titulo);
      expect(container.textContent).not.toContain(slide.notas);

      const zonaPrincipal = container.querySelector(`[data-layout-zona="${layout}"]`);
      expect(zonaPrincipal).toBeInTheDocument();
      estruturas.add(zonaPrincipal.getAttribute('data-layout-zona'));
      unmount();
    }

    expect(estruturas.size).toBe(7);
  });

  it('aplica os 3 temas visuais (vibrante, documental, minimalista) sem chamadas IA', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    for (const tema of Object.keys(TEMAS)) {
      const { container, unmount } = render(
        <SlideVisual slide={SLIDES_POR_LAYOUT.conteudo} tema={tema} numero={1} total={1} />
      );
      const artigo = container.querySelector('article');
      expect(artigo).toHaveAttribute('data-tema', tema);
      unmount();
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('preserva texto longo sem truncamento silencioso e exibe sugestão editorial para dividir slide denso', () => {
    const pontosLongos = [
      'Primeiro ponto pedagógico extenso com explicação detalhada sobre causas econômicas, sociais e tecnológicas da transição produtiva no século XVIII sem cortar nenhuma palavra.',
      'Segundo ponto pedagógico extenso detalhando condições de trabalho, jornada fabril, organização operária e impactos urbanos nas primeiras cidades industriais europeias.',
      'Terceiro ponto pedagógico extenso abordando expansão ferroviária, integração de mercados regionais e aumento expressivo da capacidade logística entre portos e fábricas.',
      'Quarto ponto pedagógico extenso analisando transformações ambientais decorrentes da queima contínua de carvão mineral e alteração da paisagem urbana e rural.',
    ];
    const slideDenso = {
      ...SLIDES_POR_LAYOUT.conteudo,
      pontos: pontosLongos,
    };

    render(<SlideVisual slide={slideDenso} tema="documental" etapa={5} numero={2} total={5} />);

    for (const p of pontosLongos) {
      expect(screen.getByText(p)).toBeInTheDocument();
    }
    expect(screen.getByText(/Sugestão editorial/i)).toBeInTheDocument();
  });

  it('respeita useReducedMotion() mantendo todo o conteúdo visível', () => {
    motionState.reduced = true;
    render(<SlideVisual slide={SLIDES_POR_LAYOUT.sequencia} tema="minimalista" etapa={5} />);
    expect(screen.getByText('Etapas da Mecanização')).toBeInTheDocument();
    expect(screen.getByText('Linha de montagem')).toBeInTheDocument();
  });

  it('oculta resposta do quiz até revelar=true e nunca expõe notas privadas no PlayerSlides', () => {
    const projeto = {
      format: 'rotina-apresentacao',
      schemaVersion: 1,
      id: 'proj-1',
      titulo: 'Aula Teste',
      temaVisual: 'vibrante',
      slides: [SLIDES_POR_LAYOUT.quiz, SLIDES_POR_LAYOUT.solido],
    };

    const { container } = render(<PlayerSlides projeto={projeto} onFechar={vi.fn()} />);
    expect(container.textContent).not.toContain('NOTA_PRIVADA_QUIZ');
    expect(screen.queryByText(/Resposta: B/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Revelar resposta' }));
    expect(screen.getByText(/Resposta: B/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('Geometria da Caldeira')).toBeInTheDocument();
    expect(container.textContent).not.toContain('NOTA_PRIVADA_SOLIDO');
  });

  it('EditorSlides alterna layouts sem disparar nenhuma chamada fetch', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const onChange = vi.fn();
    const projeto = {
      format: 'rotina-apresentacao',
      schemaVersion: 1,
      id: 'proj-2',
      titulo: 'Aula Editor',
      temaVisual: 'vibrante',
      slides: [SLIDES_POR_LAYOUT.conteudo],
    };

    render(
      <EditorSlides
        projeto={projeto}
        indice={0}
        onChange={onChange}
        onIndice={vi.fn()}
        ocupado={false}
        onMidia={vi.fn()}
        onNarrar={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Composição'), { target: { value: 'comparacao' } });
    expect(onChange).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
