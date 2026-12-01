/**
 * Domínio Puro — IA-03 B2.1: Revisão Explícita da Cópia Textual Externa
 * Camada: src/dominio/ai/
 *
 * Separa identidade/contexto local da cópia editável enviada ao provedor externo,
 * gerencia invalidação de confirmação, serialização canônica e verificação de
 * correspondência da declaração de revisão ao snapshot enviado.
 *
 * IMPORTANTE: A declaração comprova apenas correspondência ao snapshot conferido
 * pelo docente — NÃO comprova anonimato, titularidade ou consentimento legal.
 */

import {
  projetarContextoPedagogicoIA,
  construirAlunoAssociacaoLocal,
} from '../adaptacoes/ContextoPedagogicoIA';

export const VERSAO_CONTRATO_REVISAO_IA = 'ia-revisao-b2.1-v1';

const COMPETENCIAS_VALIDAS = Object.freeze(['c1', 'c2', 'c3', 'c4', 'c5']);
const PROFUNDIDADES_VALIDAS = Object.freeze(['basic', 'analyzed', 'deep']);

const CAMPOS_EDITAVEIS_REDACAO = Object.freeze(['texto', 'tema', 'motivador']);
const CAMPOS_EDITAVEIS_ADAPTACOES = Object.freeze([
  'conteudoBase',
  'tema',
  'disciplina',
  'anoEscolar',
  'habilidadeBNCC',
]);

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr32(x, n) {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

/**
 * SHA-256 determinístico puro (FIPS 180-4) sobre string UTF-8,
 * sem dependência de APIs assíncronas ou módulos exclusivos do Node.
 */
export function sha256HexUTF8(texto) {
  const bytes = new TextEncoder().encode(String(texto ?? ''));
  const bitLen = bytes.length * 8;
  const bitLenHi = Math.floor(bitLen / 0x100000000) >>> 0;
  const bitLenLo = bitLen >>> 0;

  const totalBytes = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(totalBytes);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(totalBytes - 8, bitLenHi, false);
  view.setUint32(totalBytes - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < totalBytes; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = (rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = (rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = (rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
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

export function serializarJsonCanonico(valor) {
  if (valor === null || typeof valor !== 'object') {
    return JSON.stringify(valor);
  }
  if (Array.isArray(valor)) {
    return `[${valor.map((item) => serializarJsonCanonico(item)).join(',')}]`;
  }
  const chaves = Object.keys(valor)
    .filter((k) => valor[k] !== undefined)
    .sort();
  return `{${chaves.map((k) => `${JSON.stringify(k)}:${serializarJsonCanonico(valor[k])}`).join(',')}}`;
}

export function calcularImpressaoDigitalSnapshot(snapshot) {
  return sha256HexUTF8(serializarJsonCanonico(snapshot));
}

export function normalizarCompetenciasCanonicas(competencias) {
  if (competencias === undefined || competencias === null) {
    return [...COMPETENCIAS_VALIDAS];
  }
  const partes = Array.isArray(competencias)
    ? competencias
    : typeof competencias === 'string'
      ? competencias.split(/[,;\s]+/).filter(Boolean)
      : [];

  if (partes.some((p) => /^(todas|completa)$/i.test(String(p)))) {
    return [...COMPETENCIAS_VALIDAS];
  }

  const conjunto = new Set();
  for (const item of partes) {
    const s = String(item).trim().toLowerCase();
    if (/^[1-5]$/.test(s)) conjunto.add(`c${s}`);
    else if (/^c[1-5]$/.test(s)) conjunto.add(s);
  }
  return COMPETENCIAS_VALIDAS.filter((c) => conjunto.has(c));
}

function normalizarProfundidadeRedacao(depth) {
  return PROFUNDIDADES_VALIDAS.includes(depth) ? depth : 'analyzed';
}

function textoString(valor) {
  return typeof valor === 'string' ? valor : '';
}

function calcularAssinaturaContextoBase(escopo, entrada = {}) {
  if (escopo === 'redacao') {
    return sha256HexUTF8(
      serializarJsonCanonico({
        escopo: 'redacao',
        contaId: String(entrada.contaId || ''),
        turmaId: String(entrada.turmaId || ''),
        alunoId: String(entrada.alunoId || ''),
        bimestre: Number(entrada.bimestre) || 1,
        nome: String(entrada.nome || ''),
        turmaNome: String(entrada.turmaNome || ''),
        fonteNome: String(entrada.fonte?.nome || ''),
        fonteTipo: String(entrada.fonte?.tipo || ''),
      })
    );
  }

  return sha256HexUTF8(
    serializarJsonCanonico({
      escopo: 'adaptacoes',
      contaId: String(entrada.contaId || ''),
      alunoId: String(entrada.alunoId || ''),
      turmaId: String(entrada.turmaId || ''),
      vinculoOrigem: String(entrada.vinculoOrigem || ''),
      arquivoNome: String(entrada.arquivoNome || ''),
      modo: entrada.modo === 'criar' ? 'criar' : 'adaptar',
    })
  );
}

/**
 * Monta o snapshot canônico dos campos e opções efetivamente enviados em Redação.
 */
export function montarSnapshotCanonicoRedacao(params = {}) {
  const origem = params && typeof params === 'object' ? params : {};
  const textoBruto = textoString(origem.texto ?? origem.text);
  const temaBruto = textoString(origem.tema ?? origem.essayTheme).trim();
  const motivadorBruto = textoString(origem.motivador ?? origem.motivatorText);
  const depth = normalizarProfundidadeRedacao(origem.depth);
  const competencias = normalizarCompetenciasCanonicas(origem.competencias ?? origem.competencies);

  return {
    versao: VERSAO_CONTRATO_REVISAO_IA,
    escopo: 'redacao',
    campos: {
      texto: textoBruto.trim(),
      tema: temaBruto ? temaBruto.slice(0, 500) : 'Tema Livre',
      motivador: motivadorBruto,
    },
    opcoes: {
      depth,
      competencias,
    },
  };
}

/**
 * Monta o snapshot canônico dos campos e opções efetivamente enviados em Adaptações,
 * acoplado à projeção funcional fechada de B1 (`projetarContextoPedagogicoIA`).
 */
export function montarSnapshotCanonicoAdaptacoes(params = {}) {
  const origem = params && typeof params === 'object' ? params : {};
  const modo = origem.modo === 'criar' ? 'criar' : 'adaptar';
  const projecao = projetarContextoPedagogicoIA({
    modo,
    conteudoBase: modo === 'adaptar' ? textoString(origem.conteudoBase) : '',
    tema: modo === 'criar' ? textoString(origem.tema) : '',
    disciplina: origem.disciplina,
    anoEscolar: origem.anoEscolar,
    habilidadeBNCC: origem.habilidadeBNCC,
    quantidadeQuestoes: origem.quantidadeQuestoes,
    tiposQuestoes: origem.tiposQuestoes,
    necessidades: Array.isArray(origem.aluno?.necessidades)
      ? origem.aluno.necessidades
      : origem.necessidades,
  });

  return {
    versao: VERSAO_CONTRATO_REVISAO_IA,
    escopo: 'adaptacoes',
    campos: {
      conteudoBase: projecao.modo === 'adaptar' ? projecao.conteudoBase.trim() : '',
      tema: projecao.modo === 'criar' ? projecao.tema.trim() : '',
      disciplina: projecao.disciplina,
      anoEscolar: projecao.anoEscolar,
      habilidadeBNCC: projecao.habilidadeBNCC,
    },
    opcoes: {
      modo: projecao.modo,
      quantidadeQuestoes: projecao.quantidadeQuestoes,
      tiposQuestoes: [...projecao.tiposQuestoes].sort(),
      apoiosSelecionados: [...projecao.apoiosSelecionados],
      acessoNaoVisual: Boolean(projecao.acessoNaoVisual),
      versaoVisual: origem.versaoVisual === 2 ? 2 : 1,
    },
  };
}

export function criarRascunhoRevisaoRedacao(entrada = {}) {
  const origem = entrada && typeof entrada === 'object' ? entrada : {};
  return congelarProfundo({
    versao: VERSAO_CONTRATO_REVISAO_IA,
    escopo: 'redacao',
    confirmado: false,
    assinaturaContextoBase: calcularAssinaturaContextoBase('redacao', origem),
    possuiFonteArquivo: Boolean(origem.fonte?.nome),
    copiaExterna: {
      texto: textoString(origem.texto),
      tema: textoString(origem.tema),
      motivador: textoString(origem.motivador),
    },
    opcoes: {
      depth: normalizarProfundidadeRedacao(origem.depth),
      competencias: normalizarCompetenciasCanonicas(origem.competencias),
    },
  });
}

export function criarRascunhoRevisaoAdaptacoes(entrada = {}) {
  const origem = entrada && typeof entrada === 'object' ? entrada : {};
  const modo = origem.modo === 'criar' ? 'criar' : 'adaptar';
  const necessidades = Array.isArray(origem.aluno?.necessidades)
    ? origem.aluno.necessidades
    : Array.isArray(origem.necessidades)
      ? origem.necessidades
      : [];

  const projecao = projetarContextoPedagogicoIA({
    modo,
    conteudoBase: modo === 'adaptar' ? textoString(origem.conteudoBase) : '',
    tema: modo === 'criar' ? textoString(origem.tema) : '',
    disciplina: origem.disciplina,
    anoEscolar: origem.anoEscolar,
    habilidadeBNCC: origem.habilidadeBNCC,
    quantidadeQuestoes: origem.quantidadeQuestoes,
    tiposQuestoes: origem.tiposQuestoes,
    necessidades,
  });

  return congelarProfundo({
    versao: VERSAO_CONTRATO_REVISAO_IA,
    escopo: 'adaptacoes',
    confirmado: false,
    assinaturaContextoBase: calcularAssinaturaContextoBase('adaptacoes', origem),
    possuiFonteArquivo: Boolean(origem.arquivoNome),
    copiaExterna: {
      conteudoBase: modo === 'adaptar' ? textoString(origem.conteudoBase) : '',
      tema: modo === 'criar' ? textoString(origem.tema) : '',
      disciplina: projecao.disciplina,
      anoEscolar: projecao.anoEscolar,
      habilidadeBNCC: projecao.habilidadeBNCC,
    },
    opcoes: {
      modo: projecao.modo,
      quantidadeQuestoes: projecao.quantidadeQuestoes,
      tiposQuestoes: [...projecao.tiposQuestoes].sort(),
      apoiosSelecionados: [...projecao.apoiosSelecionados],
      acessoNaoVisual: Boolean(projecao.acessoNaoVisual),
      versaoVisual: origem.versaoVisual === 2 ? 2 : 1,
    },
  });
}

export function atualizarCampoCopiaRevisao(estado, campo, valor) {
  if (!estado || typeof estado !== 'object') return estado;
  const permitidos =
    estado.escopo === 'redacao' ? CAMPOS_EDITAVEIS_REDACAO : CAMPOS_EDITAVEIS_ADAPTACOES;
  if (!permitidos.includes(campo)) {
    return estado;
  }
  if (
    estado.escopo === 'adaptacoes' &&
    ((estado.opcoes.modo === 'adaptar' && campo === 'tema') ||
      (estado.opcoes.modo === 'criar' && campo === 'conteudoBase'))
  ) {
    return estado;
  }

  const novoTexto = textoString(valor);
  return congelarProfundo({
    ...estado,
    confirmado: false,
    copiaExterna: {
      ...estado.copiaExterna,
      [campo]: novoTexto,
    },
  });
}

export function atualizarOpcoesRevisao(estado, patchOpcoes = {}) {
  if (!estado || typeof estado !== 'object') return estado;
  const patch = patchOpcoes && typeof patchOpcoes === 'object' ? patchOpcoes : {};

  if (estado.escopo === 'redacao') {
    const depth =
      patch.depth !== undefined
        ? normalizarProfundidadeRedacao(patch.depth)
        : estado.opcoes.depth;
    const competencias =
      patch.competencias !== undefined
        ? normalizarCompetenciasCanonicas(patch.competencias)
        : estado.opcoes.competencias;

    return congelarProfundo({
      ...estado,
      confirmado: false,
      opcoes: {
        depth,
        competencias,
      },
    });
  }

  const projecao = projetarContextoPedagogicoIA({
    modo: estado.opcoes.modo,
    conteudoBase: estado.copiaExterna.conteudoBase,
    tema: estado.copiaExterna.tema,
    disciplina: estado.copiaExterna.disciplina,
    anoEscolar: estado.copiaExterna.anoEscolar,
    habilidadeBNCC: estado.copiaExterna.habilidadeBNCC,
    quantidadeQuestoes:
      patch.quantidadeQuestoes !== undefined
        ? patch.quantidadeQuestoes
        : estado.opcoes.quantidadeQuestoes,
    tiposQuestoes:
      patch.tiposQuestoes !== undefined ? patch.tiposQuestoes : estado.opcoes.tiposQuestoes,
    necessidades: patch.necessidades,
  });

  return congelarProfundo({
    ...estado,
    confirmado: false,
    opcoes: {
      modo: estado.opcoes.modo,
      quantidadeQuestoes: projecao.quantidadeQuestoes,
      tiposQuestoes: [...projecao.tiposQuestoes].sort(),
      apoiosSelecionados:
        patch.necessidades !== undefined
          ? [...projecao.apoiosSelecionados]
          : [...estado.opcoes.apoiosSelecionados],
      acessoNaoVisual:
        patch.necessidades !== undefined
          ? Boolean(projecao.acessoNaoVisual)
          : Boolean(estado.opcoes.acessoNaoVisual),
      versaoVisual:
        patch.versaoVisual !== undefined
          ? patch.versaoVisual === 2
            ? 2
            : 1
          : estado.opcoes.versaoVisual,
    },
  });
}

function copiaTemConteudoObrigatorio(estado) {
  if (!estado || typeof estado !== 'object') return false;
  if (estado.escopo === 'redacao') {
    return (
      Boolean(estado.copiaExterna?.texto?.trim()) &&
      Array.isArray(estado.opcoes?.competencias) &&
      estado.opcoes.competencias.length > 0
    );
  }
  const campoPrincipal =
    estado.opcoes?.modo === 'criar'
      ? estado.copiaExterna?.tema
      : estado.copiaExterna?.conteudoBase;
  return (
    Boolean(campoPrincipal?.trim()) &&
    Array.isArray(estado.opcoes?.apoiosSelecionados) &&
    estado.opcoes.apoiosSelecionados.length > 0
  );
}

export function definirConfirmacaoRevisao(estado, confirmado) {
  if (!estado || typeof estado !== 'object') return estado;
  const podeConfirmar = Boolean(confirmado) && copiaTemConteudoObrigatorio(estado);
  return congelarProfundo({
    ...estado,
    confirmado: podeConfirmar,
  });
}

export function contextoBasePermaneceCompativel(estado, contextoAtual = {}) {
  if (!estado || typeof estado !== 'object') return false;
  const assinaturaAtual = calcularAssinaturaContextoBase(estado.escopo, contextoAtual);
  return compararHexConstante(estado.assinaturaContextoBase, assinaturaAtual);
}

export function construirPedidoExternoRedacaoRevisado(estado, { loginAluno } = {}) {
  if (!estado || estado.escopo !== 'redacao' || estado.confirmado !== true) {
    throw new Error('Confirme a revisão da cópia textual antes de enviar para correção com IA.');
  }
  if (!copiaTemConteudoObrigatorio(estado)) {
    throw new Error('A cópia revisada precisa conter texto e ao menos uma competência selecionada.');
  }

  const snapshot = montarSnapshotCanonicoRedacao({
    texto: estado.copiaExterna.texto,
    tema: estado.copiaExterna.tema,
    motivador: estado.copiaExterna.motivador,
    depth: estado.opcoes.depth,
    competencias: estado.opcoes.competencias,
  });
  const impressaoDigital = calcularImpressaoDigitalSnapshot(snapshot);

  return {
    text: snapshot.campos.texto,
    essayTheme: snapshot.campos.tema,
    motivatorText: snapshot.campos.motivador,
    depth: snapshot.opcoes.depth,
    competencies: snapshot.opcoes.competencias,
    ...(loginAluno ? { loginAluno } : {}),
    revisaoConteudo: {
      versao: VERSAO_CONTRATO_REVISAO_IA,
      escopo: 'redacao',
      confirmado: true,
      impressaoDigital,
    },
  };
}

export function construirPedidoExternoAdaptacoesRevisado(
  estado,
  { alunoLocal, necessidades } = {}
) {
  if (!estado || estado.escopo !== 'adaptacoes' || estado.confirmado !== true) {
    throw new Error('Confirme a revisão da cópia textual antes de gerar a atividade com IA.');
  }
  if (!copiaTemConteudoObrigatorio(estado)) {
    throw new Error('A cópia revisada precisa conter o texto ou tema obrigatório da atividade.');
  }

  const associacaoLocal = construirAlunoAssociacaoLocal(alunoLocal, necessidades);
  const snapshot = montarSnapshotCanonicoAdaptacoes({
    versaoVisual: estado.opcoes.versaoVisual,
    modo: estado.opcoes.modo,
    conteudoBase: estado.copiaExterna.conteudoBase,
    tema: estado.copiaExterna.tema,
    disciplina: estado.copiaExterna.disciplina,
    anoEscolar: estado.copiaExterna.anoEscolar,
    habilidadeBNCC: estado.copiaExterna.habilidadeBNCC,
    quantidadeQuestoes: estado.opcoes.quantidadeQuestoes,
    tiposQuestoes: estado.opcoes.tiposQuestoes,
    necessidades: associacaoLocal.necessidades,
  });

  if (
    serializarJsonCanonico(snapshot.opcoes.apoiosSelecionados) !==
      serializarJsonCanonico(estado.opcoes.apoiosSelecionados) ||
    snapshot.opcoes.acessoNaoVisual !== estado.opcoes.acessoNaoVisual
  ) {
    throw new Error('Os apoios pedagógicos mudaram após a conferência. Revise novamente antes de enviar.');
  }

  const impressaoDigital = calcularImpressaoDigitalSnapshot(snapshot);

  return {
    ...(snapshot.opcoes.versaoVisual === 2 ? { versaoVisual: 2 } : {}),
    modo: snapshot.opcoes.modo,
    conteudoBase: snapshot.campos.conteudoBase,
    tema: snapshot.campos.tema,
    habilidadeBNCC: snapshot.campos.habilidadeBNCC,
    disciplina: snapshot.campos.disciplina,
    anoEscolar: snapshot.campos.anoEscolar,
    quantidadeQuestoes: snapshot.opcoes.quantidadeQuestoes,
    tiposQuestoes: snapshot.opcoes.tiposQuestoes,
    aluno: associacaoLocal,
    revisaoConteudo: {
      versao: VERSAO_CONTRATO_REVISAO_IA,
      escopo: 'adaptacoes',
      confirmado: true,
      impressaoDigital,
    },
  };
}

function validarEstruturaDeclaracao(revisaoConteudo, escopoEsperado) {
  if (!revisaoConteudo || typeof revisaoConteudo !== 'object' || Array.isArray(revisaoConteudo)) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_REQUIRED',
      erro: 'A revisão explícita da cópia textual é obrigatória antes do envio ao provedor de IA.',
    };
  }
  if (revisaoConteudo.versao !== VERSAO_CONTRATO_REVISAO_IA) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_INVALID_VERSION',
      erro: 'Versão da declaração de revisão de conteúdo inválida ou desatualizada.',
    };
  }
  if (revisaoConteudo.escopo !== escopoEsperado || revisaoConteudo.confirmado !== true) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_UNCONFIRMED',
      erro: 'A confirmação explícita de revisão da cópia textual não foi marcada.',
    };
  }
  if (
    typeof revisaoConteudo.impressaoDigital !== 'string' ||
    !/^[a-f0-9]{64}$/.test(revisaoConteudo.impressaoDigital)
  ) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_INVALID_DIGEST',
      erro: 'Impressão digital da revisão textual ausente ou malformada.',
    };
  }
  return null;
}

