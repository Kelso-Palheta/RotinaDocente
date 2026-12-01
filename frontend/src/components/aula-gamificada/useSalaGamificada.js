'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { avancarAtividadeRemota, entrarSala, enviarComandoSala, enviarRespostaSala, gerarRequestId, obterEstadoSala } from './api';
import { converterTimestampMs, normalizarEstadoSala, resolverRequestIdOperacao } from './constantes';

const INTERVALO_BASE_MS = 5000;
const INTERVALO_MAX_BACKOFF_MS = 16000;
const COOLDOWN_COTA_PADRAO_MS = 60000;
const COOLDOWN_COTA_MAX_MS = 300000;

function ehErroCota(erro) {
  return Boolean(
    erro?.quotaExceeded ||
      erro?.code === 'SERVICE_QUOTA_EXCEEDED' ||
      erro?.payload?.error === 'SERVICE_QUOTA_EXCEEDED'
  );
}

function obterCooldownCotaMs(erro) {
  const seg = Number(erro?.retryAfterSeconds);
  const ms = Number.isFinite(seg) && seg > 0 ? seg * 1000 : COOLDOWN_COTA_PADRAO_MS;
  return Math.min(COOLDOWN_COTA_MAX_MS, Math.max(COOLDOWN_COTA_PADRAO_MS, ms));
}

