const prefixo = 'rotina_docente_ai_revisao_v1:';
export const chaveRevisaoIA = conta => prefixo + encodeURIComponent(conta);
export function obterRevisaoIA(conta) {
  try { return typeof window !== 'undefined' ? window.localStorage.getItem(chaveRevisaoIA(conta)) : null; }
  catch { return null; }
}
export function revogarConexaoIA(conta) {
  try {
    if (!conta || typeof window === 'undefined') return null;
    const revisao = globalThis.crypto.randomUUID();
    window.localStorage.setItem(chaveRevisaoIA(conta), revisao);
    return revisao;
  } catch {
    // Quota/read-only parcial: ausência também invalida todas as cópias versionadas.
    try { window.localStorage.removeItem(chaveRevisaoIA(conta)); } catch { /* Leituras bloqueadas já falham fechadas no repositório. */ }
    return obterRevisaoIA(conta) ? false : null;
  }
}
export function garantirRevisaoIA(conta) { return obterRevisaoIA(conta) || revogarConexaoIA(conta); }