export function validarDeclaracaoRevisaoRedacao(body = {}) {
  const origem = body && typeof body === 'object' ? body : {};
  if (typeof origem.imageBase64 === 'string' && origem.imageBase64.trim() !== '') {
    return {
      ok: false,
      codigo: 'DIRECT_IMAGE_REQUIRES_B2_2',
      erro: 'O envio direto de imagem não possui cópia textual revisada. Extraia e revise o texto antes de corrigir.',
    };
  }

  const erroEstrutura = validarEstruturaDeclaracao(origem.revisaoConteudo, 'redacao');
  if (erroEstrutura) return erroEstrutura;

  const snapshot = montarSnapshotCanonicoRedacao(origem);
  if (!snapshot.campos.texto) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_EMPTY',
      erro: 'O texto revisado da redação não pode estar vazio.',
    };
  }

  const esperada = calcularImpressaoDigitalSnapshot(snapshot);
  if (!compararHexConstante(origem.revisaoConteudo.impressaoDigital, esperada)) {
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

export function validarDeclaracaoRevisaoAdaptacoes(body = {}) {
  const origem = body && typeof body === 'object' ? body : {};
  const erroEstrutura = validarEstruturaDeclaracao(origem.revisaoConteudo, 'adaptacoes');
  if (erroEstrutura) return erroEstrutura;

  const snapshot = montarSnapshotCanonicoAdaptacoes(origem);
  const campoAtivo =
    snapshot.opcoes.modo === 'criar' ? snapshot.campos.tema : snapshot.campos.conteudoBase;
  const campoInativo =
    snapshot.opcoes.modo === 'criar'
      ? textoString(origem.conteudoBase).trim()
      : textoString(origem.tema).trim();

  if (!campoAtivo) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_EMPTY',
      erro: 'O conteúdo revisado da atividade não pode estar vazio.',
    };
  }
  if (campoInativo) {
    return {
      ok: false,
      codigo: 'CONTENT_REVIEW_MISMATCH',
      erro: 'Foram recebidos campos textuais fora do modo revisado.',
    };
  }

  const esperada = calcularImpressaoDigitalSnapshot(snapshot);
  if (!compararHexConstante(origem.revisaoConteudo.impressaoDigital, esperada)) {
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
 * Alerta local estritamente informativo (não bloqueante e sem promessa de anonimização).
 */
export function detectarAlertasLocaisIdentificacao(copiaExterna = {}, pistasLocais = {}) {
  const textos = Object.values(copiaExterna || {})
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
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(textos)) {
    alertas.push('Há endereço de e-mail na cópia textual.');
  }
  if (/\b(aluno\(a\)?|estudante|matr[íi]cula)\s*:/i.test(textos)) {
    alertas.push('Há cabeçalho de identificação nominal (ex.: "Aluno:" / "Matrícula:") na cópia.');
  }
  return alertas;
}
