'use client';
import React from 'react';
import { motion } from 'framer-motion';

export const SELOS_LAYOUT = {
  capa: 'Abertura',
  conteudo: 'Conecte as ideias',
  comparacao: 'Compare os lados',
  sequencia: 'Passo a passo',
  grafico: 'Leitura de dados',
  quiz: 'Pense e responda',
  solido: 'Explore em 3D',
};

export function slideEhDenso(slide) {
  const pontos = Array.isArray(slide?.pontos) ? slide.pontos : [];
  const totalChars = pontos.reduce((acc, p) => acc + String(p || '').length, 0);
  return (pontos.length >= 4 && totalChars > 340) || pontos.some((p) => String(p || '').length > 150);
}

export function AvisoDensidade({ slide, capa, t }) {
  if (!slideEhDenso(slide)) return null;
  return (
    <aside
      aria-label="Sugestão editorial"
      className="mt-4 rounded-2xl border px-4 py-2.5 text-xs font-semibold"
      style={{
        borderColor: capa ? '#ffffff45' : `${t.acento}35`,
        background: capa ? '#ffffff14' : `${t.destaque}22`,
        color: capa ? '#fff' : t.texto,
      }}
    >
      Sugestão editorial: este slide reúne bastante conteúdo; considere dividir em dois slides para facilitar a leitura em sala.
    </aside>
  );
}

function QuadroImagem({ slide }) {
  if (!slide.midia?.imagem) return null;
  return (
    <figure className="flex items-center justify-center rounded-2xl bg-black/5 p-3">
      <img
        src={slide.midia.imagem}
        alt={slide.midia.alt || 'Imagem da aula'}
        className="max-h-[360px] w-full rounded-2xl object-contain"
      />
    </figure>
  );
}

function PontoCartao({ texto, indice, slideId, t, capa, reduzido }) {
  return (
    <motion.div
      key={`${slideId}_${indice}`}
      initial={reduzido ? false : { opacity: 0.9, x: -10, scale: 0.99 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.28, delay: reduzido ? 0 : indice * 0.05 }}
      className="flex min-w-0 items-start gap-3 rounded-2xl border p-4 sm:p-5"
      style={{
        borderColor: capa ? '#ffffff40' : `${t.acento}30`,
        background: capa ? '#ffffff15' : `${t.acento}08`,
      }}
    >
      <span
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black"
        style={{ background: t.destaque, color: t.texto }}
      >
        {indice + 1}
      </span>
      <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-base font-semibold leading-relaxed sm:text-lg">
        {texto}
      </p>
    </motion.div>
  );
}

