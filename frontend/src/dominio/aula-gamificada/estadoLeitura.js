// EstadoLeitura domain module for Aula Gamificada
// Implements materialized read projections with O(1) polling.

/** Schema version for leitura projections */
export const SCHEMA_VERSAO_LEITURA = 1;
/** Maximum allowed byte size per projection document (850 KB) */
export const LIMITE_BYTES_DOC_PROJECAO = 850 * 1024; // 850 KB in bytes

/**
 * Calculate the UTF-8 byte size of a JavaScript object when serialized to JSON.
 * @param {object} obj - The object to size.
 * @returns {number} Byte length of JSON string.
 */
export function calcularTamanhoBytesDoc(obj) {
  const json = JSON.stringify(obj);
  // Encode to UTF-8 and count bytes
  return new TextEncoder().encode(json).length;
}

/**
 * Validate that each projection document respects the size budget.
 * Throws an Error if any document exceeds LIMITE_BYTES_DOC_PROJECAO.
 * @param {Array<object>} docs - Array of projection documents.
 */
export function validarOrcamentoTamanhoProjecoes(docs) {
  for (const doc of docs) {
    const size = calcularTamanhoBytesDoc(doc);
    if (size > LIMITE_BYTES_DOC_PROJECAO) {
      throw new Error(
        `Projection document exceeds size limit (${size} > ${LIMITE_BYTES_DOC_PROJECAO} bytes)`
      );
    }
  }
}

/**
 * Build the complete leitura state from individual projection parts.
 * @param {object} params - Projection parts.
 * @param {object} params.agregado - Aggregated state (students).
 * @param {object} params.publica - Public view state.
 * @param {object} params.docente - Teacher view state.
 * @returns {object} Full leitura state.
 */
export function construirEstadoLeituraCompleto({ agregado, publica, docente }) {
  return {
    schemaVersaoLeitura: SCHEMA_VERSAO_LEITURA,
    agregado,
    publica,
    docente,
  };
}

/**
 * Apply a student entry (e.g., a response) to the aggregated projection.
 * @param {object} agregado - Current aggregated state.
 * @param {object} entrada - New entry data.
 * @returns {object} Updated aggregated state.
 */
export function aplicarEntradaNoAgregado(agregado, entrada) {
  // Simple shallow merge – real implementation may need conflict resolution.
  return { ...agregado, ...entrada };
}

/**
 * Apply a teacher's answer to the aggregated projection.
 * @param {object} agregado - Current aggregated state.
 * @param {object} resposta - Teacher's answer data.
 * @returns {object} Updated aggregated state.
 */
export function aplicarRespostaNoAgregado(agregado, resposta) {
  // Merge answer data into aggregated state.
  return { ...agregado, ...resposta };
}

/**
 * Verify coherence between the stored leitura state and the current sala revision.
 * Throws an Error if incoherent.
 * @param {object} estadoLeitura - Stored leitura state.
 * @param {number|string} salaRevision - Current revision identifier of the room.
 */
export function verificarCoerenciaEstadoLeitura(estadoLeitura, salaRevision) {
  if (estadoLeitura?.controleRevision !== salaRevision) {
    throw new Error('Leitura state out of sync with sala revision');
  }
}

/**
 * Compose the teacher view projection from the aggregated state.
 * @param {object} agregado - Aggregated state.
 * @returns {object} Teacher view projection.
 */
export function comporEstadoDocente(agregado) {
  // Placeholder – copy of aggregated state for now.
  return { ...agregado };
}

/**
 * Compose the student view projection from the aggregated state.
 * @param {object} agregado - Aggregated state.
 * @returns {object} Student view projection.
 */
export function comporEstadoAluno(agregado) {
  // Placeholder – copy of aggregated state for now.
  return { ...agregado };
}

/**
 * Exported module interface.
 */
export default {
  SCHEMA_VERSAO_LEITURA,
  LIMITE_BYTES_DOC_PROJECAO,
  calcularTamanhoBytesDoc,
  validarOrcamentoTamanhoProjecoes,
  construirEstadoLeituraCompleto,
  aplicarEntradaNoAgregado,
  aplicarRespostaNoAgregado,
  verificarCoerenciaEstadoLeitura,
  comporEstadoDocente,
  comporEstadoAluno,
};
