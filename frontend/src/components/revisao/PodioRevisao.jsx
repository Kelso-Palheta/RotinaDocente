"use client";
import React from "react";

function formatarPontos(pontos) {
  return new Intl.NumberFormat("pt-BR").format(pontos);
}

/** Agrupa as três melhores pontuações distintas, sem alterar posições oficiais. */
export function agruparFaixasDePontuacao(ranking = []) {
  const faixas = [];
  for (const aluno of ranking) {
    const pontos = Number.isFinite(aluno.pontos) ? aluno.pontos : 0;
    let faixa = faixas.find((item) => item.pontos === pontos);
    if (!faixa) {
      faixa = { pontos, alunos: [], posicoes: [] };
      faixas.push(faixa);
    }
    faixa.alunos.push({ ...aluno, pontos });
    if (Number.isFinite(aluno.posicao)) faixa.posicoes.push(aluno.posicao);
  }
  return faixas
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 3)
    .map((faixa, indice) => ({
      indice: indice + 1,
      pontos: faixa.pontos,
      alunos: faixa.alunos,
      posicaoOficial: faixa.posicoes.length ? Math.min(...faixa.posicoes) : null,
      posicaoOficialFinal: faixa.posicoes.length ? Math.max(...faixa.posicoes) : null,
    }));
}

function rotuloPosicaoOficial(faixa) {
  if (faixa.posicaoOficial == null) return "Posição oficial não informada";
  if (faixa.posicaoOficial === faixa.posicaoOficialFinal) {
    return `${faixa.posicaoOficial}º na classificação`;
  }
  return `${faixa.posicaoOficial}º a ${faixa.posicaoOficialFinal}º na classificação`;
}

function PodioPorFaixas({ ranking }) {
  const faixas = agruparFaixasDePontuacao(ranking);
  const total = faixas.length;
  const grade =
    total === 1
      ? "grid-cols-1 max-w-md mx-auto"
      : total === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 md:grid-cols-3";
  const ordem = total === 3 ? ["md:order-2", "md:order-1", "md:order-3"] : ["", "", ""];

  return (
    <section
      aria-label="Pódio acumulado por faixas de acertos"
      className="my-6 space-y-3"
    >
      <div className="text-center">
        <h2 className="text-2xl font-black text-[#FFE14D]">Pódio de acertos</h2>
        <p className="text-xs md:text-sm text-[#FFFDF7]/80">
          {total === 1
            ? "Faixa única de pontuação"
            : `${total} melhores faixas de pontuação`}
        </p>
      </div>
      {total === 0 ? (
        <p className="text-center text-sm text-[#FFFDF7]/70 italic">
          Sem pontuação registrada até o momento.
        </p>
      ) : (
        <div className={`grid gap-3 items-end ${grade}`}>
          {faixas.map((faixa, posicaoVisual) => (
            <article
              key={faixa.indice}
              data-testid="faixa-podio"
              data-faixa={faixa.indice}
              data-posicao-oficial={faixa.posicaoOficial ?? ""}
              className={`min-w-0 rounded-2xl border-2 p-3 text-center ${ordem[posicaoVisual]} ${
                faixa.indice === 1
                  ? "border-[#FFE14D] bg-[#6334E3]/70 md:pb-10"
                  : faixa.indice === 2
                    ? "border-[#00DDEB] bg-[#25104A]/80 md:pb-5"
                    : "border-[#FF4F9B] bg-[#25104A]/80 md:pb-5"
              }`}
            >
              <h3 className="text-2xl md:text-3xl font-black text-[#FFE14D]">
                <span aria-hidden="true">
                  {faixa.indice === 1 ? "🥇" : faixa.indice === 2 ? "🥈" : "🥉"}
                </span>{" "}
                <span>Faixa {faixa.indice}</span>
              </h3>
              <p className="mt-1 text-[11px] md:text-xs font-bold text-[#00DDEB]">
                {rotuloPosicaoOficial(faixa)}
              </p>
              <p className="mt-1 font-mono text-sm md:text-base font-black text-[#FFE14D]">
                {formatarPontos(faixa.pontos)} pts
              </p>
              <ul className="mt-3 max-h-48 md:max-h-64 overflow-y-auto space-y-2 px-1 text-left">
                {faixa.alunos.map((aluno) => (
                  <li key={aluno.participanteId} className="min-w-0">
                    <strong className="block break-words [overflow-wrap:anywhere] text-sm md:text-base leading-snug">
                      {aluno.nomeExibicao}
                    </strong>
                    <span className="text-xs md:text-sm text-[#00DDEB]">
                      {Math.floor(aluno.pontos / 1000)} acertos
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
      <p className="text-center text-xs md:text-sm text-[#FFFDF7]/80">
        As faixas agrupam as três melhores pontuações distintas; empates dividem a
        mesma faixa. A posição oficial segue a classificação geral (ex.: 1º, 1º, 1º,
        4º).
      </p>
    </section>
  );
}

/** Posições compartilhadas preservam empates; acerto continua valendo mil pontos. */
export function PodioRevisao({ ranking = [], modo = "posicoes" }) {
  if (modo === "faixas") return <PodioPorFaixas ranking={ranking} />;
  return (
    <section
      aria-label="Pódio acumulado por acertos"
      className="my-6 space-y-3"
    >
      <h2 className="text-center text-2xl font-black text-[#FFE14D]">
        Pódio de acertos
      </h2>
      <div className="grid grid-cols-3 gap-3 items-end">
        {[2, 1, 3].map((posicao) => {
          const alunos = ranking.filter((a) => a.posicao === posicao);
          return (
            <div
              key={posicao}
              className={`rounded-2xl border-2 p-3 text-center ${posicao === 1 ? "border-[#FFE14D] bg-[#6334E3]/70 pb-10" : "border-[#00DDEB] bg-[#25104A]/80 pb-5"}`}
            >
              <h3 className="text-3xl font-black text-[#FFE14D]">
                {posicao === 1 ? "🥇" : posicao === 2 ? "🥈" : "🥉"} {posicao}º
              </h3>
              <ul className="max-h-48 overflow-auto space-y-2 mt-3">
                {alunos.map((a) => (
                  <li key={a.participanteId} className="min-w-0 break-words">
                    <strong className="block">{a.nomeExibicao}</strong>
                    <span className="text-sm text-[#00DDEB]">
                      {Math.floor(a.pontos / 1000)} acertos
                    </span>
                  </li>
                ))}
              </ul>
              {!alunos.length && (
                <p className="text-xs mt-3">Sem participante nesta posição</p>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-center text-sm">
        Classificação acumulada. Empatados compartilham a mesma posição.
      </p>
    </section>
  );
}
