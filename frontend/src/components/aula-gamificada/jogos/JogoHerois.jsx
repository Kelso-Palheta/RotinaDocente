'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RenderTextoSeguro } from '../RenderTextoSeguro';
import { gerarRequestId } from '../api';
import { LETRAS, resolverRequestIdOperacao } from '../constantes';
import ControladorAudioJogo, { usePreferenciaMovimentoReduzido } from './ControladorAudioJogo';
import { useAudiovisualSala } from '../audiovisual/ProvedorAudiovisualSala';
import { selecionarCenaSemRepeticao } from '../audiovisual/catalogoCenas';
import PalcoCenaJogo from '../audiovisual/PalcoCenaJogo';

export default function JogoHerois({
  modo = 'aluno',
  questao,
  fase = 'pergunta',
  rodada = 1,
  totalRodadas = 1,
  recibo = null,
  estado = null,
  prazoEncerrado = false,
  ocupado = false,
  bloqueado: bloqueadoExterno = false,
  confirmarExplicito = false,
  onResponder,
}) {
  const [selecionada, setSelecionada] = useState(null);
  const [erroEnvio, setErroEnvio] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [reduzirLocal, setReduzirLocal] = usePreferenciaMovimentoReduzido();
  const audiovisual = useAudiovisualSala();
  const reduzirAnimacao = audiovisual ? audiovisual.reduzirAnimacao : reduzirLocal;
  const operacaoRef = useRef(null);
  const enviandoRef = useRef(false);
  const ultimaTentativaRef = useRef(Number(recibo?.tentativas) || 0);

  const estadoHeroi = recibo?.estadoHeroi || null;
  const tentativas = Number(recibo?.tentativas) || 0;
  const maxTentativas = Number(recibo?.maxTentativas) || 2;
  const podeTentarNovamente = recibo?.podeTentarNovamente === true;
  const concluiuRodada =
    estadoHeroi === 'vitoria_fase' ||
    estadoHeroi === 'golpe_encerrado' ||
    (recibo && !podeTentarNovamente && tentativas >= maxTentativas);

  const bloqueado =
    bloqueadoExterno ||
    modo !== 'aluno' ||
    fase !== 'pergunta' ||
    prazoEncerrado ||
    ocupado ||
    enviando ||
    concluiuRodada;

  useEffect(() => {
    if (confirmarExplicito && tentativas > ultimaTentativaRef.current && podeTentarNovamente) {
      setSelecionada(null);
      operacaoRef.current = null;
    }
    ultimaTentativaRef.current = tentativas;
  }, [confirmarExplicito, tentativas, podeTentarNovamente]);

  const alternativas = Array.isArray(questao?.alternativas) ? questao.alternativas : [];
  const participantes = Array.isArray(estado?.participantes) ? estado.participantes : [];
  const presentes = participantes.filter((p) => Boolean(p?.entrouEmMs));
  const respondentes = participantes.filter((p) => Boolean(p?.respondeu));
  const revelado = Boolean(estado?.rodada?.revelado || estado?.revelado);
  const gabarito = fase === 'feedback' ? estado?.feedback?.respostaCorreta : null;

  const situacaoHeroi =
    fase === 'encerrada'
      ? 'vitoria'
      : estadoHeroi === 'vitoria_fase'
        ? 'acerto'
        : estadoHeroi === 'golpe_tente_novamente'
          ? 'nova_tentativa'
          : estadoHeroi === 'golpe_encerrado'
            ? 'erro'
            : fase === 'feedback'
              ? !revelado
                ? 'resposta_recebida'
                : modo === 'aluno'
                  ? recibo?.correta === true
                    ? 'acerto'
                    : recibo?.correta === false
                      ? 'erro'
                      : 'resposta_recebida'
                  : 'desafio'
              : fase === 'espera'
                ? 'espera'
                : 'desafio';

  const salaCodigo = estado?.sala?.codigo || 'sala';
  const eventoId = `${salaCodigo}:${rodada}:${situacaoHeroi}:${tentativas}:${fase}`;
  const cenaHeroi = audiovisual
    ? audiovisual.selecionarCena('herois', situacaoHeroi, eventoId)
    : selecionarCenaSemRepeticao({ jogo: 'herois', situacao: situacaoHeroi, eventoId });

  useEffect(() => {
    if (!audiovisual?.ativoNoGerenciador) return;
    if (['acerto', 'erro', 'nova_tentativa', 'vitoria'].includes(situacaoHeroi)) {
      audiovisual.dispararEvento(eventoId, situacaoHeroi);
    }
  }, [audiovisual, eventoId, situacaoHeroi]);

  const enviarAlternativa = (altId) => {
    if (bloqueado || enviandoRef.current || !altId) return undefined;
    const assinatura = `${questao?.id || ''}:${rodada}:${tentativas}:${altId}`;
    const reqId = resolverRequestIdOperacao(operacaoRef, assinatura, () =>
      gerarRequestId('herois'),
    );
    if (confirmarExplicito) {
      enviandoRef.current = true;
      setEnviando(true);
    }
    try {
      const resultado = onResponder?.({ alternativaId: altId }, reqId);
      if (resultado && typeof resultado.then === 'function') {
        return resultado
          .catch((err) => {
            setErroEnvio(err?.message || 'Não foi possível enviar sua resposta. Tente novamente.');
          })
          .finally(() => {
            if (confirmarExplicito) {
              enviandoRef.current = false;
              setEnviando(false);
            }
          });
      }
    } catch (err) {
      setErroEnvio(err?.message || 'Não foi possível enviar sua resposta. Tente novamente.');
    }
    if (confirmarExplicito) {
      enviandoRef.current = false;
      setEnviando(false);
    }
    return undefined;
  };

  const escolher = (altId) => {
    if (bloqueado) return;
    audiovisual?.desbloquearPorGesto?.();
    setSelecionada(altId);
    setErroEnvio(null);
    if (confirmarExplicito) {
      return undefined;
    }
    return enviarAlternativa(altId);
  };

  return (
    <div
      className="rounded-3xl border-2 border-[#25104A] bg-gradient-to-br from-[#1B103B] via-[#25104A] to-[#3B177A] p-4 sm:p-6 text-white shadow-xl space-y-5"
      data-reduced-motion={reduzirAnimacao ? 'true' : 'false'}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white/95 text-[#25104A] rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-[#FFE500] px-2.5 py-1 text-xs font-black uppercase">
            Heróis · Fase {rodada}/{totalRodadas || 1}
          </span>
          {modo === 'aluno' && tentativas > 0 && (
            <span className="text-xs font-extrabold text-[#4A3B7C]">
              Tentativa {tentativas} de {maxTentativas}
            </span>
          )}
        </div>
        {!audiovisual?.ativoNoGerenciador && (
          <ControladorAudioJogo
            src="/aula-gamificada/herois/trilha-herois.mp3"
            rotulo="Trilha sonora do jogo Heróis"
            reduzirAnimacao={reduzirLocal}
            onAlternarAnimacao={setReduzirLocal}
          />
        )}
      </div>

      {/* Palco protagonista de Heróis (40–50% desktop/telão, responsivo no celular) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start rounded-2xl border border-white/15 bg-black/25 p-4">
        <div className="lg:col-span-5">
          <PalcoCenaJogo
            cena={cenaHeroi}
            reduzirAnimacao={reduzirAnimacao}
            tamanho={fase === 'feedback' || fase === 'encerrada' ? 'destaque' : 'padrao'}
            testId="palco-cena-herois"
            titulo={
              fase === 'encerrada'
                ? 'Comemore! Vocês conseguiram!'
                : estadoHeroi === 'vitoria_fase'
                  ? 'Parabéns! Você conseguiu!'
                  : estadoHeroi === 'golpe_tente_novamente'
                    ? 'Que golpe! Tente novamente!'
                    : undefined
            }
          />
        </div>

        <div className="lg:col-span-7 space-y-3">
          {fase === 'encerrada' ? (
            <h3 className="font-head text-xl sm:text-3xl font-black leading-snug text-[#FFE500]">
              Comemore! Vocês conseguiram!
            </h3>
          ) : questao?.enunciado ? (
            <h3 className="font-head text-lg sm:text-2xl font-black leading-snug text-[#FFFDF7]">
              <RenderTextoSeguro texto={questao.enunciado} />
            </h3>
          ) : (
            <p className="text-sm font-bold text-[#E7DBFD]">
              Aguardando a próxima fase da missão.
            </p>
          )}

          {questao?.imagemUrl && (
            <div className="rounded-2xl border border-white/20 bg-black/30 p-2">
              <img
                src={questao.imagemUrl}
                alt="Imagem didática da questão"
                className="max-h-60 w-full rounded-xl object-contain mx-auto"
              />
            </div>
          )}

          {modo === 'docente' && (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold text-[#E7DBFD]">
              <span>Presentes: {presentes.length}</span>
              <span>Responderam: {respondentes.length}</span>
              {revelado && estado?.distribuicao && (
                <span className="rounded-md bg-[#00DDEB]/20 px-2 py-0.5 text-[#00DDEB]">
                  Resultado coletivo revelado
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Feedback individual imediato para o aluno */}
      {modo === 'aluno' && estadoHeroi && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border-2 px-4 py-3 text-sm font-black ${
            estadoHeroi === 'vitoria_fase'
              ? 'border-[#B9EF00] bg-[#B9EF00]/20 text-[#EFFFBA]'
              : estadoHeroi === 'golpe_tente_novamente'
                ? 'border-[#FFE500] bg-[#FFE500]/20 text-[#FFF7B2]'
                : 'border-[#FF2D93] bg-[#FF2D93]/20 text-[#FFD6EA]'
          }`}
        >
          {estadoHeroi === 'vitoria_fase' &&
            (estado?.modoAplicacao === 'remota'
              ? 'Parabéns! Você conseguiu! Resposta concluída para avançar.'
              : 'Parabéns! Você conseguiu! Aguarde o professor encerrar a rodada.')}
          {estadoHeroi === 'golpe_tente_novamente' &&
            'Que golpe! Você errou! Tente novamente antes que o tempo acabe.'}
          {estadoHeroi === 'golpe_encerrado' &&
            (estado?.modoAplicacao === 'remota'
              ? 'Que golpe! Suas 2 tentativas nesta fase terminaram. Avance para a próxima questão.'
              : 'Que golpe! Suas 2 tentativas nesta fase terminaram. Aguarde a revelação docente.')}
        </div>
      )}

      {erroEnvio && (
        <p
          role="alert"
          className="rounded-2xl border-2 border-[#FF2D93] bg-[#FF2D93]/20 px-4 py-3 text-sm font-black text-[#FFD6EA]"
        >
          {erroEnvio}
        </p>
      )}

      {/* Alternativas acessíveis para celular e telão */}
      {alternativas.length > 0 && (
        <div className="grid grid-cols-1 gap-3" role="group" aria-label="Alternativas da fase">
          {alternativas.map((alt, idx) => {
            const letra = LETRAS[idx] || String(idx + 1);
            const marcada = confirmarExplicito
              ? (concluiuRodada ? recibo?.resposta?.alternativaId : selecionada) === alt.id
              : (recibo?.resposta?.alternativaId || selecionada) === alt.id;
            const correta = gabarito === alt.id;
            const totalAlt =
              revelado && Array.isArray(estado?.distribuicao)
                ? estado.distribuicao.find((d) => d.alternativaId === alt.id)?.total ?? 0
                : null;
            return (
              <button
                key={alt.id}
                type="button"
                disabled={bloqueado}
                onClick={() => escolher(alt.id)}
                className={`min-h-12 w-full flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFE500] ${
                  correta
                    ? 'border-[#B9EF00] bg-[#B9EF00]/25 text-white'
                    : marcada
                      ? 'border-[#FFE500] bg-[#6315D9] text-white'
                      : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                } ${bloqueado ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
              >
                <span className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFE500] text-sm font-black text-[#25104A]">
                    {letra}
                  </span>
                  <span className="text-sm sm:text-base">
                    <RenderTextoSeguro texto={alt.texto} />
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {correta && (
                    <span className="rounded-lg bg-[#B9EF00] px-2 py-0.5 text-xs font-black text-[#25104A]">
                      Correta
                    </span>
                  )}
                  {totalAlt !== null && (
                    <span className="rounded-lg bg-white/20 px-2.5 py-1 text-xs font-black">
                      {totalAlt} votos
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {confirmarExplicito && modo === 'aluno' && fase === 'pergunta' && !concluiuRodada && alternativas.length > 0 && (
        <button
          type="button"
          disabled={!selecionada || bloqueado}
          onClick={() => enviarAlternativa(selecionada)}
          className="w-full min-h-12 rounded-2xl bg-[#FFE500] px-5 py-3 text-base font-black text-[#25104A] shadow-md transition hover:bg-[#00DDEB] disabled:opacity-45"
        >
          {enviando || ocupado
            ? 'Enviando resposta...'
            : erroEnvio
              ? 'Tentar enviar novamente'
              : podeTentarNovamente
                ? 'Confirmar 2ª tentativa'
                : 'Confirmar resposta'}
        </button>
      )}

      {fase === 'feedback' && estado?.feedback?.explicacao && (
        <div className="rounded-2xl border-2 border-[#00DDEB] bg-[#160932]/90 p-4 space-y-1">
          <h4 className="text-xs font-black uppercase tracking-wider text-[#00DDEB]">
            Explicação pedagógica
          </h4>
          <p className="text-sm sm:text-base font-medium text-[#FFFDF7]">
            <RenderTextoSeguro texto={estado.feedback.explicacao} />
          </p>
        </div>
      )}
    </div>
  );
}
