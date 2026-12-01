'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  getClientAIHeaders,
  obterHeadersAutenticadosIA,
} from '@/utils/aiHeaders';
import { obterContaAtualIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { useOptionalAuth } from '@/lib/auth-context';
import {
  construirContextoHistoricoAgente,
  normalizarContaCanonicaHistorico,
} from '@/dominio/agentes/HistoricoConta';
import { normalizarHistoricoLocal } from '@/dominio/agentes/ConversaAgente';
import {
  atualizarMensagemCopiaAgentes,
  construirPedidoExternoAgentesRevisado,
  criarRascunhoRevisaoAgentes,
  definirConfirmacaoAgentes,
  serializarAssinaturaOrigemAgentes,
} from '@/dominio/agentes/RevisaoConversaIA';

const AVISO_RECUPERACAO = {
  type: 'recovery',
  message:
    'O histórico salvo estava inválido. Uma cópia foi preservada em backup e a conversa foi reiniciada.',
};

const AVISO_RECUPERACAO_SEM_BACKUP = {
  type: 'recovery',
  message:
    'O histórico salvo estava inválido e não pôde ser copiado. O conteúdo original foi preservado no navegador; a conversa reiniciou apenas nesta sessão.',
};

const AVISO_ARMAZENAMENTO = {
  type: 'storage',
  message:
    'Não foi possível salvar o histórico no navegador. A conversa continua disponível nesta sessão; verifique o espaço de armazenamento.',
};

const AVISO_INDISPONIVEL = {
  type: 'storage',
  message:
    'O armazenamento local não está disponível neste navegador. A conversa funciona apenas nesta sessão.',
};

const MENSAGEM_SESSAO_OBSOLETA =
  'A sessão docente mudou ou foi encerrada. Recarregue o contexto antes de continuar.';
const MENSAGEM_PROVEDOR_ALTERADO =
  'O provedor de IA configurado mudou ou ficou indisponível. Prepare e confirme uma nova revisão antes de enviar.';

const REGEX_ESPACO_OU_CONTROLE = /\s|[\u0000-\u001f\u007f]/;

function normalizarProvedorDestino(valor) {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim().toLowerCase();
  if (!limpo || limpo.length > 64 || REGEX_ESPACO_OU_CONTROLE.test(limpo)) {
    return null;
  }
  return limpo;
}

function obterProvedorDestinoLocal() {
  try {
    return normalizarProvedorDestino(getClientAIHeaders?.()?.['x-user-ai-provider']);
  } catch {
    return null;
  }
}

function resolverContaSessaoHook(userAuth) {
  const contaViaIA = normalizarContaCanonicaHistorico(obterContaAtualIA());
  if (userAuth === null) return null;
  if (userAuth !== undefined) {
    const contaAuth = normalizarContaCanonicaHistorico(
      `${userAuth.isDjango ? 'django' : 'firebase'}:${userAuth.uid ?? ''}`
    );
    return contaAuth && contaViaIA === contaAuth ? contaViaIA : null;
  }
  return contaViaIA;
}

function obterNomeProvedorVisivel(provedorOrigem) {
  return provedorOrigem;
}

function recuperarHistorico(contexto, bruto) {
  const contaAgora = normalizarContaCanonicaHistorico(obterContaAtualIA());
  if (!contexto || !contaAgora || contaAgora !== contexto.conta) {
    return {
      key: null,
      messages: [],
      persistAllowed: false,
      notice: null,
    };
  }

  try {
    localStorage.setItem(contexto.backupKey, bruto);
    localStorage.removeItem(contexto.storageKey);
    return {
      key: contexto.storageKey,
      messages: [],
      persistAllowed: true,
      notice: AVISO_RECUPERACAO,
    };
  } catch {
    return {
      key: contexto.storageKey,
      messages: [],
      persistAllowed: false,
      notice: AVISO_RECUPERACAO_SEM_BACKUP,
    };
  }
}

/**
 * Carrega a conversa exclusivamente da chave v2 da conta ativa e do agente.
 * Nunca lê, migra ou apaga chaves globais legadas.
 */
function carregarConversa(contexto) {
  const vazia = {
    key: contexto?.storageKey || null,
    messages: [],
    persistAllowed: Boolean(contexto),
    notice: null,
  };

  if (!contexto || typeof window === 'undefined') {
    return { ...vazia, key: null, persistAllowed: false };
  }

  const contaAgora = normalizarContaCanonicaHistorico(obterContaAtualIA());
  if (!contaAgora || contaAgora !== contexto.conta) {
    return { key: null, messages: [], persistAllowed: false, notice: null };
  }

  let bruto;
  try {
    bruto = localStorage.getItem(contexto.storageKey);
  } catch {
    return { ...vazia, persistAllowed: false, notice: AVISO_INDISPONIVEL };
  }

  if (!bruto) return vazia;

  let valor;
  try {
    valor = JSON.parse(bruto);
  } catch {
    return recuperarHistorico(contexto, bruto);
  }

  const { valido, mensagens } = normalizarHistoricoLocal(valor);
  if (!valido) return recuperarHistorico(contexto, bruto);

  return {
    key: contexto.storageKey,
    messages: mensagens,
    persistAllowed: true,
    notice: null,
  };
}

/**
 * Hook de chat conversacional para os Agentes Pedagógicos.
 * RN-15: histórico isolado em localStorage v2 por conta canônica + agentId.
 * B3.3b3b: separa preparação de revisão local do transporte externo confirmado.
 *
 * @param {string} agentId - ID do agente ('ensino-medio' | 'fundamental-2')
 */
export function useAgentChat(agentId) {
  const authCtx = useOptionalAuth();
  const userAuth = authCtx?.user;
  const authSignal =
    userAuth === undefined
      ? 'no-provider'
      : userAuth === null
        ? 'logged-out'
        : `${userAuth.isDjango ? 'django' : 'firebase'}:${userAuth.uid ?? ''}`;

  const [sessaoInvalidada, setSessaoInvalidada] = useState(false);
  const contaAtiva = sessaoInvalidada ? null : resolverContaSessaoHook(userAuth);
  const contextoAtivo = construirContextoHistoricoAgente(contaAtiva, agentId);
  const storageKey = contextoAtivo?.storageKey || null;
  const accountKey = contextoAtivo?.conta || '';
  const hasValidSession = Boolean(contextoAtivo);

  const [conversation, setConversation] = useState(() =>
    carregarConversa(contextoAtivo)
  );
  const [storageNotice, setStorageNotice] = useState(() => conversation.notice);
  const [revisaoPendente, setRevisaoPendente] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Invalida respostas e prévias pendentes quando conta, agente ou sessão mudam ou o hook desmonta.
  const versionRef = useRef(0);
  const loadedKeyRef = useRef(storageKey);
  const loadedContextRef = useRef(contextoAtivo);
  const lastAuthSignalRef = useRef(authSignal);
  const sessaoInvalidadaRef = useRef(false);
  const revisaoPendenteRef = useRef(null);
  const mountedRef = useRef(true);
  const sendingRef = useRef(false);
  const abortControllerRef = useRef(null);

  const abortarEnvioPendente = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const limparRevisaoLocal = useCallback(() => {
    revisaoPendenteRef.current = null;
    if (mountedRef.current) {
      setRevisaoPendente(null);
    }
  }, []);

  const invalidarRevisaoPorProvedor = useCallback((mensagem = MENSAGEM_PROVEDOR_ALTERADO) => {
    revisaoPendenteRef.current = null;
    if (mountedRef.current) {
      setRevisaoPendente(null);
      setError(mensagem);
    }
  }, []);

  const invalidarSessaoObsoleta = useCallback(() => {
    versionRef.current += 1;
    sendingRef.current = false;
    sessaoInvalidadaRef.current = true;
    revisaoPendenteRef.current = null;
    abortarEnvioPendente();
    loadedKeyRef.current = null;
    loadedContextRef.current = null;
    if (mountedRef.current) {
      setSessaoInvalidada(true);
      setRevisaoPendente(null);
      setIsLoading(false);
      setConversation({
        key: null,
        messages: [],
        persistAllowed: false,
        notice: null,
      });
      setStorageNotice(null);
      setError(MENSAGEM_SESSAO_OBSOLETA);
    }
  }, [abortarEnvioPendente]);

  // Reativa no setup para conviver com StrictMode e invalida envios na desmontagem.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      versionRef.current += 1;
      sendingRef.current = false;
      revisaoPendenteRef.current = null;
      abortarEnvioPendente();
    };
  }, [abortarEnvioPendente]);

  // Só expõe mensagens pertencentes à conta e ao agente exibidos no contexto atual.
  const messages =
    storageKey && conversation.key === storageKey ? conversation.messages : [];

  // Recarrega o histórico quando conta ou agente muda, sem gravar o contexto anterior.
  useEffect(() => {
    if (lastAuthSignalRef.current !== authSignal) {
      lastAuthSignalRef.current = authSignal;
      if (sessaoInvalidadaRef.current) {
        sessaoInvalidadaRef.current = false;
        setSessaoInvalidada(false);
        return;
      }
    }

    if (sessaoInvalidadaRef.current) return;
    if (loadedKeyRef.current === storageKey) return;

    loadedKeyRef.current = storageKey;
    loadedContextRef.current = contextoAtivo;
    versionRef.current += 1;
    sendingRef.current = false;
    revisaoPendenteRef.current = null;
    abortarEnvioPendente();
    setRevisaoPendente(null);
    setIsLoading(false);
    setError(null);

    const carregada = carregarConversa(contextoAtivo);
    setConversation(carregada);
    setStorageNotice(carregada.notice);
  }, [abortarEnvioPendente, authSignal, contextoAtivo, storageKey]);

  const verificarOrigemOperacao = useCallback((origem, requestVersion, controller) => {
    if (
      !mountedRef.current ||
      controller?.signal?.aborted ||
      versionRef.current !== requestVersion ||
      loadedKeyRef.current !== origem.storageKey ||
      loadedContextRef.current?.conta !== origem.conta
    ) {
      return 'abortada';
    }
    const contaAgora = normalizarContaCanonicaHistorico(obterContaAtualIA());
    if (!contaAgora || contaAgora !== origem.conta) {
      return 'sessao_trocada';
    }
    return 'ok';
  }, []);

  /**
   * Persiste a conversa após confirmação explícita do envio ou resposta validada.
   * Revalida montagem, versão, chave ativa e conta canônica imediatamente antes de gravar.
   */
  const persistirHistorico = useCallback((origem, mensagens, expectedVersion) => {
    if (!origem || typeof window === 'undefined') return;
    if (!mountedRef.current) return;
    if (expectedVersion !== undefined && versionRef.current !== expectedVersion) return;
    if (
      loadedKeyRef.current !== origem.storageKey ||
      loadedContextRef.current?.conta !== origem.conta
    ) {
      return;
    }
    const contaAgora = normalizarContaCanonicaHistorico(obterContaAtualIA());
    if (!contaAgora || contaAgora !== origem.conta) return;

    try {
      localStorage.setItem(origem.storageKey, JSON.stringify(mensagens));
      setStorageNotice((anterior) => (anterior?.type === 'storage' ? null : anterior));
    } catch {
      setStorageNotice((anterior) =>
        anterior?.type === 'storage' ? anterior : AVISO_ARMAZENAMENTO
      );
    }
  }, []);

  const validarContextoAcao = useCallback(() => {
    const origem = loadedContextRef.current;
    if (
      !mountedRef.current ||
      !origem ||
      !storageKey ||
      loadedKeyRef.current !== origem.storageKey ||
      origem.storageKey !== storageKey
    ) {
      return null;
    }
    const contaAgora = normalizarContaCanonicaHistorico(obterContaAtualIA());
    if (!contaAgora || contaAgora !== origem.conta) {
      invalidarSessaoObsoleta();
      return null;
    }
    return origem;
  }, [invalidarSessaoObsoleta, storageKey]);

  const validarRevisaoPendenteVigente = useCallback(() => {
    const pendente = revisaoPendenteRef.current;
    if (!pendente || !mountedRef.current) return null;
    const { origem, versaoBase, assinaturaOrigem, destinoOrigem } = pendente;
    const contaAgora = normalizarContaCanonicaHistorico(obterContaAtualIA());
    if (
      !contaAgora ||
      contaAgora !== origem.conta ||
      loadedKeyRef.current !== origem.storageKey ||
      loadedContextRef.current?.conta !== origem.conta ||
      versionRef.current !== versaoBase ||
      conversation.key !== origem.storageKey
    ) {
      invalidarSessaoObsoleta();
      return null;
    }
    const assinaturaAtual = serializarAssinaturaOrigemAgentes({
      conta: origem.conta,
      agentId: origem.agentId,
      storageKey: origem.storageKey,
      versaoConversa: versaoBase,
      mensagens: conversation.messages,
    });
    if (assinaturaAtual !== assinaturaOrigem) {
      invalidarSessaoObsoleta();
      return null;
    }
    const provedorAtual = obterProvedorDestinoLocal();
    if (!destinoOrigem?.provedor || !provedorAtual || provedorAtual !== destinoOrigem.provedor) {
      invalidarRevisaoPorProvedor();
      return null;
    }
    return pendente;
  }, [
    conversation.key,
    conversation.messages,
    invalidarRevisaoPorProvedor,
    invalidarSessaoObsoleta,
  ]);

  const prepararRevisao = useCallback(
    ({ novaMensagem = null, ehRetry = false } = {}) => {
      if (sendingRef.current || isLoading || revisaoPendenteRef.current) {
        return { preparado: false };
      }
      const origem = validarContextoAcao();
      if (!origem || conversation.key !== origem.storageKey) {
        return { preparado: false };
      }

      try {
        const provedorOrigem = obterProvedorDestinoLocal();
        if (!provedorOrigem) {
          invalidarRevisaoPorProvedor(
            'Conecte e selecione um provedor de IA válido antes de preparar a revisão para envio.'
          );
          return { preparado: false };
        }
        const historicoBase = conversation.messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));
        const versaoBase = versionRef.current;
        const assinaturaOrigem = serializarAssinaturaOrigemAgentes({
          conta: origem.conta,
          agentId: origem.agentId,
          storageKey: origem.storageKey,
          versaoConversa: versaoBase,
          mensagens: historicoBase,
        });
        const destinoOrigem = Object.freeze({
          provedor: provedorOrigem,
        });
        const rascunho = criarRascunhoRevisaoAgentes({
          agentId: origem.agentId,
          historicoBase,
          novaMensagem,
          ehRetry,
          assinaturaOrigem,
          nomeProvedor: obterNomeProvedorVisivel(provedorOrigem),
        });
        const pendente = {
          origem,
          destinoOrigem,
          versaoBase,
          assinaturaOrigem,
          historicoBase,
          persistAllowedBase: conversation.persistAllowed,
          rascunho,
        };
        revisaoPendenteRef.current = pendente;
        setRevisaoPendente(pendente);
        setError(null);
        return { preparado: true, ehRetry };
      } catch (err) {
        setError(err?.message || 'Não foi possível preparar a revisão da conversa.');
        return { preparado: false };
      }
    },
    [
      conversation.key,
      conversation.messages,
      conversation.persistAllowed,
      invalidarRevisaoPorProvedor,
      isLoading,
      validarContextoAcao,
    ]
  );

  /**
   * Prepara a revisão local da conversa sem obter credenciais, chamar fetch ou gravar storage.
   */
  const sendMessage = useCallback(
    (text) => {
      const conteudo = typeof text === 'string' ? text.trim() : '';
      if (!conteudo) return { preparado: false };

      const ultima = conversation.messages[conversation.messages.length - 1];
      const ehReenvioMesmaPergunta =
        Boolean(error) && ultima?.role === 'user' && ultima.content === conteudo;

      return prepararRevisao({
        novaMensagem: ehReenvioMesmaPergunta ? null : conteudo,
        ehRetry: ehReenvioMesmaPergunta,
      });
    },
    [conversation.messages, error, prepararRevisao]
  );

  /**
   * Reabre a revisão local para a última pergunta pendente após falha sem duplicá-la.
   */
  const retryLastMessage = useCallback(() => {
    const ultima = conversation.messages[conversation.messages.length - 1];
    if (!ultima || ultima.role !== 'user') return { preparado: false };
    return prepararRevisao({ novaMensagem: null, ehRetry: true });
  }, [conversation.messages, prepararRevisao]);

  const atualizarMensagemRevisao = useCallback(
    (indice, novoConteudo) => {
      const pendente = validarRevisaoPendenteVigente();
      if (!pendente) return;
      const proximo = {
        ...pendente,
        rascunho: atualizarMensagemCopiaAgentes(pendente.rascunho, indice, novoConteudo),
      };
      revisaoPendenteRef.current = proximo;
      setRevisaoPendente(proximo);
    },
    [validarRevisaoPendenteVigente]
  );

  const alternarConfirmacaoRevisao = useCallback(
    (confirmado) => {
      const pendente = validarRevisaoPendenteVigente();
      if (!pendente) return;
      const proximo = {
        ...pendente,
        rascunho: definirConfirmacaoAgentes(pendente.rascunho, confirmado),
      };
      revisaoPendenteRef.current = proximo;
      setRevisaoPendente(proximo);
    },
    [validarRevisaoPendenteVigente]
  );

  const cancelarRevisao = useCallback(() => {
    const pendente = revisaoPendenteRef.current;
    const pergunta = pendente?.rascunho?.perguntaOriginal || null;
    limparRevisaoLocal();
    return pergunta;
  }, [limparRevisaoLocal]);

  /**
   * Único caminho de transporte externo: valida origem imutável e confirmação,
   * persiste apenas a pergunta original no histórico local (sem duplicar em retry)
   * e envia exclusivamente a cópia confirmada com `revisaoConteudo`.
   */
  const confirmarEnvioRevisado = useCallback(async () => {
    if (sendingRef.current || isLoading) return;
    const pendente = validarRevisaoPendenteVigente();
    if (!pendente) return;

    let pedidoExterno;
    try {
      pedidoExterno = construirPedidoExternoAgentesRevisado(pendente.rascunho);
    } catch (err) {
      setError(err?.message || 'Confirme a revisão antes de enviar ao agente.');
      return;
    }

    const { origem, destinoOrigem, historicoBase, persistAllowedBase, rascunho } = pendente;
    const updatedLocalHistory =
      !rascunho.ehRetry && typeof rascunho.perguntaOriginal === 'string'
        ? [...historicoBase, { role: 'user', content: rascunho.perguntaOriginal }]
        : historicoBase;

    sendingRef.current = true;
    revisaoPendenteRef.current = null;
    setRevisaoPendente(null);
    abortarEnvioPendente();
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    abortControllerRef.current = controller;

    const requestVersion = versionRef.current + 1;
    versionRef.current = requestVersion;
    const requestKey = origem.storageKey;

    setIsLoading(true);
    setError(null);

    try {
      const aiHeaders = await obterHeadersAutenticadosIA({
        signal: controller?.signal,
        contaEsperada: origem.conta,
      });
      const statusPosHeaders = verificarOrigemOperacao(origem, requestVersion, controller);
      if (statusPosHeaders === 'sessao_trocada') {
        invalidarSessaoObsoleta();
        return;
      }
      if (statusPosHeaders !== 'ok') return;

      const provedorEfetivo = normalizarProvedorDestino(aiHeaders?.['x-user-ai-provider']);
      const provedorPosHeaders = obterProvedorDestinoLocal();
      const provedorCapturado = destinoOrigem?.provedor || null;
      const provedorDivergente =
        !provedorCapturado ||
        !provedorEfetivo ||
        !provedorPosHeaders ||
        provedorEfetivo !== provedorCapturado ||
        provedorPosHeaders !== provedorCapturado;
      if (provedorDivergente) {
        invalidarRevisaoPorProvedor(
          'O provedor de IA mudou ou ficou indisponível durante a validação das credenciais. Prepare e confirme uma nova revisão antes de enviar.'
        );
        return;
      }

      setConversation((anterior) =>
        anterior.key === requestKey
          ? { ...anterior, messages: updatedLocalHistory }
          : anterior
      );
      if (persistAllowedBase) {
        persistirHistorico(origem, updatedLocalHistory, requestVersion);
      }

      const res = await fetch('/api/agentes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...aiHeaders,
        },
        body: JSON.stringify(pedidoExterno),
        signal: controller?.signal,
      });

      const statusPosFetch = verificarOrigemOperacao(origem, requestVersion, controller);
      if (statusPosFetch === 'sessao_trocada') {
        invalidarSessaoObsoleta();
        return;
      }
      if (statusPosFetch !== 'ok') return;

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      const statusPosJson = verificarOrigemOperacao(origem, requestVersion, controller);
      if (statusPosJson === 'sessao_trocada') {
        invalidarSessaoObsoleta();
        return;
      }
      if (statusPosJson !== 'ok') return;

      if (!res.ok) {
        throw new Error(
          data?.message || data?.error || 'Erro ao chamar o agente pedagógico.'
        );
      }

      const resposta = data?.choices?.[0]?.message?.content;
      const assistantContent =
        typeof resposta === 'string' && resposta.trim()
          ? resposta
          : 'Sem resposta do agente.';
      const conversaComResposta = [
        ...updatedLocalHistory,
        { role: 'assistant', content: assistantContent },
      ];

      setConversation((anterior) =>
        anterior.key === requestKey
          ? { ...anterior, messages: conversaComResposta }
          : anterior
      );
      if (persistAllowedBase) {
        persistirHistorico(origem, conversaComResposta, requestVersion);
      }
    } catch (err) {
      if (
        err?.name === 'AbortError' ||
        controller?.signal?.aborted ||
        !mountedRef.current ||
        versionRef.current !== requestVersion ||
        loadedKeyRef.current !== requestKey
      ) {
        return;
      }
      const contaErro = normalizarContaCanonicaHistorico(obterContaAtualIA());
      if (err?.code === 'AI_ACCOUNT_CHANGED' || !contaErro || contaErro !== origem.conta) {
        invalidarSessaoObsoleta();
        return;
      }
      setError(err?.message || 'Erro ao chamar o agente pedagógico.');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      if (
        mountedRef.current &&
        versionRef.current === requestVersion &&
        loadedKeyRef.current === requestKey
      ) {
        sendingRef.current = false;
        setIsLoading(false);
      }
    }
  }, [
    abortarEnvioPendente,
    invalidarRevisaoPorProvedor,
    invalidarSessaoObsoleta,
    isLoading,
    persistirHistorico,
    validarRevisaoPendenteVigente,
    verificarOrigemOperacao,
  ]);

  /**
   * Limpa exclusivamente a chave principal v2 do agente na conta ativa.
   * Backups e chaves globais legadas permanecem intactos.
   */
  const clearHistory = useCallback(() => {
    const origem = validarContextoAcao();
    if (!origem) return;

    versionRef.current += 1;
    sendingRef.current = false;
    revisaoPendenteRef.current = null;
    abortarEnvioPendente();
    setRevisaoPendente(null);
    setIsLoading(false);
    setError(null);
    setStorageNotice((anterior) =>
      anterior?.type === 'recovery' ? null : anterior
    );
    setConversation((anterior) =>
      anterior.key === origem.storageKey
        ? { ...anterior, messages: [], persistAllowed: true }
        : anterior
    );

    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(origem.storageKey);
      } catch {
        setStorageNotice(AVISO_ARMAZENAMENTO);
      }
    }
  }, [abortarEnvioPendente, validarContextoAcao]);

  const dismissStorageNotice = useCallback(() => {
    setStorageNotice(null);
  }, []);

  const validarSessaoAtiva = useCallback(() => {
    const origem = loadedContextRef.current;
    if (!mountedRef.current || !origem || loadedKeyRef.current !== origem.storageKey) {
      return false;
    }
    const contaAgora = normalizarContaCanonicaHistorico(obterContaAtualIA());
    return Boolean(contaAgora && contaAgora === origem.conta);
  }, []);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    retryLastMessage,
    clearHistory,
    storageNotice,
    dismissStorageNotice,
    hasValidSession,
    accountKey,
    validarSessaoAtiva,
    pendingReview: revisaoPendente?.rascunho || null,
    atualizarMensagemRevisao,
    alternarConfirmacaoRevisao,
    cancelarRevisao,
    confirmarEnvioRevisado,
  };
}
