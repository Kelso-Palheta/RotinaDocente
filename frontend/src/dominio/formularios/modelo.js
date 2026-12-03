/** Modelo declarativo puro de formulários pedagógicos (Fase 1, sem nota oficial). */
import {
  falhaFormulario,
  idEstavelValido,
  LIMITE_SECOES,
  LIMITE_PERGUNTAS,
  LIMITE_OPCOES,
  LIMITE_SNAPSHOT_BYTES,
  LIMITE_TITULO,
  LIMITE_DESCRICAO,
  LIMITE_AJUDA,
  LIMITE_ENUNCIADO,
} from './estados';

export const TIPOS_PERGUNTA = Object.freeze([
  'texto_curto',
  'texto_longo',
  'selecao_unica',
  'selecao_multipla',
  'escala',
  'autoavaliacao',
]);

export const ESCALA_ROTULOS = Object.freeze({
  1: 'Precisa melhorar bastante',
  2: 'Pode melhorar',
  3: 'Adequado',
  4: 'Bom',
  5: 'Muito bom',
});

const MODELOS_ORIGEM_PERMITIDOS = new Set(['jogos_comissao_v1', 'jogos_estudantes_v1']);
const CAMPOS_NOTA_PROIBIDOS = [
  'notaOficial',
  'notaMaxima',
  'pesoNota',
  'lancarNoDiario',
  'sincronizarDiario',
  'ranking',
];
const PADRAO_HTML_JS = /<\s*\/?\s*(script|iframe|object|embed|svg|style|img|a)\b|javascript:|on\w+\s*=/i;

function textoSeguro(valor, { max, obrigatorio = false, padrao = '', rotulo = 'Texto' }) {
  if (valor === undefined || valor === null) {
    if (obrigatorio) throw falhaFormulario(422, `${rotulo} é obrigatório.`);
    return padrao;
  }
  if (typeof valor !== 'string') throw falhaFormulario(422, `${rotulo} inválido.`);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(valor)) {
    throw falhaFormulario(422, `${rotulo} contém caracteres inválidos.`);
  }
  if (PADRAO_HTML_JS.test(valor)) {
    throw falhaFormulario(422, `${rotulo} não pode conter HTML ou scripts.`);
  }
  const limpo = valor.trim();
  if (obrigatorio && !limpo) throw falhaFormulario(422, `${rotulo} é obrigatório.`);
  if (limpo.length > max) throw falhaFormulario(422, `${rotulo} excede ${max} caracteres.`);
  return limpo;
}

function normalizarOpcao(op, idsVistos) {
  if (!op || typeof op !== 'object' || Array.isArray(op)) {
    throw falhaFormulario(422, 'Opção de seleção inválida.');
  }
  const id = idEstavelValido(op.id, 'Identificador da opção');
  if (idsVistos.has(id)) throw falhaFormulario(422, 'Identificadores de opções repetidos.');
  idsVistos.add(id);
  return {
    id,
    texto: textoSeguro(op.texto, { max: 240, obrigatorio: true, rotulo: 'Texto da opção' }),
    exclusiva: Boolean(op.exclusiva),
  };
}

function normalizarPergunta(p, idsPerguntas) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) {
    throw falhaFormulario(422, 'Pergunta inválida.');
  }
  for (const campoProibido of CAMPOS_NOTA_PROIBIDOS) {
    if (p[campoProibido] !== undefined) {
      throw falhaFormulario(422, 'Formulários desta etapa não possuem campos de nota oficial.');
    }
  }
  const id = idEstavelValido(p.id, 'Identificador da pergunta');
  if (idsPerguntas.has(id)) throw falhaFormulario(422, 'Identificadores de perguntas repetidos.');
  idsPerguntas.add(id);

  const tipo = p.tipo;
  if (!TIPOS_PERGUNTA.includes(tipo)) {
    throw falhaFormulario(422, 'Tipo de pergunta não suportado.');
  }

  const base = {
    id,
    tipo,
    enunciado: textoSeguro(p.enunciado, { max: LIMITE_ENUNCIADO, obrigatorio: true, rotulo: 'Enunciado' }),
    ajuda: textoSeguro(p.ajuda, { max: LIMITE_AJUDA, padrao: '', rotulo: 'Ajuda' }),
    obrigatoria: Boolean(p.obrigatoria),
  };

  if (tipo === 'escala') {
    base.permiteNaoSeAplica = Boolean(p.permiteNaoSeAplica);
  }
  if (tipo === 'selecao_unica' || tipo === 'selecao_multipla') {
    if (!Array.isArray(p.opcoes) || p.opcoes.length < 2 || p.opcoes.length > LIMITE_OPCOES) {
      throw falhaFormulario(422, `Pergunta de seleção deve ter de 2 a ${LIMITE_OPCOES} opções.`);
    }
    const idsOpcoes = new Set();
    base.opcoes = p.opcoes.map((op) => normalizarOpcao(op, idsOpcoes));
  }
  return base;
}

