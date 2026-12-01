import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';

const als = new AsyncLocalStorage();

const TIPOS_ATOR = new Set(['professor', 'aluno', 'admin', 'sistema']);
const ORIGENS = new Set(['sessao_firebase', 'sessao_aluno', 'sem_contexto']);

export const IDENTIDADE_NAO_ATRIBUIDA = Object.freeze({
  atorUid: 'sistema_nao_atribuido',
  tipoAtor: 'sistema',
  responsavelUid: null,
  origem: 'sem_contexto',
});

function limparId(valor) {
  const texto = String(valor ?? '').trim();
  if (!texto || !/^[A-Za-z0-9_:-]{1,128}$/.test(texto)) return null;
  return texto;
}

/**
 * Gera identificador opaco irreversível para aluno sem Firebase UID, nunca expondo loginKey ou PII.
 */
export function gerarAtorOpacoAluno(loginKey) {
  const limpo = String(loginKey ?? '').trim();
  if (!limpo) return 'sistema_nao_atribuido';
  const digest = createHash('sha256')
    .update(`rotinadocente:consumo:aluno:v1:${limpo}`)
    .digest('hex')
    .slice(0, 20);
  return `alu_${digest}`;
}

export function normalizarIdentidadeConsumo(identidade) {
  if (!identidade || typeof identidade !== 'object') return IDENTIDADE_NAO_ATRIBUIDA;
  const atorUid = limparId(identidade.atorUid);
  if (!atorUid) return IDENTIDADE_NAO_ATRIBUIDA;
  const tipoAtor = TIPOS_ATOR.has(identidade.tipoAtor) ? identidade.tipoAtor : 'sistema';
  const responsavelUid = limparId(identidade.responsavelUid);
  const origem = ORIGENS.has(identidade.origem) ? identidade.origem : 'sem_contexto';
  return Object.freeze({
    atorUid,
    tipoAtor,
    responsavelUid,
    origem,
  });
}

export function derivarIdentidadeAtor(ator) {
  if (ator?.tipo === 'professor') {
    const uid = limparId(ator.uid);
    if (!uid) return IDENTIDADE_NAO_ATRIBUIDA;
    return normalizarIdentidadeConsumo({
      atorUid: uid,
      tipoAtor: 'professor',
      responsavelUid: uid,
      origem: 'sessao_firebase',
    });
  }
  if (ator?.tipo === 'aluno' && ator.loginKey) {
    return normalizarIdentidadeConsumo({
      atorUid: gerarAtorOpacoAluno(ator.loginKey),
      tipoAtor: 'aluno',
      responsavelUid: limparId(ator.professorUid),
      origem: 'sessao_aluno',
    });
  }
  return IDENTIDADE_NAO_ATRIBUIDA;
}

export function executarComContextoConsumo(identidade, fn) {
  const normalizada = normalizarIdentidadeConsumo(identidade);
  const store = {
    identidade: normalizada,
    fixado: normalizada.responsavelUid !== null,
  };
  return als.run(store, fn);
}

/**
 * Executa uma suboperação com responsável imutável, sem contaminar o contexto externo nem callbacks já criados.
 */
export function executarComResponsavelConsumo(professorUid, fn) {
  const atual = obterContextoConsumo();
  if (atual.tipoAtor !== 'aluno') return fn();
  const limpo = limparId(professorUid);
  if (!limpo) return fn();
  return executarComContextoConsumo({
    ...atual,
    responsavelUid: limpo,
  }, fn);
}

/**
 * Garante escopo neutro (responsavelUid: null) durante pré-autorizações de aluno, sem herdar vínculo anterior.
 */
export function executarSemResponsavelAluno(fn) {
  const atual = obterContextoConsumo();
  if (atual.tipoAtor !== 'aluno' || atual.responsavelUid === null) return fn();
  return executarComContextoConsumo({
    ...atual,
    responsavelUid: null,
  }, fn);
}

/**
 * Vincula o responsável autorizado no escopo atual quando ainda neutro, ou cria novo escopo imutável via enterWith.
 */
export function atualizarResponsavelConsumo(professorUid) {
  const store = als.getStore();
  if (!store || store.identidade?.tipoAtor !== 'aluno') return;
  const limpo = limparId(professorUid);
  if (!limpo || store.identidade.responsavelUid === limpo) return;
  const nova = Object.freeze({
    ...store.identidade,
    responsavelUid: limpo,
  });
  if (store.identidade.responsavelUid === null && !store.fixado) {
    store.identidade = nova;
    store.fixado = true;
    return;
  }
  als.enterWith({ identidade: nova, fixado: true });
}

export function obterContextoConsumo() {
  return als.getStore()?.identidade || IDENTIDADE_NAO_ATRIBUIDA;
}
