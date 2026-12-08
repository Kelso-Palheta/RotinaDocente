function lerHeaderCaseInsensitive(headers, nome) {
  if (!headers || typeof headers !== 'object') return '';
  if (typeof headers.get === 'function') {
    const val = headers.get(nome);
    return typeof val === 'string' ? val.trim() : '';
  }
  const alvo = nome.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === alvo && typeof v === 'string') {
      return v.trim();
    }
  }
  return '';
}

function criarErroComposicao(mensagem, code) {
  const err = new Error(mensagem);
  err.code = code;
  return err;
}

/**
 * Compõe headers para extração OCR com segurança:
 * - Se headers explícitos forem informados SEM x-user-ai-key (ex.: `{ headers: {} }` no Studio),
 *   retorna `{}` sem acionar sessão/IA nem ler chave salva.
 * - Se headers explícitos trouxerem x-user-ai-key, exige sessão ativa verificada via
 *   `obterAutenticados`, descarta qualquer Authorization/emissor externo e comprova que
 *   a chave pertence à conta docente ativa.
 */
export async function comporHeadersOCRSeguro(
  headersExplicitos,
  { signal, contaEsperada, obterAutenticados } = {}
) {
  if (typeof obterAutenticados !== 'function') {
    throw criarErroComposicao(
      'Sessão docente inválida ou indisponível para extração por IA.',
      'AI_AUTH_REQUIRED'
    );
  }

  if (headersExplicitos !== undefined) {
    if (!headersExplicitos || typeof headersExplicitos !== 'object') {
      return {};
    }
    const versaoExplicita=lerHeaderCaseInsensitive(headersExplicitos,'x-user-ai-vault-version');
    if(versaoExplicita) {
      if(lerHeaderCaseInsensitive(headersExplicitos,'x-user-ai-key'))throw criarErroComposicao('Conexão de IA inválida.','AI_KEY_MISMATCH');
      const atuais=await obterAutenticados({signal,contaEsperada});
      if(!lerHeaderCaseInsensitive(atuais,'authorization')||!lerHeaderCaseInsensitive(atuais,'x-user-ai-auth-provider'))throw criarErroComposicao('Sessão docente inválida.','AI_AUTH_REQUIRED');
      if(lerHeaderCaseInsensitive(atuais,'x-user-ai-key')||lerHeaderCaseInsensitive(atuais,'x-user-ai-vault-version')!==versaoExplicita)throw criarErroComposicao('A conexão salva de IA mudou. Atualize e tente novamente.','AI_KEY_MISMATCH');
      return {...atuais};
    }
    const chaveExplicita = lerHeaderCaseInsensitive(headersExplicitos, 'x-user-ai-key');
    if (!chaveExplicita) {
      return {};
    }

    const providerExplicito = lerHeaderCaseInsensitive(headersExplicitos, 'x-user-ai-provider');
    const modelExplicito = lerHeaderCaseInsensitive(headersExplicitos, 'x-user-ai-model');

    const sessaoHeaders = await obterAutenticados({ signal, contaEsperada });
    const authorization = lerHeaderCaseInsensitive(sessaoHeaders, 'authorization');
    const authProvider = lerHeaderCaseInsensitive(sessaoHeaders, 'x-user-ai-auth-provider');
    const chaveSessao = lerHeaderCaseInsensitive(sessaoHeaders, 'x-user-ai-key');
    const providerSessao = lerHeaderCaseInsensitive(sessaoHeaders, 'x-user-ai-provider');
    const modelSessao = lerHeaderCaseInsensitive(sessaoHeaders, 'x-user-ai-model');

    if (!authorization || !authProvider) {
      throw criarErroComposicao(
        'Sessão docente inválida ou encerrada. Faça login novamente.',
        'AI_AUTH_REQUIRED'
      );
    }

    if (!chaveSessao || chaveSessao !== chaveExplicita) {
      throw criarErroComposicao(
        'A chave de IA informada não pertence à conta docente ativa.',
        'AI_KEY_MISMATCH'
      );
    }

    if (providerExplicito && providerSessao && providerExplicito !== providerSessao) {
      throw criarErroComposicao(
        'O provedor de IA informado não pertence à conta docente ativa.',
        'AI_KEY_MISMATCH'
      );
    }

    return {
      ...(providerExplicito || providerSessao
        ? { 'x-user-ai-provider': providerExplicito || providerSessao }
        : {}),
      'x-user-ai-key': chaveExplicita,
      ...(modelExplicito || modelSessao
        ? { 'x-user-ai-model': modelExplicito || modelSessao }
        : {}),
      authorization,
      'x-user-ai-auth-provider': authProvider,
    };
  }

  const sessaoHeaders = await obterAutenticados({ signal, contaEsperada });
  const authorization = lerHeaderCaseInsensitive(sessaoHeaders, 'authorization');
  const authProvider = lerHeaderCaseInsensitive(sessaoHeaders, 'x-user-ai-auth-provider');
  if (!authorization || !authProvider) {
    throw criarErroComposicao(
      'Sessão docente inválida ou encerrada. Faça login novamente.',
      'AI_AUTH_REQUIRED'
    );
  }
  return { ...sessaoHeaders };
}
