'use client';
import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { TEMAS } from '@/dominio/apresentacoes/modelo';
import {
  SELOS_LAYOUT,
  AvisoDensidade,
  CompoCapa,
  CompoConteudo,
  CompoComparacao,
  CompoSequencia,
  CompoGrafico,
  CompoQuiz,
  CompoSolido,
} from './layouts/Composicoes';

const Solido3D = dynamic(() => import('./Solido3D'), {
  ssr: false,
  loading: () => <p>Preparando sólido...</p>,
});

export default function SlideVisual({
  slide,
  tema = 'vibrante',
  etapa = 5,
  revelar = false,
  numero = 1,
  total = 1,
}) {
  const video = useRef(null);
  useEffect(() => {
    const elemento = video.current;
    return () => elemento?.pause();
  }, [slide.id, slide.midia?.video]);

  const temaValido = Object.hasOwn(TEMAS, tema) ? tema : 'vibrante';
  const t = TEMAS[temaValido];
  const reduzido = useReducedMotion();
  const pontos = (slide.pontos || []).slice(0, etapa);
  const layout = Object.hasOwn(SELOS_LAYOUT, slide.layout) ? slide.layout : 'conteudo';
  const capa = layout === 'capa';

  const renderizarComposicao = () => {
    if (layout === 'capa') return <CompoCapa slide={slide} pontos={pontos} t={t} reduzido={reduzido} />;
    if (layout === 'comparacao') return <CompoComparacao slide={slide} pontos={pontos} t={t} reduzido={reduzido} />;
    if (layout === 'sequencia') return <CompoSequencia slide={slide} pontos={pontos} t={t} reduzido={reduzido} />;
    if (layout === 'grafico') return <CompoGrafico slide={slide} pontos={pontos} t={t} reduzido={reduzido} />;
    if (layout === 'quiz') return <CompoQuiz slide={slide} pontos={pontos} revelar={revelar} t={t} reduzido={reduzido} />;
    if (layout === 'solido') {
      return (
        <CompoSolido slide={slide} pontos={pontos} t={t} reduzido={reduzido}>
          {slide.solido && <Solido3D solido={slide.solido} />}
        </CompoSolido>
      );
    }
    return <CompoConteudo slide={slide} pontos={pontos} t={t} reduzido={reduzido} />;
  };

  return (
    <div className="@container w-full min-w-0">
    <article
      data-layout={layout}
      data-tema={temaValido}
      className="relative isolate flex min-h-[430px] w-full flex-col overflow-x-hidden rounded-3xl p-6 shadow-sm sm:min-h-[540px] sm:p-10 md:min-h-[56.25cqw]"
      style={{ background: capa ? t.acento : t.fundo, color: capa ? '#fff' : t.texto }}
      aria-label={`Slide ${numero}: ${slide.titulo}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full opacity-30"
        style={{ background: t.destaque }}
      />
      <header className="flex items-center justify-between gap-4 text-xs font-black uppercase tracking-[.18em]">
        <span className="rounded-full px-3 py-2" style={{ background: t.destaque, color: t.texto }}>
          {SELOS_LAYOUT[layout]}
        </span>
        <span>
          {numero} / {total}
        </span>
      </header>

      {renderizarComposicao()}

      <AvisoDensidade slide={slide} capa={capa} t={t} />

      {slide.midia?.video && (
        <video
          ref={video}
          key={slide.midia.video.slice(-60)}
          controls
          preload="none"
          className="mt-4 max-h-72 w-full rounded-2xl"
          src={slide.midia.video}
          aria-label="Vídeo anexado pelo professor"
        />
      )}

      <footer aria-hidden="true" className="mt-6 flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className="h-1 flex-1 rounded-full"
            style={{ background: i + 1 === numero ? t.destaque : capa ? '#ffffff40' : `${t.acento}20` }}
          />
        ))}
      </footer>
    </article>
    </div>
  );
}
