/**
 * Domínio Puro — IA-03 B3.3b2: Revisão Explícita da Cópia Textual na Importação do Calendário
 * Camada: src/dominio/calendario/
 *
 * Separa a fonte local original e a identificação de turma/professor da cópia
 * editável enviada ao provedor externo, reutilizando o algoritmo canônico/SHA-256
 * compartilhado em src/dominio/ai/revisaoConteudoIA.js sem alterar outros escopos.
 *
 * IMPORTANTE: A declaração comprova apenas correspondência ao snapshot conferido
 * pelo docente — NÃO comprova anonimato, titularidade ou consentimento legal.
 */

import {
  calcularImpressaoDigitalSnapshot,
  serializarJsonCanonico,
} from '@/dominio/ai/revisaoConteudoIA';

export const VERSAO_REVISAO_CALENDARIO = 'ia-revisao-calendario-b3.3b2-v1';
export const ESCOPO_REVISAO_CALENDARIO = 'calendario-importacao';
export const LIMITE_TEXTO_CALENDARIO = 60000;
export const LIMITE_DISCIPLINA_CALENDARIO = 200;

const REGEX_DIGEST_HEX = /^[a-f0-9]{64}$/;
const REGEX_ANO_QUATRO_DIGITOS = /^\d{4}$/;

function erroCodigo(codigo, mensagem) {
  const err = new Error(mensagem);
  err.codigo = codigo;
  return err;
}

