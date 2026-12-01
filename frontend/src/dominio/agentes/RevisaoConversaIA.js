/**
 * Domínio Puro — IA-03 B3.3b3b: Revisão Explícita da Cópia Externa dos Agentes
 * Camada: src/dominio/agentes/
 *
 * Prepara cópia externa independente editável de todas as mensagens enviadas
 * (histórico user/assistant + pergunta atual), gera snapshot canônico e valida
 * a declaração no servidor reutilizando `revisaoConteudoIA.js` sem alterá-lo.
 *
 * IMPORTANTE: A declaração comprova apenas correspondência ao snapshot conferido
 * pelo docente — NÃO comprova anonimato, identidade do revisor ou autorização legal.
 */

import {
  calcularImpressaoDigitalSnapshot,
  serializarJsonCanonico,
} from '@/dominio/ai/revisaoConteudoIA';
import {
  LIMITE_BYTES_CORPO_API,
  LIMITE_CARACTERES_MENSAGEM_API,
  LIMITE_MENSAGENS_API,
  validarMensagemApi,
} from '@/dominio/agentes/ConversaAgente';
import { validarAgentIdHistorico } from '@/dominio/agentes/HistoricoConta';

export const VERSAO_REVISAO_AGENTES = 'ia-revisao-agentes-b3.3b3b-v1';
export const ESCOPO_REVISAO_AGENTES = 'agentes-conversa';
export const MENSAGEM_CONFIRMACAO_AGENTES =
  'Revisei todas as mensagens e removi dados pessoais desnecessários.';

const REGEX_DIGEST_HEX = /^[a-f0-9]{64}$/;
const DIGEST_EXEMPLO = '0'.repeat(64);
const TEXT_ENCODER = new TextEncoder();

function erroCodigo(codigo, mensagem) {
  const err = new Error(mensagem);
  err.codigo = codigo;
  return err;
}

function ehObjetoSimples(valor) {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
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

function calcularBytesEnvelope(agentId, messages, impressaoDigital = DIGEST_EXEMPLO) {
  const envelope = {
    agentId: agentId || '',
    messages: Array.isArray(messages) ? messages : [],
    revisaoConteudo: {
      versao: VERSAO_REVISAO_AGENTES,
      escopo: ESCOPO_REVISAO_AGENTES,
      confirmado: true,
      impressaoDigital,
    },
  };
  return TEXT_ENCODER.encode(JSON.stringify(envelope)).length;
}

/**
 * Monta o snapshot canônico exato `{ versao, escopo, agentId, messages }`
 * sem normalizar ou recortar textos após a prévia.
 */
export function montarSnapshotCanonicoAgentes({ agentId, messages } = {}) {
  const agenteValido = validarAgentIdHistorico(agentId);
  if (!agenteValido) {
    throw erroCodigo('INVALID_AGENT', 'Identificador de agente inválido para revisão.');
  }

  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > LIMITE_MENSAGENS_API ||
    !messages.every(validarMensagemApi)
  ) {
    throw erroCodigo(
      'INVALID_MESSAGES',
      `As mensagens da revisão devem conter de 1 a ${LIMITE_MENSAGENS_API} itens válidos.`,
    );
  }

  return {
    versao: VERSAO_REVISAO_AGENTES,
    escopo: ESCOPO_REVISAO_AGENTES,
    agentId: agenteValido,
    messages: messages.map(({ role, content }) => ({ role, content })),
  };
}

/**
 * Avalia limites de quantidade, caracteres por mensagem e tamanho exato do envelope
 * JSON em bytes UTF-8 antes da confirmação.
 */
export function avaliarLimitesCopiaAgentes(estado) {
  const lista = Array.isArray(estado?.copiaExterna) ? estado.copiaExterna : [];
  const agentId = estado?.agentId || '';
  const mensagensInvalidas = [];

  for (let i = 0; i < lista.length; i += 1) {
    const item = lista[i];
    const candidata = item ? { role: item.role, content: item.content } : null;
    if (
      !candidata ||
      !validarMensagemApi(candidata) ||
      candidata.content.length > LIMITE_CARACTERES_MENSAGEM_API
    ) {
      mensagensInvalidas.push(i);
    }
  }

  const projetadas = lista.map((m) => ({
    role: m?.role === 'assistant' ? 'assistant' : 'user',
    content: typeof m?.content === 'string' ? m.content : '',
  }));
  const bytesEnvelope = calcularBytesEnvelope(agentId, projetadas);

  let erro = '';
  if (!validarAgentIdHistorico(agentId)) {
    erro = 'Agente pedagógico inválido para revisão.';
  } else if (lista.length === 0 || lista.length > LIMITE_MENSAGENS_API) {
    erro = `Selecione entre 1 e ${LIMITE_MENSAGENS_API} mensagens para envio.`;
  } else if (mensagensInvalidas.length > 0) {
    erro = `Cada mensagem deve ter conteúdo não vazio de até ${LIMITE_CARACTERES_MENSAGEM_API} caracteres.`;
  } else if (bytesEnvelope > LIMITE_BYTES_CORPO_API) {
    erro = `O corpo final da revisão excede o limite de 256 KiB (${bytesEnvelope} bytes). Recorte alguma mensagem antes de confirmar.`;
  }

  return {
    ok: !erro,
    erro,
    quantidadeMensagens: lista.length,
    bytesEnvelope,
    limiteBytes: LIMITE_BYTES_CORPO_API,
    limiteCaracteresMensagem: LIMITE_CARACTERES_MENSAGEM_API,
    mensagensInvalidas,
  };
}

