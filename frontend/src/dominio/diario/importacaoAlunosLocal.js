/**
 * Domínio puro — IA-03 B3.2a: Importação local e revisão docente de lista de alunos
 * Camada: src/dominio/diario/
 *
 * Sem dependências de DOM, rede, Storage ou SDKs externos.
 */

export const LIMITE_IMAGEM_ALUNOS_BYTES = 7 * 1024 * 1024;
export const LIMITE_DOCUMENTO_ALUNOS_BYTES = 15 * 1024 * 1024;
export const LIMITE_PAGINAS_OCR_ALUNOS = 10;

export const EXTENSOES_PLANILHA_ALUNOS = Object.freeze(['xlsx', 'xls', 'csv']);
export const EXTENSOES_DOCUMENTO_ALUNOS = Object.freeze(['pdf']);
export const EXTENSOES_IMAGEM_ALUNOS = Object.freeze(['jpg', 'jpeg', 'png', 'webp']);

const DIAS_POR_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const MIME_IMAGEM_PARA_EXT = Object.freeze({
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
});

const PALAVRAS_CABECALHO = [
  'ESCOLA',
  'COLEGIO',
  'SISTEMA DE ENSINO',
  'SECRETARIA',
  'PREFEITURA',
  'GOVERNO',
  'LISTA DE ALUNOS',
  'RELACAO DE ALUNOS',
  'LISTA DE PRESENCA',
  'LISTA DE CHAMADA',
  'DIARIO DE CLASSE',
  'FREQUENCIA',
  'NOME COMPLETO',
  'NOME DO ALUNO',
  'ALUNO(A)',
  'ESTUDANTE',
  'DATA DE NASCIMENTO',
  'DT NASC',
  'NASCIMENTO',
  'ASSINATURA',
  'RESPONSAVEL',
  'PROFESSOR',
  'DOCENTE',
  'DISCIPLINA',
  'COMPONENTE CURRICULAR',
  'BIMESTRE',
  'ANO LETIVO',
  'TURNO',
  'TURMA',
  'SERIE',
];

const PREPOSICOES_NOME = new Set(['DA', 'DE', 'DO', 'DAS', 'DOS', 'E']);

/**
 * Compatível com normalizeNome de src/utils/diario/calculos.js
 */