function compararHexConstante(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function congelarProfundo(valor) {
  if (!valor || typeof valor !== 'object' || Object.isFrozen(valor)) {
    return valor;
  }
  Object.freeze(valor);
  for (const chave of Object.keys(valor)) {
    congelarProfundo(valor[chave]);
  }
  return valor;
}

export function normalizarTextoCalendario(text) {
  if (typeof text !== 'string') {
    throw erroCodigo(
      'CONTENT_REVIEW_INVALID_TEXT',
      'O texto do planejamento deve ser uma string válida.',
    );
  }
  const limpo = text.trim();
  if (!limpo) {
    throw erroCodigo(
      'CONTENT_REVIEW_EMPTY',
      'Você precisa enviar o texto do planejamento para importar.',
    );
  }
  if (limpo.length > LIMITE_TEXTO_CALENDARIO) {
    throw erroCodigo(
      'CONTENT_REVIEW_TEXT_TOO_LONG',
      `A cópia do texto excede o limite de ${LIMITE_TEXTO_CALENDARIO} caracteres. Recorte o conteúdo antes de confirmar.`,
    );
  }
  return limpo;
}

export function normalizarDisciplinaCalendario(disciplina) {
  if (disciplina === undefined || disciplina === null) {
    return 'Geral';
  }
  if (typeof disciplina !== 'string') {
    throw erroCodigo(
      'CONTENT_REVIEW_INVALID_DISCIPLINE',
      'A disciplina deve ser uma string válida.',
    );
  }
  const limpa = disciplina.trim();
  if (!limpa) {
    return 'Geral';
  }
  if (limpa.length > LIMITE_DISCIPLINA_CALENDARIO) {
    throw erroCodigo(
      'CONTENT_REVIEW_DISCIPLINE_TOO_LONG',
      `A disciplina excede o limite de ${LIMITE_DISCIPLINA_CALENDARIO} caracteres.`,
    );
  }
  return limpa;
}

export function normalizarAnoLetivoCalendario(anoLetivo) {
  if (typeof anoLetivo === 'number') {
    if (Number.isSafeInteger(anoLetivo) && anoLetivo >= 1000 && anoLetivo <= 9999) {
      return anoLetivo;
    }
    throw erroCodigo(
      'CONTENT_REVIEW_INVALID_YEAR',
      'Informe um ano letivo válido com 4 dígitos.',
    );
  }
  if (typeof anoLetivo === 'string') {
    const limpo = anoLetivo.trim();
    if (REGEX_ANO_QUATRO_DIGITOS.test(limpo)) {
      return Number(limpo);
    }
  }
  throw erroCodigo(
    'CONTENT_REVIEW_INVALID_YEAR',
    'Informe um ano letivo válido com 4 dígitos.',
  );
}

/**
 * Monta o snapshot canônico estrito `{ text, disciplina, anoLetivo }` compartilhado
 * entre frontend e POST `/api/calendario/importar`.
 */
export function montarSnapshotCanonicoCalendario(params = {}) {
  const origem = params && typeof params === 'object' && !Array.isArray(params) ? params : {};
  const text = normalizarTextoCalendario(origem.text);
  const disciplina = normalizarDisciplinaCalendario(origem.disciplina);
  const anoLetivo = normalizarAnoLetivoCalendario(origem.anoLetivo);

  return {
    versao: VERSAO_REVISAO_CALENDARIO,
    escopo: ESCOPO_REVISAO_CALENDARIO,
    campos: {
      text,
      disciplina,
      anoLetivo,
    },
  };
}

export function avaliarLimitesCopiaCalendario(estado) {
  const text = typeof estado?.copiaExterna?.text === 'string' ? estado.copiaExterna.text : '';
  const disciplina =
    typeof estado?.copiaExterna?.disciplina === 'string' ? estado.copiaExterna.disciplina : '';
  const textLimpo = text.trim();
  const discLimpa = disciplina.trim();

  const textoVazio = textLimpo.length === 0;
  const textoExcedido = textLimpo.length > LIMITE_TEXTO_CALENDARIO;
  const disciplinaExcedida = discLimpa.length > LIMITE_DISCIPLINA_CALENDARIO;

  let anoValido = false;
  try {
    normalizarAnoLetivoCalendario(estado?.copiaExterna?.anoLetivo);
    anoValido = true;
  } catch {
    anoValido = false;
  }

  const erros = [];
  if (textoVazio) {
    erros.push('Informe o texto da cópia externa antes de confirmar.');
  }
  if (textoExcedido) {
    erros.push(
      `A cópia externa tem ${textLimpo.length} caracteres (limite: ${LIMITE_TEXTO_CALENDARIO}). Recorte o texto manualmente; a fonte original permanece preservada.`,
    );
  }
  if (disciplinaExcedida) {
    erros.push(
      `A disciplina tem ${discLimpa.length} caracteres (limite: ${LIMITE_DISCIPLINA_CALENDARIO}).`,
    );
  }
  if (!anoValido) {
    erros.push('Ano letivo de 4 dígitos inválido para o destino selecionado.');
  }

  return {
    ok: !textoVazio && !textoExcedido && !disciplinaExcedida && anoValido,
    textoContagem: textLimpo.length,
    textoContagemBruta: text.length,
    textoVazio,
    textoExcedido,
    disciplinaContagem: discLimpa.length,
    disciplinaExcedida,
    anoValido,
    erros,
  };
}

/**
 * Abre o rascunho de revisão em memória preservando texto longo na cópia para recorte manual,
 * sem truncamento silencioso e com confirmação inicialmente desmarcada.
 */
export function criarRascunhoRevisaoCalendario({
  text = '',
  disciplina = 'Geral',
  anoLetivo,
  assinaturaContextoBase = '',
  versaoFonte = 1,
  possuiFonteArquivo = false,
} = {}) {
  if (typeof text !== 'string') {
    throw erroCodigo('CONTENT_REVIEW_INVALID_TEXT', 'Texto de planejamento inválido.');
  }
  const anoCanonico = normalizarAnoLetivoCalendario(anoLetivo);
  const discInicial =
    disciplina === undefined || disciplina === null
      ? 'Geral'
      : typeof disciplina === 'string'
        ? disciplina.trim() || 'Geral'
        : (() => {
            throw erroCodigo(
              'CONTENT_REVIEW_INVALID_DISCIPLINE',
              'A disciplina deve ser uma string válida.',
            );
          })();

  return congelarProfundo({
    versao: VERSAO_REVISAO_CALENDARIO,
    escopo: ESCOPO_REVISAO_CALENDARIO,
    confirmado: false,
    assinaturaContextoBase: String(assinaturaContextoBase || ''),
    versaoFonte: Number(versaoFonte) || 1,
    possuiFonteArquivo: Boolean(possuiFonteArquivo),
    copiaExterna: {
      text,
      disciplina: discInicial,
      anoLetivo: anoCanonico,
    },
  });
}

export function atualizarCampoCopiaCalendario(estado, campo, valor) {
  if (!estado || typeof estado !== 'object' || estado.escopo !== ESCOPO_REVISAO_CALENDARIO) {
    return estado;
  }
  if (campo !== 'text' && campo !== 'disciplina') {
    return estado;
  }
  const novoValor = typeof valor === 'string' ? valor : '';
  return congelarProfundo({
    ...estado,
    confirmado: false,
    copiaExterna: {
      ...estado.copiaExterna,
      [campo]: novoValor,
    },
  });
}

export function definirConfirmacaoCalendario(estado, confirmado) {
  if (!estado || typeof estado !== 'object' || estado.escopo !== ESCOPO_REVISAO_CALENDARIO) {
    return estado;
  }
  const limites = avaliarLimitesCopiaCalendario(estado);
  return congelarProfundo({
    ...estado,
    confirmado: Boolean(confirmado) && limites.ok,
  });
}

/**
 * Projeta EXCLUSIVAMENTE os campos revisados e a declaração de revisão (lista fechada).
 * Identidade de turma, professor, nome de arquivo e fonte original nunca são incluídos.
 */
export function construirPedidoExternoCalendarioRevisado(estado) {
  if (!estado || estado.escopo !== ESCOPO_REVISAO_CALENDARIO || estado.confirmado !== true) {
    throw erroCodigo(
      'CONTENT_REVIEW_UNCONFIRMED',
      'Confirme a revisão da cópia textual antes de enviar para organização com IA.',
    );
  }

  const snapshot = montarSnapshotCanonicoCalendario({
    text: estado.copiaExterna?.text,
    disciplina: estado.copiaExterna?.disciplina,
    anoLetivo: estado.copiaExterna?.anoLetivo,
  });
  const impressaoDigital = calcularImpressaoDigitalSnapshot(snapshot);

  return {
    text: snapshot.campos.text,
    disciplina: snapshot.campos.disciplina,
    anoLetivo: snapshot.campos.anoLetivo,
    revisaoConteudo: {
      versao: VERSAO_REVISAO_CALENDARIO,
      escopo: ESCOPO_REVISAO_CALENDARIO,
      confirmado: true,
      impressaoDigital,
    },
  };
}

/**
 * Validação estrita no servidor para POST `/api/calendario/importar`.
 * Sem modo público permissivo: exige declaração versionada, escopo próprio e digest canônico exato.
 */
export function validarDeclaracaoRevisaoCalendario(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      codigo: 'INVALID_BODY',
      erro: 'Corpo JSON inválido.',
    };
  }

  const decl = body.revisaoConteudo;
  if (!decl || typeof decl !== 'object' || Array.isArray(decl)) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_REQUIRED',
      erro: 'A revisão explícita da cópia textual é obrigatória antes de enviar o planejamento à IA.',
    };
  }
  if (decl.versao !== VERSAO_REVISAO_CALENDARIO) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_INVALID_VERSION',
      erro: 'Versão da declaração de revisão de conteúdo inválida ou desatualizada.',
    };
  }
  if (decl.escopo !== ESCOPO_REVISAO_CALENDARIO) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_INVALID_SCOPE',
      erro: 'Escopo da declaração de revisão incompatível com a importação do Calendário.',
    };
  }
  if (decl.confirmado !== true) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_UNCONFIRMED',
      erro: 'A confirmação explícita de revisão da cópia textual não foi marcada.',
    };
  }
  if (typeof decl.impressaoDigital !== 'string' || !REGEX_DIGEST_HEX.test(decl.impressaoDigital)) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_INVALID_DIGEST',
      erro: 'Impressão digital da revisão textual ausente ou malformada.',
    };
  }

  let snapshot;
  try {
    snapshot = montarSnapshotCanonicoCalendario({
      text: body.text,
      disciplina: body.disciplina,
      anoLetivo: body.anoLetivo,
    });
  } catch (err) {
    return {
      ok: false,
      codigo: err?.codigo || 'CONTENT_REVIEW_INVALID_INPUT',
      erro: err?.message || 'Dados da cópia textual inválidos para revisão.',
    };
  }

  const esperada = calcularImpressaoDigitalSnapshot(snapshot);
  if (!compararHexConstante(decl.impressaoDigital, esperada)) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_MISMATCH',
      erro: 'O conteúdo ou as opções enviadas divergem da cópia confirmada na revisão.',
    };
  }

  return {
    ok: true,
    garanteAnonimizacao: false,
    snapshot,
  };
}

