/** Estados, limites operacionais e utilitários puros da Central de Avaliações (Fase 1). */

export const ESTADOS_APLICACAO = Object.freeze(['aberta', 'encerrada', 'arquivada']);

export const LIMITE_SECOES = 10;
export const LIMITE_PERGUNTAS = 50;
export const LIMITE_OPCOES = 20;
export const LIMITE_DESTINATARIOS = 400;
export const LIMITE_CORPO_HTTP_BYTES = 256 * 1024;
export const LIMITE_SNAPSHOT_BYTES = 200 * 1024;
export const LIMITE_TITULO = 180;
export const LIMITE_DESCRICAO = 2000;
export const LIMITE_AJUDA = 500;
export const LIMITE_ENUNCIADO = 1000;
export const LIMITE_TEXTO_CURTO = 300;
export const LIMITE_TEXTO_LONGO = 3000;
export const LIMITE_PAGINACAO_PADRAO = 20;
export const LIMITE_PAGINACAO_MAX = 50;

const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

export function falhaFormulario(status, message) {
  return Object.assign(new Error(message), { status, publica: true });
}

export function idEstavelValido(id, rotulo = 'Identificador') {
  if (
    typeof id !== 'string' ||
    id.length === 0 ||
    id.length > 128 ||
    CHAVES_PROIBIDAS.has(id) ||
    !/^[\w-]+$/.test(id)
  ) {
    throw falhaFormulario(422, `${rotulo} inválido.`);
  }
  return id;
}

export function estadoEfetivoAplicacao(aplicacao, agoraMs = Date.now()) {
  if (!aplicacao || typeof aplicacao !== 'object') return 'encerrada';
  if (aplicacao.estado === 'arquivada') return 'arquivada';
  if (aplicacao.estado === 'encerrada') return 'encerrada';
  const prazo = Number(aplicacao.prazoEmMs);
  if (Number.isFinite(prazo) && prazo <= agoraMs) return 'encerrada';
  return 'aberta';
}

export function aplicacaoEncerrada(aplicacao, agoraMs = Date.now()) {
  return estadoEfetivoAplicacao(aplicacao, agoraMs) !== 'aberta';
}

export function classificarSituacaoAluno(
  { aplicacao, destinatario, resposta, rascunho },
  agoraMs = Date.now()
) {
  const enviadoEm = destinatario?.enviadoEmMs;
  const temEnvioConfirmado =
    Boolean(resposta) ||
    (enviadoEm !== null &&
      enviadoEm !== undefined &&
      Number.isFinite(Number(enviadoEm)) &&
      Number(enviadoEm) > 0);
  if (temEnvioConfirmado) {
    return 'enviada';
  }
  if (destinatario?.revogado) return 'revogada';
  if (aplicacaoEncerrada(aplicacaoParaDestinatario(aplicacao, destinatario, agoraMs), agoraMs)) return 'encerrada';
  if (rascunho) return 'rascunho';
  return 'pendente';
}

/** Resumo docente; não concede acesso geral aos alunos. */
export function reaberturaAtiva(aplicacao, agoraMs = Date.now()) {
  return aplicacao?.estado !== 'arquivada' &&
    Number.isSafeInteger(aplicacao?.reaberturaAteEmMs) && aplicacao.reaberturaAteEmMs > agoraMs;
}

/** Exceção individual. A aplicação e seu prazo original permanecem imutáveis. */
export function aplicacaoParaDestinatario(aplicacao, destinatario, agoraMs = Date.now()) {
  const excecao = destinatario?.reabertura;
  if (!aplicacao || aplicacao.estado === 'arquivada' || destinatario?.revogado || destinatario?.enviadoEmMs ||
      !excecao || excecao.geracao !== (aplicacao.geracaoAcesso || 0) ||
      !Number.isSafeInteger(excecao.prazoEmMs) || excecao.prazoEmMs <= agoraMs) return aplicacao;
  return { ...aplicacao, estado: 'aberta', prazoOriginalEmMs: aplicacao.prazoEmMs,
    prazoEmMs: excecao.prazoEmMs, reaberta: true };
}