/**
 * Cria rascunho congelado de revisão em memória, selecionando até as últimas 50
 * mensagens antes da prévia sem modificar o histórico original nem truncar textos.
 */
export function criarRascunhoRevisaoAgentes({
  agentId,
  historicoBase = [],
  novaMensagem = null,
  ehRetry = false,
  assinaturaOrigem = '',
  nomeProvedor = '',
} = {}) {
  const agenteValido = validarAgentIdHistorico(agentId);
  if (!agenteValido) {
    throw erroCodigo('INVALID_AGENT', 'Identificador de agente inválido.');
  }

  const baseProjetada = (Array.isArray(historicoBase) ? historicoBase : [])
    .filter((m) => ehObjetoSimples(m) && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content }));

  const temNova = typeof novaMensagem === 'string' && !ehRetry;
  const listaCompleta = temNova
    ? [...baseProjetada, { role: 'user', content: novaMensagem }]
    : baseProjetada;

  if (listaCompleta.length === 0) {
    throw erroCodigo('INVALID_MESSAGES', 'Não há mensagens para revisar antes do envio.');
  }

  const selecionadas = listaCompleta.slice(-LIMITE_MENSAGENS_API);
  const mensagensOmitidas = Math.max(0, listaCompleta.length - selecionadas.length);

  const origemCopia = selecionadas.map((m) => ({ role: m.role, content: m.content }));
  const copiaExterna = selecionadas.map((m) => ({ role: m.role, content: m.content }));

  return congelarProfundo({
    versao: VERSAO_REVISAO_AGENTES,
    escopo: ESCOPO_REVISAO_AGENTES,
    agentId: agenteValido,
    assinaturaOrigem: String(assinaturaOrigem || ''),
    nomeProvedor: typeof nomeProvedor === 'string' && nomeProvedor.trim() ? nomeProvedor.trim() : 'Provedor pessoal conectado',
    ehRetry: Boolean(ehRetry),
    perguntaOriginal: temNova ? novaMensagem : null,
    mensagensOriginais: origemCopia,
    copiaExterna,
    mensagensOmitidas,
    confirmado: false,
  });
}

/**
 * Atualiza exclusivamente o conteúdo textual editável da cópia de uma mensagem,
 * invalidando qualquer confirmação anterior e preservando papel somente leitura.
 */
export function atualizarMensagemCopiaAgentes(estado, indice, novoConteudo) {
  if (!estado || typeof estado !== 'object' || estado.escopo !== ESCOPO_REVISAO_AGENTES) {
    return estado;
  }
  const lista = Array.isArray(estado.copiaExterna) ? estado.copiaExterna : [];
  if (!Number.isInteger(indice) || indice < 0 || indice >= lista.length) {
    return estado;
  }
  const texto = typeof novoConteudo === 'string' ? novoConteudo : String(novoConteudo ?? '');
  return congelarProfundo({
    ...estado,
    copiaExterna: lista.map((item, i) =>
      i === indice
        ? { role: item.role, content: texto }
        : { role: item.role, content: item.content },
    ),
    confirmado: false,
  });
}

export function definirConfirmacaoAgentes(estado, confirmado) {
  if (!estado || typeof estado !== 'object' || estado.escopo !== ESCOPO_REVISAO_AGENTES) {
    return estado;
  }
  const limites = avaliarLimitesCopiaAgentes(estado);
  return congelarProfundo({
    ...estado,
    confirmado: Boolean(confirmado) && limites.ok,
  });
}

/**
 * Constrói o envelope fechado `{ agentId, messages, revisaoConteudo }`
 * a partir da cópia confirmada em memória (nunca reconstrói do histórico local).
 */