export function CompoCapa({ slide, pontos, t, reduzido }) {
  return (
    <div
      data-layout-zona="capa"
      className="flex flex-1 flex-col items-center justify-center text-center"
    >
      <motion.h2
        key={`${slide.id}titulo`}
        initial={reduzido ? false : { opacity: 0.9, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-4xl text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl"
      >
        {slide.titulo}
      </motion.h2>
      {slide.subtitulo && (
        <p className="mt-4 max-w-3xl text-lg font-medium opacity-90 sm:text-2xl">
          {slide.subtitulo}
        </p>
      )}
      {pontos.length > 0 && (
        <div className="mt-8 flex max-w-4xl flex-wrap justify-center gap-3">
          {pontos.map((p, i) => (
            <span
              key={`${slide.id}_${i}`}
              className="rounded-full border border-white/35 bg-white/15 px-4 py-2 text-sm font-bold sm:text-base"
            >
              {p}
            </span>
          ))}
        </div>
      )}
      <QuadroImagem slide={slide} />
    </div>
  );
}

export function CompoConteudo({ slide, pontos, t, reduzido }) {
  return (
    <div data-layout-zona="conteudo" className="mt-5 flex flex-1 flex-col justify-between">
      <div>
        <motion.h2
          key={`${slide.id}titulo`}
          initial={reduzido ? false : { opacity: 0.9, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
          className="max-w-5xl text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl"
        >
          {slide.titulo}
        </motion.h2>
        {slide.subtitulo && (
          <p className="mt-3 max-w-4xl text-lg opacity-85 sm:text-xl">{slide.subtitulo}</p>
        )}
      </div>
      <div className={`mt-6 grid flex-1 items-start gap-6 ${slide.midia?.imagem ? 'md:grid-cols-[1.25fr_1fr]' : ''}`}>
        <div className="grid gap-3">
          {pontos.map((p, i) => (
            <PontoCartao key={`${slide.id}_${i}`} texto={p} indice={i} slideId={slide.id} t={t} capa={false} reduzido={reduzido} />
          ))}
        </div>
        <QuadroImagem slide={slide} />
      </div>
    </div>
  );
}

export function CompoComparacao({ slide, pontos, t, reduzido }) {
  const todosPontos = Array.isArray(slide?.pontos) ? slide.pontos : pontos;
  const metade = Math.ceil(todosPontos.length / 2);
  const ladoA = pontos.slice(0, Math.min(pontos.length, metade));
  const ladoB = pontos.length > metade ? pontos.slice(metade) : [];
  const colunas = [
    { titulo: 'Frente A', itens: ladoA, cor: t.acento },
    { titulo: 'Frente B', itens: ladoB, cor: t.destaque },
  ];

  return (
    <div data-layout-zona="comparacao" className="mt-5 flex min-w-0 flex-1 flex-col">
      <motion.h2
        key={`${slide.id}titulo`}
        initial={reduzido ? false : { opacity: 0.9, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="max-w-5xl break-words text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl"
      >
        {slide.titulo}
      </motion.h2>
      {slide.subtitulo && <p className="mt-2 max-w-4xl break-words text-lg opacity-85">{slide.subtitulo}</p>}
      <div className="mt-6 grid min-w-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        {colunas.map((col, ci) => (
          <section
            key={col.titulo}
            aria-label={col.titulo}
            className="flex min-w-0 flex-col gap-3 rounded-2xl border p-4 sm:p-5"
            style={{ borderColor: `${t.acento}35`, background: `${t.acento}08` }}
          >
            <div className="flex items-center gap-2 border-b pb-2" style={{ borderColor: `${t.acento}25` }}>
              <span className="h-3 w-3 rounded-full" style={{ background: col.cor }} aria-hidden="true" />
              <h3 className="text-sm font-black uppercase tracking-wider">{col.titulo}</h3>
            </div>
            {col.itens.length > 0 ? (
              col.itens.map((item, idx) => (
                <p key={`${ci}_${idx}`} className="min-w-0 whitespace-pre-wrap break-words text-base font-semibold sm:text-lg">
                  {item}
                </p>
              ))
            ) : (
              <p className="text-sm opacity-70">Adicione mais pontos para preencher esta coluna.</p>
            )}
          </section>
        ))}
      </div>
      <QuadroImagem slide={slide} />
    </div>
  );
}

export function CompoSequencia({ slide, pontos, t, reduzido }) {
  return (
    <div data-layout-zona="sequencia" className="mt-5 flex flex-1 flex-col">
      <motion.h2
        key={`${slide.id}titulo`}
        initial={reduzido ? false : { opacity: 0.9, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="max-w-5xl text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl"
      >
        {slide.titulo}
      </motion.h2>
      {slide.subtitulo && <p className="mt-2 max-w-4xl text-lg opacity-85">{slide.subtitulo}</p>}
      <ol className="mt-6 grid flex-1 gap-3 md:grid-cols-3">
        {pontos.map((p, i) => (
          <motion.li
            key={`${slide.id}_${i}`}
            initial={reduzido ? false : { opacity: 0.15, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: reduzido ? 0 : i * 0.05 }}
            className="flex flex-col justify-between rounded-2xl border p-4 sm:p-5"
            style={{ borderColor: `${t.acento}30`, background: `${t.acento}08` }}
          >
            <span
              className="inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider"
              style={{ background: t.destaque, color: t.texto }}
            >
              Etapa {i + 1}
            </span>
            <p className="mt-3 min-w-0 whitespace-pre-wrap break-words text-base font-semibold sm:text-lg">
              {p}
            </p>
          </motion.li>
        ))}
      </ol>
      <QuadroImagem slide={slide} />
    </div>
  );
}

export function CompoGrafico({ slide, pontos, t, reduzido }) {
  const g = slide.grafico;
  const maxValor = g ? Math.max(1, ...g.valores) : 1;

  return (
    <div data-layout-zona="grafico" className="mt-5 flex flex-1 flex-col">
      <motion.h2
        key={`${slide.id}titulo`}
        initial={reduzido ? false : { opacity: 0.9, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="max-w-5xl text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl"
      >
        {slide.titulo}
      </motion.h2>
      {slide.subtitulo && <p className="mt-2 max-w-4xl text-lg opacity-85">{slide.subtitulo}</p>}
      <div className="mt-6 grid flex-1 items-start gap-6 md:grid-cols-[1.3fr_1fr]">
        {g && (
          <div
            className="space-y-3 rounded-2xl border p-5"
            style={{ borderColor: `${t.acento}30`, background: `${t.acento}06` }}
            role="img"
            aria-label={`Gráfico: ${g.rotulos.map((r, i) => `${r}: ${g.valores[i]} ${g.unidade}`).join('; ')}`}
          >
            {g.rotulos.map((r, i) => (
              <div key={i}>
                <div className="mb-1 flex items-center justify-between text-sm font-bold">
                  <span>{r}</span>
                  <span>
                    {g.valores[i]} {g.unidade}
                  </span>
                </div>
                <div className="h-5 overflow-hidden rounded-full bg-[#F3EDFF]">
                  <motion.div
                    initial={reduzido ? false : { width: 0 }}
                    animate={{ width: `${Math.max(0, (g.valores[i] / maxValor) * 100)}%` }}
                    className="h-full rounded-full"
                    style={{ background: t.acento }}
                  />
                </div>
              </div>
            ))}
            <p className="pt-1 text-xs font-medium opacity-80">Fonte: {g.fonte}</p>
          </div>
        )}
        <div className="grid gap-3">
          {pontos.map((p, i) => (
            <PontoCartao key={`${slide.id}_${i}`} texto={p} indice={i} slideId={slide.id} t={t} capa={false} reduzido={reduzido} />
          ))}
          <QuadroImagem slide={slide} />
        </div>
      </div>
    </div>
  );
}

export function CompoQuiz({ slide, pontos = [], revelar, t, reduzido }) {
  const q = slide.quiz;
  return (
    <div data-layout-zona="quiz" className="mt-5 flex min-w-0 flex-1 flex-col">
      <motion.h2
        key={`${slide.id}titulo`}
        initial={reduzido ? false : { opacity: 0.9, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="max-w-5xl break-words text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl"
      >
        {slide.titulo}
      </motion.h2>
      {slide.subtitulo && <p className="mt-2 max-w-4xl break-words text-lg opacity-85">{slide.subtitulo}</p>}
      {pontos.length > 0 && (
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-2">
          {pontos.map((p, i) => (
            <PontoCartao key={`${slide.id}_q_${i}`} texto={p} indice={i} slideId={slide.id} t={t} capa={false} reduzido={reduzido} />
          ))}
        </div>
      )}
      <div className={`mt-5 grid min-w-0 flex-1 grid-cols-1 items-start gap-5 ${slide.midia?.imagem ? 'md:grid-cols-[1.35fr_1fr]' : ''}`}>
        {q && (
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
            <p
              className="rounded-2xl border p-4 text-xl font-bold sm:text-2xl"
              style={{ borderColor: `${t.acento}35`, background: `${t.acento}0A` }}
            >
              {q.pergunta}
            </p>
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
              {q.alternativas.map((a, i) => {
                const certa = revelar && q.correta === i;
                return (
                  <div
                    key={i}
                    className="rounded-xl border-2 p-4 font-semibold"
                    style={{
                      borderColor: certa ? '#16a34a' : `${t.acento}30`,
                      background: certa ? '#dcfce7' : '#ffffff',
                      color: '#1f2937',
                    }}
                  >
                    <strong className="mr-3">{'ABCD'[i]}</strong>
                    {a}
                    {certa && ' ✓'}
                  </div>
                );
              })}
            </div>
            {revelar && (
              <p role="status" className="rounded-xl bg-green-50 p-3 font-bold text-green-900">
                Resposta: {'ABCD'[q.correta]} · {q.explicacao}
              </p>
            )}
          </div>
        )}
        <QuadroImagem slide={slide} />
      </div>
    </div>
  );
}

export function CompoSolido({ slide, pontos, t, reduzido, children }) {
  return (
    <div data-layout-zona="solido" className="mt-5 flex min-w-0 flex-1 flex-col">
      <motion.h2
        key={`${slide.id}titulo`}
        initial={reduzido ? false : { opacity: 0.9, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="max-w-5xl break-words text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl"
      >
        {slide.titulo}
      </motion.h2>
      {slide.subtitulo && <p className="mt-2 max-w-4xl break-words text-lg opacity-85">{slide.subtitulo}</p>}
      <div className="mt-6 grid min-w-0 flex-1 grid-cols-1 items-center gap-6 md:grid-cols-2">
        <div className="grid min-w-0 gap-3">
          {pontos.map((p, i) => (
            <PontoCartao key={`${slide.id}_${i}`} texto={p} indice={i} slideId={slide.id} t={t} capa={false} reduzido={reduzido} />
          ))}
          <QuadroImagem slide={slide} />
        </div>
        <div className="min-w-0 rounded-2xl border p-3" style={{ borderColor: `${t.acento}30`, background: `${t.acento}06` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
