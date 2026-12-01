/** Conta requisições HTTP, inclusive tentativas; nunca captura chaves ou conteúdo. */
export function registrarChamadaIA() {
  try {
    globalThis[Symbol.for(typeof window === 'undefined' ? 'rotinadocente.consumo.servidor' : 'rotinadocente.consumo.cliente')]?.({
      modulo: 'ia',
      chamadasIA: 1
    });
  } catch {}
}
export function fetchComConsumoIA(...args) {
  registrarChamadaIA();
  return globalThis.fetch(...args);
}
