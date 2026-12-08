const erros = {
  AI_VAULT_INVALID: [400, 'Configuração da conexão salva inválida.'],
  AI_VAULT_UNAUTHORIZED: [401, 'Entre novamente com sua conta docente.'],
  AI_VAULT_ORIGIN: [403, 'Origem não autorizada.'],
  AI_VAULT_TOO_LARGE: [413, 'Requisição muito grande.'],
  AI_VAULT_CONFLICT: [409, 'A conexão salva mudou. Atualize a conexão e tente novamente.'],
  AI_VAULT_UNAVAILABLE: [503, 'Cofre de IA temporariamente indisponível. Tente novamente.'],
};
/** Nunca usa a mensagem original, que pode carregar erro externo ou segredo. */
export function respostaErroCofreIA(error) {
  const codigo = typeof error?.code === 'string' && Object.hasOwn(erros, error.code) ? error.code : null;
  if (!codigo) return null;
  const [status, message] = erros[codigo];
  return Response.json({error: codigo, message}, {status, headers: {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'}});
}
