export function cabecalhosConfiguracaoIA(config) {
  if(!config?.isValid?.())return {};
  if(config.mode==='cofre')return {'x-user-ai-vault-version':config.version,'x-user-ai-provider':config.provider,'x-user-ai-model':config.model};
  return {'x-user-ai-provider':config.provider,'x-user-ai-key':config.apiKey,'x-user-ai-model':config.model};
}
export function possuiCredencialIA(headers) {
  const ler=n=>typeof headers?.get==='function'?headers.get(n):headers?.[n];
  return Boolean(ler('x-user-ai-key')||ler('x-user-ai-vault-version'))&&!Boolean(ler('x-user-ai-key')&&ler('x-user-ai-vault-version'));
}
export function mesmaConfiguracaoIA(a,b) {
  return a?.isValid?.()&&b?.isValid?.()&&a.mode===b.mode&&a.version===b.version&&a.apiKey===b.apiKey&&a.provider===b.provider&&a.model===b.model;
}