export function normalizarFormulario(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
    throw falhaFormulario(422, 'Estrutura de formulário inválida.');
  }
  for (const campoProibido of CAMPOS_NOTA_PROIBIDOS) {
    if (entrada[campoProibido] !== undefined) {
      throw falhaFormulario(422, 'Formulários desta etapa não possuem nota oficial ou lançamento no Diário.');
    }
  }

  const id = idEstavelValido(entrada.id || 'novo', 'Identificador do formulário');
  const titulo = textoSeguro(entrada.titulo, { max: LIMITE_TITULO, obrigatorio: true, rotulo: 'Título' });
  const descricao = textoSeguro(entrada.descricao, { max: LIMITE_DESCRICAO, padrao: '', rotulo: 'Descrição' });
  const instrucoes = textoSeguro(entrada.instrucoes, { max: LIMITE_DESCRICAO, padrao: '', rotulo: 'Instruções' });
  const disciplina = textoSeguro(entrada.disciplina, { max: 100, padrao: '', rotulo: 'Disciplina' });
  const anoEscolar = textoSeguro(entrada.anoEscolar, { max: 80, padrao: '', rotulo: 'Ano escolar' });

  let modeloOrigem = null;
  if (entrada.modeloOrigem) {
    if (!MODELOS_ORIGEM_PERMITIDOS.has(entrada.modeloOrigem)) {
      throw falhaFormulario(422, 'Modelo de origem inválido.');
    }
    modeloOrigem = entrada.modeloOrigem;
  }

  let planejamentoRef = null;
  if (entrada.planejamentoRef && typeof entrada.planejamentoRef === 'object') {
    planejamentoRef = {
      planoId: idEstavelValido(entrada.planejamentoRef.planoId, 'Identificador do planejamento'),
      titulo: textoSeguro(entrada.planejamentoRef.titulo, { max: 180, padrao: '', rotulo: 'Título do planejamento' }),
    };
  }

  if (!Array.isArray(entrada.secoes) || entrada.secoes.length < 1 || entrada.secoes.length > LIMITE_SECOES) {
    throw falhaFormulario(422, `O formulário deve ter de 1 a ${LIMITE_SECOES} seções.`);
  }

  const idsSecoes = new Set();
  const idsPerguntas = new Set();
  let totalPerguntas = 0;

  const secoes = entrada.secoes.map((sec) => {
    if (!sec || typeof sec !== 'object' || Array.isArray(sec)) {
      throw falhaFormulario(422, 'Seção inválida.');
    }
    const secId = idEstavelValido(sec.id, 'Identificador da seção');
    if (idsSecoes.has(secId)) throw falhaFormulario(422, 'Identificadores de seções repetidos.');
    idsSecoes.add(secId);

    if (!Array.isArray(sec.perguntas) || sec.perguntas.length < 1) {
      throw falhaFormulario(422, 'Cada seção deve conter ao menos uma pergunta.');
    }
    const perguntas = sec.perguntas.map((p) => normalizarPergunta(p, idsPerguntas));
    totalPerguntas += perguntas.length;
    return {
      id: secId,
      titulo: textoSeguro(sec.titulo, { max: LIMITE_TITULO, obrigatorio: true, rotulo: 'Título da seção' }),
      descricao: textoSeguro(sec.descricao, { max: LIMITE_DESCRICAO, padrao: '', rotulo: 'Descrição da seção' }),
      perguntas,
    };
  });

  if (totalPerguntas < 1 || totalPerguntas > LIMITE_PERGUNTAS) {
    throw falhaFormulario(422, `O formulário deve ter de 1 a ${LIMITE_PERGUNTAS} perguntas.`);
  }

  const normalizado = {
    schemaVersion: 1,
    id,
    titulo,
    descricao,
    instrucoes,
    disciplina,
    anoEscolar,
    ...(modeloOrigem ? { modeloOrigem } : {}),
    ...(planejamentoRef ? { planejamentoRef } : {}),
    secoes,
  };

  const bytes = new TextEncoder().encode(JSON.stringify(normalizado)).length;
  if (bytes > LIMITE_SNAPSHOT_BYTES) {
    throw falhaFormulario(413, `Formulário excede o limite de ${LIMITE_SNAPSHOT_BYTES / 1024} KiB.`);
  }
  return normalizado;
}

export function serializarEstavel(valor) {
  if (valor === null || typeof valor !== 'object') return JSON.stringify(valor);
  if (Array.isArray(valor)) return `[${valor.map(serializarEstavel).join(',')}]`;
  const chaves = Object.keys(valor).sort();
  return `{${chaves.map((k) => `${JSON.stringify(k)}:${serializarEstavel(valor[k])}`).join(',')}}`;
}

export function hashCanonicoTexto(valor) {
  const txt = serializarEstavel(valor);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < txt.length; i += 1) {
    const c = txt.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