function abaOculta() {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function criarRelogioServidor({ agoraMs, prazoMs, ativo }) {
  const inicioLocal = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const valido = Number.isFinite(agoraMs) && Number.isFinite(prazoMs);
  const calcular = () => {
    if (!valido) return 0;
    const decorrido = ativo
      ? (typeof performance !== 'undefined' ? performance.now() : Date.now()) - inicioLocal
      : 0;
    return Math.max(0, Math.ceil((prazoMs - agoraMs - decorrido) / 1000));
  };
  const inicial = calcular();
  let atual = inicial;
  return {
    getSnapshot: () => atual,
    getServerSnapshot: () => inicial,
    subscribe(notificar) {
      const atualizar = () => {
        const proximo = calcular();
        if (proximo !== atual) {
          atual = proximo;
          notificar();
        }
      };
      atualizar();
      if (!ativo) return () => {};
      const id = setInterval(atualizar, 250);
      return () => clearInterval(id);
    },
  };
}

export function useCronometroServidor(estado) {
  const agoraMs = converterTimestampMs(estado?.servidorAgora);
  const prazoMs = converterTimestampMs(estado?.prazo);
  const ativo = estado?.fase === 'pergunta' && !estado?.rodadaEncerrada && prazoMs !== null;
  const revision = estado?.revision;
  const rodada = estado?.rodada;

  const relogio = useMemo(
    () => criarRelogioServidor({ agoraMs, prazoMs, ativo, revision, rodada }),
    [agoraMs, prazoMs, ativo, revision, rodada]
  );

  return useSyncExternalStore(relogio.subscribe, relogio.getSnapshot, relogio.getServerSnapshot);
}

function deveAceitarEstado(anterior, proximo) {
  if (!proximo) return false;
  if (!anterior) return true;
  const rodAnt = Number(anterior.rodada ?? 0);
  const rodProx = Number(proximo.rodada ?? 0);
  if (rodProx < rodAnt) return false;
  const revAnt = Number(anterior.revision ?? 0);
  const revProx = Number(proximo.revision ?? 0);
  if (revProx < revAnt) return false;
  if (revProx === revAnt) {
    const agoraAnt = converterTimestampMs(anterior.servidorAgora) ?? 0;
    const agoraProx = converterTimestampMs(proximo.servidorAgora) ?? 0;
    if (agoraProx && agoraAnt && agoraProx < agoraAnt) return false;
  }
  return true;
}

/**
 * Gerencia polling sem sobreposição, cancelamento no unmount, recuo exponencial em falhas,
 * isolamento por contexto/conta e recuperação por estado durável da sala gamificada.
 */
export function useSalaGamificada({
  codigo,
  papel = 'docente', // 'docente' | 'projecao' | 'aluno'
  contextoUid = '',
  obterToken = null,
  ativo = true,
  intervaloMs = INTERVALO_BASE_MS,
}) {
  const chaveContexto = `${papel}:${codigo || ''}:${contextoUid || ''}`;
  const [estadoComContexto, setEstadoComContexto] = useState({ chave: chaveContexto, valor: null });
  const [conexao, setConexao] = useState(() => (ativo && codigo ? 'conectando' : 'desconectado'));
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const estadoRef = useRef(null);
  const cartasBaseRef = useRef(null);
  const contextoRef = useRef(chaveContexto);
  const montadoRef = useRef(true);
  const operacaoComandoRef = useRef(null);
  const acoesSalaRef = useRef({
    acionarReconexao: null,
    registrarCota: null,
    obterVersaoCota: null,
    emCooldownCota: null,
  });

  const estado = estadoComContexto.chave === chaveContexto ? estadoComContexto.valor : null;

  const aplicarEstadoBruto = useCallback(
    (proximoEstadoBruto, chaveEsperada) => {
      if (!montadoRef.current || contextoRef.current !== chaveEsperada) return;
      const brutoQuestao = proximoEstadoBruto?.questao ?? proximoEstadoBruto?.rodada?.questao ?? null;
      if (Array.isArray(brutoQuestao?.cartas)) {
        cartasBaseRef.current = brutoQuestao.cartas;
      }
      const proximoEstado = normalizarEstadoSala(proximoEstadoBruto);
      if (!proximoEstado) return;
      if (deveAceitarEstado(estadoRef.current, proximoEstado)) {
        const anterior = estadoRef.current;
        const mesmaRodada = anterior && Number(anterior.rodada ?? 0) === Number(proximoEstado.rodada ?? 0);
        const recAnt = anterior?.recibo;
        const recProx = proximoEstado.recibo;
        const manterReciboAnterior =
          mesmaRodada &&
          recAnt &&
          (!recProx ||
            (Number(recProx.tentativas ?? 0) < Number(recAnt.tentativas ?? 0)) ||
            (Number(recProx.recebidoEmMs ?? 0) > 0 && Number(recAnt.recebidoEmMs ?? 0) > Number(recProx.recebidoEmMs ?? 0)));
        const estadoFinal = manterReciboAnterior ? { ...proximoEstado, recibo: recAnt } : proximoEstado;
        estadoRef.current = estadoFinal;
        setEstadoComContexto({ chave: chaveEsperada, valor: estadoFinal });
      }
    },
    []
  );

  useEffect(() => {
    montadoRef.current = true;
    contextoRef.current = chaveContexto;
    estadoRef.current = null;
    cartasBaseRef.current = null;
    operacaoComandoRef.current = null;
    acoesSalaRef.current = {
      acionarReconexao: null,
      registrarCota: null,
      obterVersaoCota: null,
      emCooldownCota: null,
    };

    if (!ativo || !codigo) return () => { montadoRef.current = false; };

    let montado = true;
    let entrou = false;
    let falhas = 0;
    let emVoo = false;
    let timer = null;
    let abortAtual = null;
    let cooldownAteMs = 0;
    let versaoCota = 0;
    const requestIdEntrar = gerarRequestId(`entrar_${codigo}`);

    const obterVersaoCota = () => versaoCota;
    const emCooldownCota = () =>
      montado && contextoRef.current === chaveContexto && cooldownAteMs > Date.now();

    const limparTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const agendarCiclo = (atrasoMs) => {
      limparTimer();
      if (
        !montado ||
        contextoRef.current !== chaveContexto ||
        estadoRef.current?.fase === 'encerrada' ||
        (papel === 'aluno' && estadoRef.current?.modoAplicacao === 'remota') ||
        abaOculta()
      ) {
        return;
      }
      const restanteCota = Math.max(0, cooldownAteMs - Date.now());
      const atrasoEfetivo = Math.max(atrasoMs, restanteCota);
      timer = setTimeout(() => {
        timer = null;
        executarCiclo();
      }, atrasoEfetivo);
    };

    const registrarCota = (e) => {
      if (!montado || contextoRef.current !== chaveContexto) return;
      versaoCota += 1;
      const cooldownMs = obterCooldownCotaMs(e);
      const agora = Date.now();
      const prazoAnterior = cooldownAteMs;
      const novoPrazo = Math.max(prazoAnterior, agora + cooldownMs);
      cooldownAteMs = novoPrazo;
      setConexao('indisponivel');
      const restante = Math.max(0, novoPrazo - agora);
      if (novoPrazo > prazoAnterior || !timer) {
        agendarCiclo(restante);
      }
    };

    const executarCiclo = async () => {
      if (!montado || emVoo || contextoRef.current !== chaveContexto || abaOculta()) return;
      const restanteCotaInicio = Math.max(0, cooldownAteMs - Date.now());
      if (restanteCotaInicio > 0) {
        setConexao('indisponivel');
        if (!timer) {
          agendarCiclo(restanteCotaInicio);
        }
        return;
      }

      const versaoCotaInicio = versaoCota;
      emVoo = true;
      const controller = new AbortController();
      abortAtual = controller;

      try {
        let dados;
        if (papel === 'aluno' && !entrou) {
          dados = await entrarSala({
            codigo,
            requestId: requestIdEntrar,
            signal: controller.signal,
          });
          entrou = true;
        } else {
          dados = await obterEstadoSala({
            codigo,
            obterToken: papel === 'aluno' ? undefined : obterToken,
            signal: controller.signal,
          });
        }

        if (!montado || controller.signal.aborted || contextoRef.current !== chaveContexto) return;

        const bruto = dados?.estado || dados;
        aplicarEstadoBruto(bruto, chaveContexto);

        const restanteCotaAtual = Math.max(0, cooldownAteMs - Date.now());
        if (versaoCota !== versaoCotaInicio || restanteCotaAtual > 0) {
          setConexao('indisponivel');
          if (!timer && !abaOculta()) {
            agendarCiclo(restanteCotaAtual);
          }
          return;
        }

        falhas = 0;
        cooldownAteMs = 0;
        setConexao('conectado');
        setErro(null);

        const ehRemota =
          (estadoRef.current?.modoAplicacao ?? bruto?.modoAplicacao ?? bruto?.sala?.modoAplicacao) === 'remota';
        if (papel !== 'aluno' || !ehRemota) agendarCiclo(intervaloMs);
      } catch (e) {
        if (!montado || controller.signal.aborted || e?.name === 'AbortError' || contextoRef.current !== chaveContexto) {
          return;
        }

        if (e?.status === 401 || e?.status === 403 || e?.status === 404) {
          setErro(e?.message || 'Conexão instável com a sala.');
          setConexao('desconectado');
          limparTimer();
        } else if (ehErroCota(e)) {
          setErro(e?.message || 'Conexão instável com a sala.');
          registrarCota(e);
        } else {
          const restanteCotaAtual = Math.max(0, cooldownAteMs - Date.now());
          if (versaoCota !== versaoCotaInicio || restanteCotaAtual > 0) {
            setConexao('indisponivel');
            if (!timer && !abaOculta()) {
              agendarCiclo(restanteCotaAtual);
            }
            return;
          }
          falhas += 1;
          setErro(e?.message || 'Conexão instável com a sala.');
          setConexao('reconectando');
          const atraso = Math.min(
            INTERVALO_MAX_BACKOFF_MS,
            intervaloMs * Math.pow(2, Math.min(falhas, 4))
          );
          agendarCiclo(atraso);
        }
      } finally {
        emVoo = false;
      }
    };

    const acionarReconexao = () => {
      if (
        !montado ||
        contextoRef.current !== chaveContexto ||
        emVoo ||
        estadoRef.current?.fase === 'encerrada'
      ) {
        return;
      }
      const restanteCota = Math.max(0, cooldownAteMs - Date.now());
      if (restanteCota > 0) {
        setConexao('indisponivel');
        if (!timer && !abaOculta()) {
          agendarCiclo(restanteCota);
        }
        return;
      }
      limparTimer();
      falhas = 0;
      setErro(null);
      setConexao('conectando');
      executarCiclo();
    };

    const aoMudarVisibilidade = () => {
      if (!montado || contextoRef.current !== chaveContexto) return;
      if (abaOculta()) {
        limparTimer();
        return;
      }
      if (estadoRef.current?.fase === 'encerrada' || emVoo) return;
      const restanteCota = Math.max(0, cooldownAteMs - Date.now());
      if (restanteCota > 0) {
        setConexao('indisponivel');
        if (!timer) {
          agendarCiclo(restanteCota);
        }
        return;
      }
      limparTimer();
      executarCiclo();
    };

    acoesSalaRef.current = {
      acionarReconexao,
      registrarCota,
      obterVersaoCota,
      emCooldownCota,
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', aoMudarVisibilidade);
    }

    if (!abaOculta()) {
      executarCiclo();
    }

    return () => {
      montado = false;
      montadoRef.current = false;
      acoesSalaRef.current = {
        acionarReconexao: null,
        registrarCota: null,
        obterVersaoCota: null,
        emCooldownCota: null,
      };
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', aoMudarVisibilidade);
      }
      limparTimer();
      abortAtual?.abort();
    };
  }, [ativo, codigo, papel, obterToken, intervaloMs, chaveContexto, aplicarEstadoBruto]);

  const reconectar = useCallback(() => {
    acoesSalaRef.current.acionarReconexao?.();
  }, []);

  const enviarComando = useCallback(
    async (acao, requestIdOuExtras, extrasParam) => {
      if (!codigo) return null;
      const requestIdExterno = typeof requestIdOuExtras === 'string' ? requestIdOuExtras : undefined;
      const extras =
        requestIdOuExtras && typeof requestIdOuExtras === 'object'
          ? requestIdOuExtras
          : extrasParam && typeof extrasParam === 'object'
            ? extrasParam
            : {};
      const chaveSnapshot = contextoRef.current;
      const atual = estadoRef.current;
      const expectedRevision = atual?.revision ?? 0;
      const rodadaComando = acao === 'iniciar' ? 1 : (atual?.rodada ?? 1);
      const assinatura = JSON.stringify({ chaveSnapshot, acao, expectedRevision, rodada: rodadaComando, extras });
      const requestId =
        requestIdExterno ||
        resolverRequestIdOperacao(operacaoComandoRef, assinatura, () => gerarRequestId(`cmd_${acao}`));

      const versaoCotaInicio = acoesSalaRef.current.obterVersaoCota?.() ?? 0;
      setOcupado(true);
      if (!acoesSalaRef.current.emCooldownCota?.()) {
        setErro(null);
      }
      try {
        const executarComando = papel === 'aluno' && acao === 'avancar_remoto' ? avancarAtividadeRemota : enviarComandoSala;
        const dados = await executarComando({
          codigo,
          acao,
          expectedRevision,
          rodada: rodadaComando,
          requestId,
          obterToken,
          ...extras,
        });
        if (!montadoRef.current || contextoRef.current !== chaveSnapshot) return null;
        operacaoComandoRef.current = null;
        if (dados?.estado) {
          aplicarEstadoBruto(dados.estado, chaveSnapshot);
        }
        return dados?.estado || null;
      } catch (e) {
        if (montadoRef.current && contextoRef.current === chaveSnapshot) {
          if (ehErroCota(e)) {
            setErro(e?.message || 'Não foi possível executar o comando.');
            acoesSalaRef.current.registrarCota?.(e);
          } else if (
            (acoesSalaRef.current.obterVersaoCota?.() ?? 0) === versaoCotaInicio &&
            !acoesSalaRef.current.emCooldownCota?.()
          ) {
            setErro(e?.message || 'Não foi possível executar o comando.');
          }
        }
        throw e;
      } finally {
        if (montadoRef.current && contextoRef.current === chaveSnapshot) {
          setOcupado(false);
        }
      }
    },
    [codigo, obterToken, papel, aplicarEstadoBruto]
  );

  const enviarResposta = useCallback(
    async (resposta, requestIdExterno) => {
      if (!codigo) return null;
      const chaveSnapshot = contextoRef.current;
      const atual = estadoRef.current;
      const rodadaEnviada = atual?.rodada ?? 1;
      const versaoCotaInicio = acoesSalaRef.current.obterVersaoCota?.() ?? 0;
      setOcupado(true);
      if (!acoesSalaRef.current.emCooldownCota?.()) {
        setErro(null);
      }
      try {
        const dados = await enviarRespostaSala({
          codigo,
          rodada: rodadaEnviada,
          requestId: requestIdExterno || gerarRequestId('resp'),
          resposta,
        });
        if (!montadoRef.current || contextoRef.current !== chaveSnapshot) return null;

        const rodadaAtual = estadoRef.current?.rodada;
        if (rodadaAtual != null && Number(rodadaAtual) !== Number(rodadaEnviada)) {
          // Descarta resultados assíncronos de rodadas anteriores, preservando a rodada atual.
          return null;
        }

        if (dados?.estado) {
          aplicarEstadoBruto(dados.estado, chaveSnapshot);
        } else if (dados?.recibo && estadoRef.current) {
          const rodadaRecibo = dados.recibo.rodadaId != null ? Number(dados.recibo.rodadaId) : rodadaEnviada;
          // Descarta recibo atrasado caso sua rodada difira da rodada atual.
          if (Number(rodadaRecibo) !== Number(rodadaAtual)) {
            return null;
          }
          // Reconstrói as cartas a partir dos IDs base + novo recibo para fechar pares errados sem flags antigas.
          const questaoBase = estadoRef.current.questao
            ? {
                ...estadoRef.current.questao,
                ...(Array.isArray(dados.recibo.cartas)
                  ? { cartas: dados.recibo.cartas }
                  : Array.isArray(cartasBaseRef.current)
                  ? { cartas: cartasBaseRef.current }
                  : {}),
              }
            : null;
          const combinado = normalizarEstadoSala({
            ...estadoRef.current,
            rodada: estadoRef.current.rodada,
            questao: questaoBase,
            recibo: dados.recibo,
            ...(dados.recibo.tabuleiro ? { tabuleiro: dados.recibo.tabuleiro } : {}),
          });
          estadoRef.current = combinado;
          setEstadoComContexto({ chave: chaveSnapshot, valor: combinado });
        }
        return dados?.recibo || dados;
      } catch (e) {
        const aindaMesmaRodada =
          estadoRef.current?.rodada == null || Number(estadoRef.current.rodada) === Number(rodadaEnviada);
        if (montadoRef.current && contextoRef.current === chaveSnapshot && aindaMesmaRodada) {
          if (ehErroCota(e)) {
            setErro(e?.message || 'Não foi possível enviar sua resposta.');
            acoesSalaRef.current.registrarCota?.(e);
          } else if (
            (acoesSalaRef.current.obterVersaoCota?.() ?? 0) === versaoCotaInicio &&
            !acoesSalaRef.current.emCooldownCota?.()
          ) {
            setErro(e?.message || 'Não foi possível enviar sua resposta.');
          }
        }
        throw e;
      } finally {
        if (montadoRef.current && contextoRef.current === chaveSnapshot) {
          setOcupado(false);
        }
      }
    },
    [codigo, aplicarEstadoBruto]
  );

  return {
    estado,
    conexao,
    erro,
    ocupado,
    reconectar,
    enviarComando,
    enviarResposta,
  };
}
