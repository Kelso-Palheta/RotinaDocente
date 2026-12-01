/**
 * Domínio puro de isolamento por conta para histórico local dos Agentes Pedagógicos.
 * RN-15: chaves versionadas v2 por identidade canônica (firebase:<uid> | django:<id>) e agente.
 * Nunca utiliza fallback global nem registra tokens/chaves de IA nos identificadores.
 */

export const AGENTES_VALIDOS_HISTORICO = Object.freeze(['ensino-medio', 'fundamental-2']);
export const PROVEDORES_CONTA_HISTORICO = Object.freeze(['firebase', 'django']);
export const PREFIXO_HISTORICO_CONTA_V2 = 'agente_history_v2:';
export const PREFIXO_BACKUP_CONTA_V2 = 'agente_history_backup_v2:';

const REGEX_ESPACO_OU_CONTROLE = /\s|[\u0000-\u001f\u007f]/;

/**
 * Valida se `agentId` pertence aos segmentos pedagógicos suportados.
 * @param {unknown} agentId
 * @returns {string|null}
 */
export function validarAgentIdHistorico(agentId) {
  if (typeof agentId !== 'string') return null;
  return AGENTES_VALIDOS_HISTORICO.includes(agentId) ? agentId : null;
}

/**
 * Normaliza e valida uma identidade canônica docente (`firebase:<uid>` ou `django:<id>`).
 * @param {unknown} conta
 * @returns {string|null}
 */
export function normalizarContaCanonicaHistorico(conta) {
  if (typeof conta !== 'string' || !conta || REGEX_ESPACO_OU_CONTROLE.test(conta)) {
    return null;
  }

  const separador = conta.indexOf(':');
  if (separador <= 0) return null;

  const provedor = conta.slice(0, separador);
  const identificador = conta.slice(separador + 1);

  if (!PROVEDORES_CONTA_HISTORICO.includes(provedor) || !identificador) {
    return null;
  }

  return `${provedor}:${identificador}`;
}

function construirChaveComPrefixo(prefixo, conta, agentId) {
  const contaCanonica = normalizarContaCanonicaHistorico(conta);
  const agenteValido = validarAgentIdHistorico(agentId);
  if (!contaCanonica || !agenteValido) return null;
  return `${prefixo}${encodeURIComponent(contaCanonica)}:${agenteValido}`;
}

/**
 * Constrói a chave versionada de histórico do agente para a conta ativa.
 * @param {unknown} conta
 * @param {unknown} agentId
 * @returns {string|null}
 */
export function construirChaveHistoricoAgente(conta, agentId) {
  return construirChaveComPrefixo(PREFIXO_HISTORICO_CONTA_V2, conta, agentId);
}

/**
 * Constrói a chave versionada de backup de corrupção do agente para a conta ativa.
 * @param {unknown} conta
 * @param {unknown} agentId
 * @returns {string|null}
 */
export function construirChaveBackupHistoricoAgente(conta, agentId) {
  return construirChaveComPrefixo(PREFIXO_BACKUP_CONTA_V2, conta, agentId);
}

/**
 * Constrói um contexto imutável com conta canônica, agente e chaves v2.
 * Retorna `null` sem sessão válida ou agente inválido (sem fallback global).
 * @param {unknown} conta
 * @param {unknown} agentId
 * @returns {Readonly<{conta: string, agentId: string, storageKey: string, backupKey: string}>|null}
 */
export function construirContextoHistoricoAgente(conta, agentId) {
  const contaCanonica = normalizarContaCanonicaHistorico(conta);
  const agenteValido = validarAgentIdHistorico(agentId);
  if (!contaCanonica || !agenteValido) return null;

  const contaCodificada = encodeURIComponent(contaCanonica);
  return Object.freeze({
    conta: contaCanonica,
    agentId: agenteValido,
    storageKey: `${PREFIXO_HISTORICO_CONTA_V2}${contaCodificada}:${agenteValido}`,
    backupKey: `${PREFIXO_BACKUP_CONTA_V2}${contaCodificada}:${agenteValido}`,
  });
}
