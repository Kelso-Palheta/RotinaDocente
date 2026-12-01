// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Plataforma2D } from '@/components/revisao-autonoma/Plataforma2D';
import { PrepararSala } from '@/components/aula-gamificada/PrepararSala';
import { SalaAlunoView } from '@/components/aula-gamificada/SalaAlunoView';

function mockCanvasContext() {
  const fillTextCalls = [];
  const fillRectCalls = [];
  const arcCalls = [];
  const ctx = {
    createLinearGradient: () => ({ addColorStop: () => {} }),
    fillRect: (...args) => fillRectCalls.push(args),
    fillText: (...args) => fillTextCalls.push(args),
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: (...args) => arcCalls.push(args),
    fill: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    fillStyle: '',
    font: '',
  };
  return { ctx, fillTextCalls, fillRectCalls, arcCalls };
}

describe('P0-A: Quiz padrão vs Plataforma2D e estabilidade do jogador', () => {
  let rafQueue = [];
  let nextId = 1;

  beforeEach(() => {
    rafQueue = [];
    nextId = 1;
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.stubGlobal('requestAnimationFrame', (cb) => {
      const id = nextId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const rodarFrames = (tempos) => {
    for (const t of tempos) {
      const atuais = [...rafQueue];
      rafQueue = [];
      for (const item of atuais) item.cb(t);
    }
  };

  it('Plataforma2D mantém posição do jogador ao trocar identidade de onDesafio em rerender (polling/relógio)', () => {
    const { ctx, arcCalls } = mockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);

    const onDesafio1 = vi.fn();
    const { rerender } = render(<Plataforma2D fase={1} onDesafio={onDesafio1} />);
    const canvas = screen.getByLabelText(/Mova com as setas/i);

    // Move jogador para a direita por vários frames (~100ms)
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    rodarFrames([16, 48, 80, 112, 144]);
    const xAntesRerender = arcCalls[arcCalls.length - 1][0];
    expect(xAntesRerender).toBeGreaterThan(80); // partiu de 60 + 14 = 74

    // Pai re-renderiza passando nova referência inline de onDesafio (ex.: tick do relógio/polling)
    const onDesafio2 = vi.fn();
    rerender(<Plataforma2D fase={1} onDesafio={onDesafio2} />);
    rodarFrames([176]);
    const xDepoisRerender = arcCalls[arcCalls.length - 1][0];

    // Não pode ter voltado para a posição inicial (74)
    expect(xDepoisRerender).toBeGreaterThanOrEqual(xAntesRerender);

    // Mudança real de fase deve reiniciar para a nova fase
    rerender(<Plataforma2D fase={2} onDesafio={onDesafio2} />);
    rodarFrames([208]);
    expect(screen.getByText(/Fase 2/i)).toBeInTheDocument();
  });

  it('PrepararSala não herda plataforma silenciosamente ao trocar modalidade e Quiz avaliativo padrão abre perguntas diretas', () => {
    const turmas = [{ id: 't1', nome: '1ºA', alunos: [{ id: 'a1', nome: 'Ana' }] }];
    const questoes = [{ id: 'q1', enunciado: 'Quanto é 2+2?', tipo: 'multipla_escolha', status: 'revisada', alternativas: [{ id: 'A', texto: '4' }, { id: 'B', texto: '5' }] }];

    render(
      <PrepararSala
        turmas={turmas}
        questoes={questoes}
        modalidadeInicial="quiz"
        questaoIdsIniciais={['q1']}
        obterToken={async () => 'tok'}
      />,
    );

    const checkboxPlataforma = screen.getByLabelText(/Jogar em plataforma \(Quiz\)/i);
    expect(checkboxPlataforma.checked).toBe(false);

    // Marca plataforma, troca para Heróis e volta para Quiz -> deve resetar plataforma
    fireEvent.click(checkboxPlataforma);
    expect(checkboxPlataforma.checked).toBe(true);

    const radioHerois = screen.getByDisplayValue('herois');
    fireEvent.click(radioHerois);
    const radioQuiz = screen.getByDisplayValue('quiz');
    fireEvent.click(radioQuiz);

    expect(screen.getByLabelText(/Jogar em plataforma \(Quiz\)/i).checked).toBe(false);
  });

  it('SalaAlunoView abre Quiz padrão diretamente e só abre Plataforma2D quando experiencia === "plataforma"', () => {
    const baseEstado = {
      codigo: 'QUIZ01',
      titulo: 'Prova Quiz',
      modalidade: 'quiz',
      finalidade: 'avaliativa',
      fase: 'pergunta',
      rodada: 1,
      totalRodadas: 2,
      revision: 1,
      questao: {
        id: 'q1',
        enunciado: 'Capital do Brasil?',
        tipo: 'multipla_escolha',
        alternativas: [{ id: 'A', texto: 'Brasília' }, { id: 'B', texto: 'Rio' }],
      },
    };

    const { rerender } = render(
      <SalaAlunoView estado={{ ...baseEstado, experiencia: 'padrao' }} onResponder={vi.fn()} />,
    );
    expect(screen.queryByLabelText(/Aventura de plataforma 2D/i)).toBeNull();
    expect(screen.getByText('Brasília')).toBeInTheDocument();

    rerender(
      <SalaAlunoView estado={{ ...baseEstado, experiencia: 'plataforma' }} onResponder={vi.fn()} />,
    );
    expect(screen.getByLabelText(/Aventura de plataforma 2D/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ir direto ao desafio/i }));
    expect(screen.getByText('Brasília')).toBeInTheDocument();
  });
});