export function normalizarNomeAluno(valor) {
  return String(valor || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Compatível com cleanNome de src/utils/diario/calculos.js
 */
export function limparNomeAluno(valor) {
  return String(valor || '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function semAcentosUpper(valor) {
  return String(valor || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extrairExtensao(nome = '') {
  const limpo = String(nome || '').trim().toLowerCase();
  const idx = limpo.lastIndexOf('.');
  if (idx <= 0 || idx === limpo.length - 1) return '';
  return limpo.slice(idx + 1);
}

/**
 * Valida formato e limite de tamanho antes de qualquer leitura local ou OCR.
 */
export function validarArquivoImportacaoAlunos({
  nome = '',
  tipo = '',
  tamanhoBytes = 0,
} = {}) {
  const extNome = extrairExtensao(nome);
  const tipoNorm = String(tipo || '').toLowerCase().trim();
  const ext = extNome || MIME_IMAGEM_PARA_EXT[tipoNorm] || (tipoNorm === 'application/pdf' ? 'pdf' : '');

  let categoria = null;
  let limite = LIMITE_DOCUMENTO_ALUNOS_BYTES;
  let limiteMB = 15;

  if (EXTENSOES_PLANILHA_ALUNOS.includes(ext)) {
    categoria = 'planilha';
  } else if (EXTENSOES_DOCUMENTO_ALUNOS.includes(ext) || (!extNome && tipoNorm === 'application/pdf')) {
    categoria = 'pdf';
  } else if (EXTENSOES_IMAGEM_ALUNOS.includes(ext)) {
    categoria = 'imagem';
    limite = LIMITE_IMAGEM_ALUNOS_BYTES;
    limiteMB = 7;
  }

  if (!categoria) {
    return {
      valido: false,
      codigo: 'FORMATO_NAO_SUPORTADO',
      motivo: 'Formato não suportado. Use XLSX, XLS, CSV, PDF, JPG, PNG ou WebP.',
    };
  }

  if (!Number.isFinite(tamanhoBytes) || tamanhoBytes <= 0) {
    return {
      valido: false,
      codigo: 'ARQUIVO_VAZIO',
      motivo: 'O arquivo selecionado está vazio.',
    };
  }

  if (tamanhoBytes > limite) {
    return {
      valido: false,
      codigo: 'ARQUIVO_MUITO_GRANDE',
      motivo: `Arquivo excede o limite de ${limiteMB} MB.`,
    };
  }

  return {
    valido: true,
    categoria,
    extensao: ext,
  };
}

function dataCalendarioValida(dia, mes) {
  if (!Number.isInteger(dia) || !Number.isInteger(mes)) return false;
  if (mes < 1 || mes > 12) return false;
  if (dia < 1 || dia > DIAS_POR_MES[mes - 1]) return false;
  return true;
}

/**
 * Valida data de nascimento em formato ddMM (4 dígitos) ou formato estruturado com separadores.
 * Preserva 29/02 no contrato ddMM e rejeita qualquer dia/mês impossível.
 */
export function validarDataNascimentoDDMM(valor) {
  if (valor == null) return null;
  const texto = String(valor).trim();
  if (!texto) return null;

  if (/^\d{4}$/.test(texto)) {
    const dia = Number(texto.slice(0, 2));
    const mes = Number(texto.slice(2, 4));
    return dataCalendarioValida(dia, mes) ? texto : null;
  }

  return extrairDataNascimentoEstruturada(texto);
}

function normalizarDataNascimentoManual(valor) {
  if (valor === undefined || valor === null) {
    return { valida: true, ddMM: undefined };
  }
  const texto = String(valor).trim();
  if (!texto) {
    return { valida: true, ddMM: undefined };
  }
  const ddMM = validarDataNascimentoDDMM(texto);
  if (!ddMM) {
    return {
      valida: false,
      erro: 'Data de nascimento inválida. Informe dia e mês válidos (ex.: 15/03 ou 1503) ou deixe em branco.',
    };
  }
  return { valida: true, ddMM };
}

/**
 * Extrai data de nascimento estruturada (ddMM) apenas de formatos explícitos
 * (dd/mm, dd/mm/aaaa, dd-mm-aaaa, dd.mm.aaaa). Nunca infere de idade, número de ordem ou matrícula.
 */
export function extrairDataNascimentoEstruturada(valor) {
  if (valor == null) return null;
  const texto = String(valor).trim();
  if (!texto) return null;

  const matchComAnoOuBarra = texto.match(
    /(?:^|[^\d])(\d{1,2})[/.\-](\d{1,2})(?:[/.\-](\d{2,4}))?(?=$|[^\d])/,
  );
  if (!matchComAnoOuBarra) return null;

  const dia = Number(matchComAnoOuBarra[1]);
  const mes = Number(matchComAnoOuBarra[2]);
  if (!dataCalendarioValida(dia, mes)) return null;

  return `${String(dia).padStart(2, '0')}${String(mes).padStart(2, '0')}`;
}

function ehLinhaCabecalhoOuMetadado(linha) {
  const semAcentos = semAcentosUpper(linha);
  if (!semAcentos) return { descartar: true, motivo: 'Linha vazia' };

  if (/^(?:PAGINA|PAG\.?)\s*\d+(?:\s*(?:DE|\/)\s*\d+)?$/i.test(semAcentos)) {
    return { descartar: true, motivo: 'Marcador de página' };
  }

  if (/^[\d\s./\-|,;:]+$/.test(semAcentos)) {
    return { descartar: true, motivo: 'Linha numérica/pontuação sem nome' };
  }

  if (
    /^(?:TOTAL|OBSERVACOES|ASSINATURAS?|EMITIDO EM|DATA DA IMPRESSAO)\b/i.test(
      semAcentos,
    )
  ) {
    return { descartar: true, motivo: 'Rodapé ou cabeçalho administrativo' };
  }

  // Cabeçalho tabular explícito com múltiplas palavras-chave ou início em rótulo
  if (
    PALAVRAS_CABECALHO.some(
      (kw) =>
        semAcentos === kw ||
        semAcentos.startsWith(`${kw} `) ||
        semAcentos.startsWith(`${kw}:`) ||
        semAcentos.includes(`| ${kw}`),
    )
  ) {
    return { descartar: true, motivo: 'Cabeçalho escolar/tabular' };
  }

  const contagemKeywords = PALAVRAS_CABECALHO.filter((kw) =>
    semAcentos.includes(kw),
  ).length;
  if (contagemKeywords >= 2 || (contagemKeywords >= 1 && semAcentos.includes('|'))) {
    return { descartar: true, motivo: 'Cabeçalho de colunas' };
  }

  return { descartar: false };
}

function detectarMotivoAmbiguidadeNome(nomeLimpo) {
  if (!nomeLimpo) return 'Nome vazio após limpeza.';
  if (/\d/.test(nomeLimpo)) {
    return 'Linha contém números junto ao nome; confira antes de confirmar.';
  }
  if (/[|;/]/.test(nomeLimpo)) {
    return 'Múltiplas colunas ou separadores ambíguos na linha.';
  }

  const tokens = nomeLimpo.split(/\s+/).filter(Boolean);
  if (tokens.length < 2) {
    return 'Nome incompleto (apenas uma palavra); complete manualmente se for aluno.';
  }

  const possuiInicialAbreviada = tokens.some((tok) => {
    const semPonto = tok.replace(/\./g, '');
    if (PREPOSICOES_NOME.has(semPonto)) return false;
    return /^[A-Z]\.?$/.test(tok) || semPonto.length === 1;
  });
  if (possuiInicialAbreviada) {
    return 'Nome abreviado; não inferimos sobrenome/prenome automaticamente.';
  }

  if (/[^A-ZÀ-ÖØ-Ý\s'\-]/i.test(nomeLimpo)) {
    return 'Caracteres incomuns detectados na leitura; revise o nome.';
  }

  return null;
}

function classificarLinhaTextoAluno(linhaBruta) {
  const linha = String(linhaBruta || '').replace(/\s+/g, ' ').trim();
  const cabecalho = ehLinhaCabecalhoOuMetadado(linha);
  if (cabecalho.descartar) {
    return { tipo: 'descartada', linha, motivo: cabecalho.motivo };
  }

  // Remove numeração inicial opcional ("01.", "1 -", "03)")
  let corpo = linha.replace(/^\d{1,3}\s*(?:[.)\-–:]\s*|\s+(?=[A-ZÀ-ÖØ-Ýa-zà-öø-ý]))/, '').trim();
  if (!corpo) {
    return { tipo: 'descartada', linha, motivo: 'Linha apenas numérica' };
  }

  // Extrai data de nascimento estruturada se existir
  const dataMatch = corpo.match(
    /(?:^|\s|\|)(\d{1,2}[/.\-]\d{1,2}(?:[/.\-]\d{2,4})?)(?=\s|$|\|)/,
  );
  let dataNascimento;
  if (dataMatch) {
    const ddMM = extrairDataNascimentoEstruturada(dataMatch[1]);
    if (ddMM) {
      dataNascimento = ddMM;
    }
    corpo = `${corpo.slice(0, dataMatch.index)} ${corpo.slice(dataMatch.index + dataMatch[0].length)}`.trim();
  }

  // Remove colunas explícitas de matrícula/RA/código ao final
  corpo = corpo
    .replace(
      /(?:^|\s|\|)(?:MATR[IÍ]CULA|MAT\.?|R\.?A\.?|ID|C[ÓO]D\.?)\s*[:#\-]?\s*[A-Z0-9\-/]+\s*$/i,
      '',
    )
    .trim();

  // Remove pipes/tabs residuais das bordas ou separadores vazios
  corpo = corpo.replace(/\s*\|\s*$/, '').replace(/^\s*\|\s*/, '').trim();

  const nomeLimpo = limparNomeAluno(corpo);
  if (!nomeLimpo) {
    return { tipo: 'descartada', linha, motivo: 'Sem texto nominal identificável' };
  }

  const motivoAmbiguidade = detectarMotivoAmbiguidadeNome(nomeLimpo);
  return {
    tipo: 'candidato',
    nome: nomeLimpo,
    ...(dataNascimento ? { dataNascimento } : {}),
    linhaOriginal: linha,
    ambiguo: Boolean(motivoAmbiguidade),
    motivoAmbiguidade,
  };
}

function aplicarStatusDeTurmaEArquivo(candidatosBrutos, nomesExistentes = []) {
  const existentesSet = new Set(
    (nomesExistentes || []).map((n) => normalizarNomeAluno(n)).filter(Boolean),
  );
  const vistosNoArquivo = new Set();

  return candidatosBrutos.map((item, idx) => {
    const id = item.id || `cand_${idx + 1}`;
    const nomeLimpo = limparNomeAluno(item.nome);
    const chave = normalizarNomeAluno(nomeLimpo);
    const motivoAmbiguidade =
      item.ambiguo === false
        ? null
        : item.motivoAmbiguidade || detectarMotivoAmbiguidadeNome(nomeLimpo);

    let status = 'novo';
    if (!nomeLimpo || motivoAmbiguidade) {
      status = 'ambiguo';
    } else if (existentesSet.has(chave)) {
      status = 'ja_cadastrado';
    } else if (vistosNoArquivo.has(chave)) {
      status = 'duplicado_no_arquivo';
    }

    if (chave && status === 'novo') {
      vistosNoArquivo.add(chave);
    }

    const selecionado =
      typeof item.selecionadoExplicitamente === 'boolean'
        ? item.selecionadoExplicitamente && status !== 'ja_cadastrado'
        : status === 'novo';

    return {
      id,
      nome: nomeLimpo,
      ...(item.dataNascimento ? { dataNascimento: item.dataNascimento } : {}),
      linhaOriginal: item.linhaOriginal || nomeLimpo,
      status,
      selecionado,
      ...(motivoAmbiguidade ? { motivoAmbiguidade } : {}),
    };
  });
}

/**
 * Parser determinístico local: separa texto extraído em candidatos de alunos e linhas descartadas.
 */
export function analisarTextoParaCandidatosAlunos(
  texto = '',
  { nomesExistentes = [] } = {},
) {
  const linhas = String(texto || '').split(/\r?\n/);
  const candidatosBrutos = [];
  const linhasDescartadas = [];

  for (const linhaBruta of linhas) {
    if (!String(linhaBruta || '').trim()) continue;
    const classificado = classificarLinhaTextoAluno(linhaBruta);
    if (classificado.tipo === 'descartada') {
      linhasDescartadas.push({
        linha: classificado.linha,
        motivo: classificado.motivo,
      });
    } else {
      candidatosBrutos.push(classificado);
    }
  }

  return {
    candidatos: aplicarStatusDeTurmaEArquivo(candidatosBrutos, nomesExistentes),
    linhasDescartadas,
  };
}

/**
 * Cria o estado inicial de revisão docente a partir de planilha ou texto extraído localmente.
 */
export function criarEstadoRevisaoImportacao({
  origem,
  textoOriginal = '',
  itensPlanilha = null,
  linhasDescartadas = null,
  fonte = 'texto_colado',
  nomeArquivo = '',
  paginasProcessadas = 0,
  paginasOCR = 0,
  nomesExistentes = [],
} = {}) {
  let candidatos;
  let descartadas = Array.isArray(linhasDescartadas) ? [...linhasDescartadas] : [];

  if (Array.isArray(itensPlanilha)) {
    const brutos = itensPlanilha
      .map((item, idx) => {
        const obj = typeof item === 'string' ? { nome: item } : item || {};
        const nomeLimpo = limparNomeAluno(obj.nome);
        const dataNorm = validarDataNascimentoDDMM(obj.dataNascimento);
        return {
          id: `plan_${idx + 1}`,
          nome: nomeLimpo,
          ...(dataNorm ? { dataNascimento: dataNorm } : {}),
          linhaOriginal: nomeLimpo,
          ambiguo: false,
        };
      })
      .filter((item) => item.nome)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    candidatos = aplicarStatusDeTurmaEArquivo(brutos, nomesExistentes);
  } else {
    const analise = analisarTextoParaCandidatosAlunos(textoOriginal, {
      nomesExistentes,
    });
    candidatos = analise.candidatos;
    if (!linhasDescartadas) {
      descartadas = analise.linhasDescartadas;
    }
  }

  return {
    origem: Object.freeze({
      contaSessao: origem?.contaSessao ?? null,
      contaProp: origem?.contaProp ?? null,
      turmaId: origem?.turmaId ?? '',
    }),
    fonte,
    nomeArquivo,
    paginasProcessadas,
    paginasOCR,
    textoOriginal: String(textoOriginal || ''),
    candidatos,
    linhasDescartadas: descartadas,
    confirmado: false,
    versaoRevisao: 1,
  };
}

function recalcularCandidatos(estado, lista, nomesExistentes = []) {
  const existentes =
    nomesExistentes.length > 0
      ? nomesExistentes
      : estado.candidatos
          .filter((c) => c.status === 'ja_cadastrado')
          .map((c) => c.nome);

  const brutos = lista.map((item) => ({
    ...item,
    selecionadoExplicitamente: item.selecionadoExplicitamente,
  }));

  const vistos = new Set();
  const existentesSet = new Set(existentes.map((n) => normalizarNomeAluno(n)));

  return brutos.map((item, idx) => {
    const id = item.id || `cand_${idx + 1}`;
    const nomeLimpo = limparNomeAluno(item.nome);
    const chave = normalizarNomeAluno(nomeLimpo);
    const motivoAmbiguidade =
      item.edicaoManualConfirmada === true
        ? !nomeLimpo
          ? 'Nome vazio.'
          : /\d/.test(nomeLimpo)
            ? 'Linha contém números junto ao nome.'
            : null
        : detectarMotivoAmbiguidadeNome(nomeLimpo);

    let status = 'novo';
    if (!nomeLimpo || motivoAmbiguidade) {
      status = 'ambiguo';
    } else if (existentesSet.has(chave)) {
      status = 'ja_cadastrado';
    } else if (vistos.has(chave)) {
      status = 'duplicado_no_arquivo';
    }

    if (chave && status === 'novo') {
      vistos.add(chave);
    }

    const temEscolhaExplicita = typeof item.selecionadoExplicitamente === 'boolean';
    const selecionado =
      status === 'ja_cadastrado'
        ? false
        : temEscolhaExplicita
          ? item.selecionadoExplicitamente
          : status === 'novo';

    return {
      id,
      nome: nomeLimpo,
      ...(item.dataNascimento ? { dataNascimento: item.dataNascimento } : {}),
      linhaOriginal: item.linhaOriginal || nomeLimpo,
      status,
      selecionado,
      ...(temEscolhaExplicita
        ? { selecionadoExplicitamente: item.selecionadoExplicitamente }
        : {}),
      ...(item.edicaoManualConfirmada ? { edicaoManualConfirmada: true } : {}),
      ...(motivoAmbiguidade ? { motivoAmbiguidade } : {}),
    };
  });
}

export function atualizarCandidatoRevisao(
  estado,
  candidatoId,
  { nome, dataNascimento },
  nomesExistentes = [],
) {
  let novaDataValidada;
  if (dataNascimento !== undefined) {
    const resData = normalizarDataNascimentoManual(dataNascimento);
    if (!resData.valida) {
      throw new Error(resData.erro);
    }
    novaDataValidada = resData.ddMM;
  }

  const prox = estado.candidatos.map((c) => {
    if (c.id !== candidatoId) return c;
    const novoNome = nome !== undefined ? limparNomeAluno(nome) : c.nome;
    const novaData =
      dataNascimento !== undefined ? novaDataValidada : c.dataNascimento;
    return {
      ...c,
      nome: novoNome,
      ...(novaData ? { dataNascimento: novaData } : { dataNascimento: undefined }),
      edicaoManualConfirmada: true,
      ...(typeof c.selecionadoExplicitamente === 'boolean'
        ? { selecionadoExplicitamente: c.selecionadoExplicitamente }
        : {}),
    };
  });

  return {
    ...estado,
    candidatos: recalcularCandidatos(estado, prox, nomesExistentes),
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
}

export function alternarSelecaoCandidato(estado, candidatoId, selecionado) {
  const prox = estado.candidatos.map((c) => {
    if (c.id !== candidatoId || c.status === 'ja_cadastrado') return c;
    const proxSel = typeof selecionado === 'boolean' ? selecionado : !c.selecionado;
    return { ...c, selecionado: proxSel, selecionadoExplicitamente: proxSel };
  });
  return {
    ...estado,
    candidatos: prox,
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
}

export function removerCandidatoRevisao(estado, candidatoId, nomesExistentes = []) {
  const prox = estado.candidatos.filter((c) => c.id !== candidatoId);
  return {
    ...estado,
    candidatos: recalcularCandidatos(estado, prox, nomesExistentes),
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
}

export function adicionarCandidatoManualRevisao(
  estado,
  { nome = '', dataNascimento } = {},
  nomesExistentes = [],
) {
  const nomeLimpo = limparNomeAluno(nome);
  if (!nomeLimpo) {
    return { ...estado, confirmado: false };
  }
  const resData = normalizarDataNascimentoManual(dataNascimento);
  if (!resData.valida) {
    throw new Error(resData.erro);
  }
  const ddMM = resData.ddMM;

  const novo = {
    id: `manual_${estado.versaoRevisao}_${estado.candidatos.length + 1}`,
    nome: nomeLimpo,
    ...(ddMM ? { dataNascimento: ddMM } : {}),
    linhaOriginal: nomeLimpo,
    edicaoManualConfirmada: true,
    selecionadoExplicitamente: true,
  };

  return {
    ...estado,
    candidatos: recalcularCandidatos(
      estado,
      [...estado.candidatos, novo],
      nomesExistentes,
    ),
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
}

export function reanalisarTextoRevisao(
  estado,
  novoTextoOriginal,
  nomesExistentes = [],
) {
  const analise = analisarTextoParaCandidatosAlunos(novoTextoOriginal, {
    nomesExistentes,
  });
  return {
    ...estado,
    textoOriginal: String(novoTextoOriginal || ''),
    candidatos: analise.candidatos,
    linhasDescartadas: analise.linhasDescartadas,
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
}

export function definirConfirmacaoRevisao(estado, confirmado) {
  return {
    ...estado,
    confirmado: Boolean(confirmado),
  };
}

/**
 * Extrai estritamente o contrato { nome, dataNascimento? } para inclusão autorizada na turma.
 * Falha fechado se a revisão não foi explicitamente confirmada ou contiver data inválida.
 */
export function extrairPayloadConfirmadoAlunos(estado) {
  if (!estado || !estado.confirmado) {
    throw new Error('Confirme que revisou a lista antes de adicionar alunos.');
  }

  const vistos = new Set();
  const payload = [];

  for (const cand of estado.candidatos) {
    if (!cand?.selecionado || cand.status === 'ja_cadastrado') continue;
    const nome = limparNomeAluno(cand.nome);
    const chave = normalizarNomeAluno(nome);
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);

    const item = { nome };
    if (
      cand.dataNascimento !== undefined &&
      cand.dataNascimento !== null &&
      String(cand.dataNascimento).trim() !== ''
    ) {
      const ddMM = validarDataNascimentoDDMM(cand.dataNascimento);
      if (!ddMM) {
        throw new Error(
          'Há data de nascimento inválida na lista selecionada. Corrija ou remova a data antes de confirmar.',
        );
      }
      item.dataNascimento = ddMM;
    }
    payload.push(item);
  }

  return payload;
}
