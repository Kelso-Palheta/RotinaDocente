import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import { obterContaAtualIA, obterDetalhesSessaoIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { comporHeadersOCRSeguro } from '@/infraestrutura/ai/comporHeadersOCR';
import { auth } from '@/lib/firebase';
import { api } from '@/lib/api-client';

const repo = new AIConfigContaRepository();

function criarErroAbortoIA() {
  const err = new Error('Operação de IA cancelada.');
  err.name = 'AbortError';
  err.code = 'AI_REQUEST_ABORTED';
  return err;
}

function criarErroSessaoIA(mensagem, code = 'AI_AUTH_REQUIRED') {
  const err = new Error(mensagem);
  err.code = code;
  return err;
}

function criarErroChaveIA() {
  const err = new Error(
    'AI_KEY_REQUIRED: Você precisa conectar sua chave de IA para utilizar este recurso.'
  );
  err.code = 'AI_KEY_REQUIRED';
  return err;
}

function contaCorrespondeEsperada(contaAtual, contaEsperada, tipoSessao) {
  if (!contaEsperada) return true;
  const esperada = String(contaEsperada).trim();
  if (!esperada) return false;
  if (esperada.includes(':')) {
    return contaAtual === esperada;
  }
  return contaAtual === `${tipoSessao}:${esperada}`;
}

function sessaoConsistenteComConta(conta, sessao) {
  if (!conta || !sessao || (sessao.tipo !== 'firebase' && sessao.tipo !== 'django')) {
    return false;
  }
  if (sessao.conta && sessao.conta !== conta) {
    return false;
  }
  if (!sessao.conta && sessao.uid && `${sessao.tipo}:${sessao.uid}` !== conta) {
    return false;
  }
  return true;
}

/** Leitura síncrona exclusiva da conta ativa verificada pelo contexto (apenas exibição/UI). Nunca importa chave global. */
export function getClientAIHeaders() {
  const uid = obterContaAtualIA();
  const config = uid ? repo.carregarLocal(uid) : null;
  if (!config?.isValid()) return {};
  return {
    'x-user-ai-provider': config.provider,
    'x-user-ai-key': config.apiKey,
    'x-user-ai-model': config.model,
  };
}

export function hasUserAIKey() {
  return Boolean(getClientAIHeaders()['x-user-ai-key']);
}

/**
 * Obtém headers atômicos (BYOK + Autenticação Docente) em modo estritamente fail-closed.
 * Troca de conta, ausência de sessão, cancelamento ou falha de token interrompem a operação
 * com erro controlado e zero retorno de chave anterior.
 */
export async function obterHeadersAutenticadosIA({
  signal,
  contaEsperada,
  permitirSemChave = false,
} = {}) {
  if (signal?.aborted) {
    throw criarErroAbortoIA();
  }

  const contaInicial = obterContaAtualIA();
  const sessaoInicial = obterDetalhesSessaoIA();

  if (!sessaoConsistenteComConta(contaInicial, sessaoInicial)) {
    throw criarErroSessaoIA(
      'Sessão docente inválida ou encerrada. Faça login novamente antes de usar recursos de IA.'
    );
  }

  if (!contaCorrespondeEsperada(contaInicial, contaEsperada, sessaoInicial.tipo)) {
    throw criarErroSessaoIA(
      'A conta docente ativa mudou. Repita a operação na sessão atual.',
      'AI_ACCOUNT_CHANGED'
    );
  }

  const configInicial = repo.carregarLocal(contaInicial);
  if (!permitirSemChave && !configInicial?.isValid()) {
    throw criarErroChaveIA();
  }

  let token = null;
  const providerAuth = sessaoInicial.tipo;

  if (providerAuth === 'firebase') {
    const currentUser = auth?.currentUser;
    if (!currentUser || (sessaoInicial.uid && currentUser.uid !== sessaoInicial.uid)) {
      throw criarErroSessaoIA('Sessão Firebase inválida ou encerrada. Faça login novamente.');
    }
    try {
      token = await currentUser.getIdToken(false);
    } catch {
      throw criarErroSessaoIA('Não foi possível validar sua sessão docente. Faça login novamente.');
    }
  } else if (providerAuth === 'django') {
    const tokens = api.getTokens();
    const accessAtual = tokens?.access || null;
    if (!accessAtual || (sessaoInicial.access && accessAtual !== sessaoInicial.access)) {
      throw criarErroSessaoIA('Sessão docente inválida ou expirada. Faça login novamente.');
    }
    token = accessAtual;
  }

  if (signal?.aborted) {
    throw criarErroAbortoIA();
  }

  const tokenLimpo = typeof token === 'string' ? token.trim() : '';
  if (!tokenLimpo || /\s/.test(tokenLimpo)) {
    throw criarErroSessaoIA('Sessão docente inválida ou expirada. Faça login novamente.');
  }

  const contaFinal = obterContaAtualIA();
  const sessaoFinal = obterDetalhesSessaoIA();

  if (
    contaFinal !== contaInicial ||
    !sessaoConsistenteComConta(contaFinal, sessaoFinal) ||
    sessaoFinal.tipo !== providerAuth ||
    !contaCorrespondeEsperada(contaFinal, contaEsperada, sessaoFinal.tipo)
  ) {
    throw criarErroSessaoIA(
      'A conta docente mudou durante a verificação de sessão. Nenhum pedido foi enviado.',
      'AI_ACCOUNT_CHANGED'
    );
  }

  if (providerAuth === 'firebase') {
    const currentUserFinal = auth?.currentUser;
    if (!currentUserFinal || (sessaoInicial.uid && currentUserFinal.uid !== sessaoInicial.uid)) {
      throw criarErroSessaoIA(
        'A conta docente mudou durante a verificação de sessão. Nenhum pedido foi enviado.',
        'AI_ACCOUNT_CHANGED'
      );
    }
  } else {
    const accessFinal = api.getTokens()?.access || null;
    if (accessFinal !== tokenLimpo) {
      throw criarErroSessaoIA(
        'A sessão docente mudou durante a verificação. Nenhum pedido foi enviado.',
        'AI_ACCOUNT_CHANGED'
      );
    }
  }

  const configFinal = repo.carregarLocal(contaFinal);
  if (!permitirSemChave) {
    if (
      !configFinal?.isValid() ||
      configFinal.apiKey !== configInicial.apiKey ||
      configFinal.provider !== configInicial.provider ||
      configFinal.model !== configInicial.model
    ) {
      throw criarErroSessaoIA(
        'A configuração de chave de IA mudou durante a operação. Tente novamente.',
        'AI_KEY_CHANGED'
      );
    }
    return {
      'x-user-ai-provider': configFinal.provider,
      'x-user-ai-key': configFinal.apiKey,
      'x-user-ai-model': configFinal.model,
      authorization: `Bearer ${tokenLimpo}`,
      'x-user-ai-auth-provider': providerAuth,
    };
  }

  if (configFinal?.isValid()) {
    return {
      'x-user-ai-provider': configFinal.provider,
      'x-user-ai-key': configFinal.apiKey,
      'x-user-ai-model': configFinal.model,
      authorization: `Bearer ${tokenLimpo}`,
      'x-user-ai-auth-provider': providerAuth,
    };
  }

  return {
    authorization: `Bearer ${tokenLimpo}`,
    'x-user-ai-auth-provider': providerAuth,
  };
}

export async function comporHeadersOCR(headersExplicitos, opcoes = {}) {
  return comporHeadersOCRSeguro(headersExplicitos, {
    ...opcoes,
    obterAutenticados: obterHeadersAutenticadosIA,
  });
}