/**
 * Monta o prompt de usuário exclusivamente a partir dos campos validados do snapshot.
 */
export function montarPromptCalendarioRevisado(snapshot) {
  const campos = snapshot?.campos;
  if (!campos) {
    throw erroCodigo('CONTENT_REVIEW_REQUIRED', 'Snapshot revisado ausente.');
  }
  return `Contexto: Disciplina ${campos.disciplina} - Ano ${campos.anoLetivo}\n\nTexto do Planejamento:\n${campos.text}`;
}

export function detectarAlertasCalendario(copiaExterna = {}, pistasLocais = {}) {
  const textos = [copiaExterna?.disciplina, copiaExterna?.text]
    .filter((v) => typeof v === 'string' && v.trim())
    .join('\n');
  if (!textos) return [];

  const alertas = [];
  const nome = typeof pistasLocais?.nomeAluno === 'string' ? pistasLocais.nomeAluno.trim() : '';
  if (nome.length >= 3 && textos.toLowerCase().includes(nome.toLowerCase())) {
    alertas.push('O nome informado localmente aparece na cópia textual.');
  }
  if (/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/.test(textos)) {
    alertas.push('Há sequência numérica semelhante a CPF na cópia textual.');
  }
  if (textos.includes('@') && /[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,120}\.[a-z]{2,10}/i.test(textos)) {
    alertas.push('Há endereço de e-mail na cópia textual.');
  }
  if (/\b(?:aluno\(a\)?|estudante|matr[íi]cula)\s*:/i.test(textos)) {
    alertas.push('Há cabeçalho de identificação nominal (ex.: "Aluno:" / "Matrícula:") na cópia.');
  }
  return alertas;
}

export function serializarAssinaturaContextoCalendario({
  conta = '',
  turmaId = '',
  anoLetivo = '',
  versaoFonte = 0,
} = {}) {
  return serializarJsonCanonico({
    conta: String(conta || ''),
    turmaId: String(turmaId || ''),
    anoLetivo: String(anoLetivo || ''),
    versaoFonte: Number(versaoFonte) || 0,
  });
}