export function construirPedidoExternoAgentesRevisado(estado) {
  if (!estado || estado.escopo !== ESCOPO_REVISAO_AGENTES || estado.confirmado !== true) {
    throw erroCodigo(
      'CONTENT_REVIEW_UNCONFIRMED',
      'Confirme a revisão de todas as mensagens antes de enviar ao agente.',
    );
  }

  const limites = avaliarLimitesCopiaAgentes(estado);
  if (!limites.ok) {
    throw erroCodigo('CONTENT_REVIEW_INVALID_INPUT', limites.erro);
  }

  const snapshot = montarSnapshotCanonicoAgentes({
    agentId: estado.agentId,
    messages: estado.copiaExterna,
  });
  const impressaoDigital = calcularImpressaoDigitalSnapshot(snapshot);

  return {
    agentId: snapshot.agentId,
    messages: snapshot.messages,
    revisaoConteudo: {
      versao: VERSAO_REVISAO_AGENTES,
      escopo: ESCOPO_REVISAO_AGENTES,
      confirmado: true,
      impressaoDigital,
    },
  };
}

/**
 * Validação estrita no servidor para POST `/api/agentes`.
 */
export function validarDeclaracaoRevisaoAgentes(body = {}) {
  if (!ehObjetoSimples(body)) {
    return { ok: false, codigo: 'INVALID_BODY', erro: 'Corpo JSON inválido.' };
  }

  const decl = body.revisaoConteudo;
  if (decl === undefined || decl === null) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_REQUIRED',
      erro: 'A revisão explícita de todas as mensagens é obrigatória antes de enviar aos agentes.',
    };
  }

  if (
    !ehObjetoSimples(decl) ||
    decl.versao !== VERSAO_REVISAO_AGENTES ||
    decl.escopo !== ESCOPO_REVISAO_AGENTES ||
    decl.confirmado !== true ||
    typeof decl.impressaoDigital !== 'string' ||
    !REGEX_DIGEST_HEX.test(decl.impressaoDigital)
  ) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_INVALID',
      erro: 'Declaração de revisão de conteúdo inválida ou incompleta.',
    };
  }

  let snapshot;
  try {
    snapshot = montarSnapshotCanonicoAgentes({
      agentId: body.agentId,
      messages: body.messages,
    });
  } catch (err) {
    return {
      ok: false,
      codigo: err?.codigo || 'INVALID_MESSAGES',
      erro: err?.message || 'Mensagens inválidas para revisão.',
    };
  }

  const esperada = calcularImpressaoDigitalSnapshot(snapshot);
  if (!compararHexConstante(decl.impressaoDigital, esperada)) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_MISMATCH',
      erro: 'As mensagens enviadas divergem do snapshot confirmado na revisão.',
    };
  }

  return {
    ok: true,
    garanteAnonimizacao: false,
    snapshot,
    mensagensProjetadas: snapshot.messages,
  };
}

/**
 * Alertas locais auxiliares O(n) sobre a cópia editável (sem IA externa nem garantia completa).
 */
export function detectarAlertasCopiaAgentes(copiaExterna = []) {
  const textos = (Array.isArray(copiaExterna) ? copiaExterna : [])
    .map((m) => (typeof m?.content === 'string' && m.content.trim() ? m.content : ''))
    .filter(Boolean)
    .join('\n');
  if (!textos) return [];

  const alertas = [];
  if (/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/.test(textos)) {
    alertas.push('Há sequência numérica semelhante a CPF na cópia das mensagens.');
  }
  if (textos.includes('@') && /[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,120}\.[a-z]{2,10}/i.test(textos)) {
    alertas.push('Há endereço de e-mail na cópia das mensagens.');
  }
  if (/\b(?:aluno(?:\(a\))?|estudante|matr[íi]cula|cpf)\s*:/i.test(textos)) {
    alertas.push('Há marcador nominal/identificador (ex.: "Aluno:" / "Matrícula:") na cópia.');
  }
  return alertas;
}

export function serializarAssinaturaOrigemAgentes({
  conta = '',
  agentId = '',
  storageKey = '',
  versaoConversa = 0,
  mensagens = [],
} = {}) {
  const baseProjetada = (Array.isArray(mensagens) ? mensagens : []).map((m) => ({
    role: m?.role || '',
    content: typeof m?.content === 'string' ? m.content : '',
  }));
  return serializarJsonCanonico({
    conta: String(conta || ''),
    agentId: String(agentId || ''),
    storageKey: String(storageKey || ''),
    versaoConversa: Number(versaoConversa) || 0,
    baseDigest: calcularImpressaoDigitalSnapshot(baseProjetada),
  });
}
