import { janelaCota, moduloSeguro, MODULOS_CONSUMO } from '@/dominio/consumo/metricas';
const PREFIXO = 'rd_consumo_cliente_v1:';
const CAMPOS = ['leituras', 'gravacoes', 'exclusoes', 'falhas', 'chamadasIA'];
function limpar(dados, dia) {
  const saida = {
    dia,
    modulos: {}
  };
  if (dados?.dia !== dia || !dados.modulos || Array.isArray(dados.modulos)) return saida;
  for (const m of MODULOS_CONSUMO) {
    const r = dados.modulos[m];
    if (!r || typeof r !== 'object') continue;
    saida.modulos[m] = {};
    for (const k of CAMPOS) if (Number.isSafeInteger(r[k]) && r[k] >= 0) saida.modulos[m][k] = r[k];
  }
  return saida;
}
export function registrarLocal(uid, evento, storage) {
  try {
    if (!uid || typeof window === 'undefined' && !storage) return;
    const s = storage || window.localStorage,
      chave = PREFIXO + uid,
      dia = janelaCota(new Date()).dia;
    let dados;
    try {
      dados = JSON.parse(s.getItem(chave) || 'null');
    } catch {}
    const atual = limpar(dados, dia),
      modulo = moduloSeguro(evento.modulo),
      r = atual.modulos[modulo] || {};
    for (const k of CAMPOS) if (Number.isSafeInteger(evento[k]) && evento[k] >= 0 && Number.isSafeInteger((r[k] || 0) + evento[k])) r[k] = (r[k] || 0) + evento[k];
    atual.modulos[modulo] = r;
    s.setItem(chave, JSON.stringify(atual));
  } catch {/* Contagem local não pode impedir operações. */}
}
export function resumoLocal(uid, storage) {
  try {
    if (!uid) return null;
    const s = storage || window.localStorage,
      r = JSON.parse(s.getItem(PREFIXO + uid) || 'null'),
      dia = janelaCota(new Date()).dia;
    return r?.dia === dia ? limpar(r, dia) : null;
  } catch {
    return null;
  }
}
