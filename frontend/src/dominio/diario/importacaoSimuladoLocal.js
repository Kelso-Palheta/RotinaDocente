/**
 * Domínio puro — IA-03 B3.2b: Importação local e revisão docente de notas do simulado
 * Camada: src/dominio/diario/
 *
 * Sem dependências de DOM, rede, Storage ou SDKs externos.
 * Reutiliza integralmente prepararImportacaoSimulado e notaMaximaSimulado de importacaoSimulado.js.
 */

import {
  notaMaximaSimulado,
  prepararImportacaoSimulado,
} from './importacaoSimulado.js';

export const LIMITE_IMAGEM_SIMULADO_BYTES = 7 * 1024 * 1024;
export const LIMITE_DOCUMENTO_SIMULADO_BYTES = 15 * 1024 * 1024;
export const LIMITE_PAGINAS_OCR_SIMULADO = 10;

export const EXTENSOES_PLANILHA_SIMULADO = Object.freeze(['xlsx', 'xls', 'csv']);
export const EXTENSOES_DOCUMENTO_SIMULADO = Object.freeze(['pdf']);
export const EXTENSOES_IMAGEM_SIMULADO = Object.freeze(['jpg', 'jpeg', 'png', 'webp']);

const MIME_IMAGEM_PARA_EXT = Object.freeze({
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
});

const MIME_PLANILHA_PARA_EXT = Object.freeze({
  'text/csv': 'csv',
  'application/csv': 'csv',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
});

const PALAVRAS_CABECALHO_DOCUMENTO = [
  'ESCOLA',
  'COLEGIO',
  'SECRETARIA',
  'PREFEITURA',
  'LISTA DE NOTAS',
  'NOTAS DO SIMULADO',
  'BOLETIM',
  'RELATORIO',
  'PROFESSOR',
  'DOCENTE',
  'DISCIPLINA',
  'COMPONENTE CURRICULAR',
  'TURMA',
  'ANO LETIVO',
  'NOME DO ALUNO',
  'NOME COMPLETO',
];

const PALAVRAS_COLUNA_SUSPEITA = [
  'TOTAL',
  'SOMA',
  'SOMATORIO',
  'MEDIA',
  'ATIVIDADE',
  'ATIVIDADES',
  'ATIV',
  'RECUPERACAO',
  'RECUP',
  'PARCIAL',
  'BONUS',
];

const MARCADORES_AUSENCIA = new Set([
  '-',
  '—',
  '–',
  'AUSENTE',
  'FALTANTE',
  'FALTOU',
  'NA',
  'N/A',
  'SEM',
  'S/N',
  'VAZIO',
  'BRANCO',
]);

function semAcentosUpper(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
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
 * Valida formato e limite de tamanho de um arquivo antes da leitura local.
 * Não inclui nome do arquivo nem dados pessoais em mensagens de erro.
 */
export function validarArquivoImportacaoSimulado({
  nome = '',
  tipo = '',
  tamanhoBytes = 0,
} = {}) {
  const extNome = extrairExtensao(nome);
  const tipoNorm = String(tipo || '').toLowerCase().trim();
  const ext =
    extNome ||
    MIME_IMAGEM_PARA_EXT[tipoNorm] ||
    MIME_PLANILHA_PARA_EXT[tipoNorm] ||
    (tipoNorm === 'application/pdf' ? 'pdf' : '');

  let categoria = null;
  let limite = LIMITE_DOCUMENTO_SIMULADO_BYTES;
  let limiteMB = 15;

  if (EXTENSOES_PLANILHA_SIMULADO.includes(ext)) {
    categoria = 'planilha';
  } else if (
    EXTENSOES_DOCUMENTO_SIMULADO.includes(ext) ||
    (!extNome && tipoNorm === 'application/pdf')
  ) {
    categoria = 'pdf';
  } else if (EXTENSOES_IMAGEM_SIMULADO.includes(ext)) {
    categoria = 'imagem';
    limite = LIMITE_IMAGEM_SIMULADO_BYTES;
    limiteMB = 7;
  }

  if (!categoria) {
    return {
      valido: false,
      categoria: null,
      extensao: ext,
      motivo: 'Formato não suportado. Use planilha (.xlsx, .xls, .csv), PDF ou imagem (.jpg, .png, .webp).',
    };
  }

  const bytes = Number(tamanhoBytes || 0);
  if (!Number.isFinite(bytes) || bytes < 0) {
    return {
      valido: false,
      categoria,
      extensao: ext,
      motivo: 'Tamanho de arquivo inválido.',
    };
  }

  if (bytes > limite) {
    return {
      valido: false,
      categoria,
      extensao: ext,
      motivo:
        categoria === 'imagem'
          ? `A imagem excede o limite de ${limiteMB} MB para OCR local.`
          : `O documento excede o limite de ${limiteMB} MB para processamento local.`,
    };
  }

  return { valido: true, categoria, extensao: ext, motivo: null };
}

/**
 * Valida bimestre e todos os arquivos de um lote antes de iniciar processamento custoso.
 */
export function validarLoteArquivosImportacaoSimulado(arquivos, bimestre) {
  if (!['1', '2', '3', '4'].includes(String(bimestre))) {
    return {
      valido: false,
      motivo: 'Selecione um bimestre válido (1º ao 4º) antes de importar.',
      categorias: [],
    };
  }
  if (!Array.isArray(arquivos) || arquivos.length === 0) {
    return {
      valido: false,
      motivo: 'Selecione pelo menos um arquivo válido (planilha, PDF ou imagem).',
      categorias: [],
    };
  }

  const categorias = [];
  for (const arq of arquivos) {
    const res = validarArquivoImportacaoSimulado({
      nome: arq?.name ?? arq?.nome ?? '',
      tipo: arq?.type ?? arq?.tipo ?? '',
      tamanhoBytes: arq?.size ?? arq?.tamanhoBytes ?? 0,
    });
    if (!res.valido) {
      return { valido: false, motivo: res.motivo, categorias: [] };
    }
    categorias.push(res.categoria);
  }

  return { valido: true, motivo: null, categorias };
}

/**
 * Assinatura determinística de turma, roster, escala e notas existentes no bimestre.
 */
export function gerarAssinaturaContextoTurma(turma, bimestre) {
  if (!turma) return '';
  const b = String(bimestre ?? '');
  const max = notaMaximaSimulado(turma, b);
  const alunosOrdenados = [...(turma.alunos || [])]
    .map((a) => `${a?.id ?? ''}:${semAcentosUpper(a?.nome ?? '')}`)
    .sort()
    .join('|');
  const notasBimestre = turma.bimestres?.[b]?.notas || {};
  const notasOrdenadas = [...(turma.alunos || [])]
    .map((a) => {
      const val = notasBimestre[a?.id]?.simulado;
      return `${a?.id ?? ''}:${val === undefined || val === null ? '' : String(val)}`;
    })
    .sort()
    .join('|');

  return `${turma.id || ''}|b:${b}|max:${max}|alunos:[${alunosOrdenados}]|notas:[${notasOrdenadas}]`;
}

/**
 * Assinatura leve dos arquivos selecionados (sem guardar bytes).
 */
export function gerarAssinaturaArquivos(arquivos = []) {
  return (arquivos || [])
    .map(
      (a) =>
        `${String(a?.name ?? a?.nome ?? '')}|${Number(a?.size ?? a?.tamanhoBytes ?? 0)}|${Number(a?.lastModified ?? 0)}`,
    )
    .join(';');
}

function detectarOutroPeriodoTexto(linhasTexto = [], bimestreDestino) {
  const destino = String(bimestreDestino ?? '');
  for (const linha of linhasTexto) {
    const limpa = semAcentosUpper(linha);
    const m1 = limpa.match(/\b([1-4])\s*(?:O|º|°)?\s*BIMESTRE\b/);
    const m2 = limpa.match(/\bBIMESTRE\s*[:\-]?\s*([1-4])\b/);
    const encontrado = m1?.[1] || m2?.[1] || null;
    if (encontrado && encontrado !== destino) {
      return {
        encontrado,
        destino,
        mensagem: `O documento menciona o ${encontrado}º bimestre, mas o destino atual é o ${destino}º bimestre. Confira antes de importar.`,
      };
    }
  }
  return null;
}

function ehLinhaCabecalhoPura(linha) {
  const norm = semAcentosUpper(linha);
  if (!norm) return true;
  if (PALAVRAS_CABECALHO_DOCUMENTO.some((p) => norm.includes(p))) {
    // Se contiver número decimal isolado no final tipo "TURMA...", ainda é cabeçalho;
    // só trata como cabeçalho quando não parece claramente "NOME ALUNO 7,5" sem palavras-chave
    const temDecimalFinal = /\d+[.,]\d+\s*$/.test(norm);
    if (!temDecimalFinal || norm.includes('BIMESTRE') || norm.includes('ESCOLA') || norm.includes('TURMA')) {
      return true;
    }
  }
  if (/^(?:NOME(?:\s+COMPLETO)?)\s+(?:NOTA|SIMULADO|PONTOS?)$/i.test(norm)) {
    return true;
  }
  return false;
}

function ehTokenDeNotaOuMarcador(token) {
  const t = String(token || '').trim();
  if (!t) return false;
  if (MARCADORES_AUSENCIA.has(semAcentosUpper(t))) return true;
  if (/^=/.test(t)) return true;
  if (/^[+-]?\d+(?:[.,]\d+)?%?$/.test(t)) return true;
  if (/^\d+(?:[.,]\d+)?\/\d+(?:[.,]\d+)?$/.test(t)) return true;
  return false;
}

function parsearLinhaTextoSimulado(linhaBruta) {
  const brutaSemQuebra = String(linhaBruta || '').replace(/[\r\n]+/g, '');
  const originalCompacta = brutaSemQuebra.replace(/\s+/g, ' ').trim();
  if (!originalCompacta) return { tipo: 'descartada', motivo: 'linha_vazia' };
  if (ehLinhaCabecalhoPura(originalCompacta)) {
    return { tipo: 'descartada', motivo: 'cabecalho_ou_metadado' };
  }

  // Separação por delimitadores explícitos (tab, ;, |) preservando todas as colunas e posições vazias
  if (/[;\t|]/.test(brutaSemQuebra)) {
    const colunas = brutaSemQuebra
      .split(/[;\t|]/)
      .map((c) => c.replace(/[ ]+/g, ' ').trim());
    const semIndice =
      colunas.length >= 2 &&
      /^\d{1,3}[.)]?$/.test(colunas[0]) &&
      /[A-Za-zÀ-ÿ]/.test(colunas[1] || '')
        ? colunas.slice(1)
        : colunas;

    if (semIndice.length === 2) {
      const nomeParte = semIndice[0]
        .replace(/^\d{1,3}\s*[.)\-–—]\s+(?=[A-Za-zÀ-ÿ])/, '')
        .trim();
      const valorToken = semIndice[1];
      if (!nomeParte || !/[A-Za-zÀ-ÿ]/.test(nomeParte)) {
        return { tipo: 'descartada', motivo: 'sem_nome_legivel' };
      }
      if (/^=/.test(valorToken)) {
        return {
          tipo: 'registro',
          nome: nomeParte,
          notaBruta: '',
          formula: valorToken,
          valorCacheado: null,
          bloqueioManual: null,
        };
      }
      if (valorToken === '' || semAcentosUpper(valorToken) === 'SEM NOTA' || MARCADORES_AUSENCIA.has(semAcentosUpper(valorToken))) {
        return {
          tipo: 'registro',
          nome: nomeParte,
          notaBruta: '',
          formula: null,
          valorCacheado: null,
          bloqueioManual: null,
        };
      }
      if (/\s+/.test(valorToken)) {
        return {
          tipo: 'registro',
          nome: nomeParte,
          notaBruta: '',
          formula: null,
          valorCacheado: null,
          bloqueioManual: 'tabela_ambigua',
          linhaBruta: originalCompacta,
        };
      }
      return {
        tipo: 'registro',
        nome: nomeParte,
        notaBruta: valorToken,
        formula: null,
        valorCacheado: null,
        bloqueioManual: null,
      };
    }

    const primeiroNome = semIndice.find((c) => /[A-Za-zÀ-ÿ]/.test(c)) || '';
    const nomeLimpo = primeiroNome
      .replace(/^\d{1,3}\s*[.)\-–—]\s+(?=[A-Za-zÀ-ÿ])/, '')
      .trim();
    if (nomeLimpo) {
      return {
        tipo: 'registro',
        nome: nomeLimpo,
        notaBruta: '',
        formula: null,
        valorCacheado: null,
        bloqueioManual: 'tabela_ambigua',
        linhaBruta: originalCompacta,
      };
    }
    return { tipo: 'descartada', motivo: 'sem_nome_legivel' };
  }

  // Remove índice ordinal opcional de lista (ex.: "1. ANA LUCIA 7,5", "02 - ANA 8")
  const semOrdem = originalCompacta.replace(/^\d{1,3}\s*[.)\-–—]\s+(?=[A-Za-zÀ-ÿ])/, '');
  // Aceita separador ":" ou " - " único antes da nota final (ex.: "ANA LUCIA - 7,5")
  const tokens = semOrdem.split(' ').filter(Boolean);
  if (tokens.length === 0) return { tipo: 'descartada', motivo: 'linha_vazia' };

  let idxInicioCauda = tokens.length;
  for (let i = 0; i < tokens.length; i += 1) {
    if (i > 0 && ehTokenDeNotaOuMarcador(tokens[i])) {
      idxInicioCauda = i;
      break;
    }
  }

  // Se houver texto antes da cauda com separador "-" ou ":" isolado no final do nome
  const nomeTokens = tokens.slice(0, idxInicioCauda);
  while (nomeTokens.length > 0 && /^[:\-–—]$/.test(nomeTokens[nomeTokens.length - 1])) {
    nomeTokens.pop();
  }
  const nome = nomeTokens.join(' ').trim();
  const cauda = tokens.slice(idxInicioCauda);

  if (!nome || !/[A-Za-zÀ-ÿ]/.test(nome)) {
    return { tipo: 'descartada', motivo: 'sem_nome_legivel' };
  }

  if (cauda.length === 0) {
    return {
      tipo: 'registro',
      nome,
      notaBruta: '',
      formula: null,
      valorCacheado: null,
      bloqueioManual: 'tabela_ambigua',
      linhaBruta: originalCompacta,
    };
  }

  if (cauda.length === 1) {
    const token = cauda[0];
    if (/^=/.test(token)) {
      return {
        tipo: 'registro',
        nome,
        notaBruta: '',
        formula: token,
        valorCacheado: null,
        bloqueioManual: null,
      };
    }
    const notaBruta = MARCADORES_AUSENCIA.has(semAcentosUpper(token)) ? '' : token;
    return {
      tipo: 'registro',
      nome,
      notaBruta,
      formula: null,
      valorCacheado: null,
      bloqueioManual: null,
    };
  }

  if (cauda.length === 2 && semAcentosUpper(cauda.join(' ')) === 'SEM NOTA') {
    return {
      tipo: 'registro',
      nome,
      notaBruta: '',
      formula: null,
      valorCacheado: null,
      bloqueioManual: null,
    };
  }

  // Múltiplas colunas numéricas ou texto ambíguo após o nome -> exige revisão manual!
  return {
    tipo: 'registro',
    nome,
    notaBruta: '',
    formula: null,
    valorCacheado: null,
    bloqueioManual: 'tabela_ambigua',
    linhaBruta: originalCompacta,
  };
}

/**
 * Analisa texto extraído de PDF/OCR localmente para gerar candidatos rastreáveis por página/linha,
 * sem inventar tabelas em linhas ambíguas nem converter ausência em zero.
 */
export function analisarTextoSimuladoLocal(
  texto,
  { paginas = null, nomeArquivo = 'documento', fonte = 'texto_local', bimestreDestino } = {},
) {
  const paginasNormalizadas =
    Array.isArray(paginas) && paginas.length > 0
      ? paginas.map((p, idx) => ({
          numero: Number(p?.numero || idx + 1),
          texto: String(p?.texto || ''),
        }))
      : [{ numero: 1, texto: String(texto || '') }];

  const todasLinhas = [];
  const registros = [];
  const linhasDescartadas = [];

  for (const pagina of paginasNormalizadas) {
    const linhasPagina = pagina.texto.split(/\r?\n/);
    linhasPagina.forEach((linha, idx) => {
      todasLinhas.push(linha);
      const parsed = parsearLinhaTextoSimulado(linha);
      if (parsed.tipo === 'descartada') {
        if (String(linha || '').trim()) {
          linhasDescartadas.push({
            nomeArquivo,
            pagina: pagina.numero,
            linhaOrigem: idx + 1,
            linha: String(linha).trim(),
            motivo: parsed.motivo,
          });
        }
        return;
      }

      registros.push({
        nomeArquivo,
        fonte,
        pagina: pagina.numero,
        linhaOrigem: idx + 1,
        nome: parsed.nome,
        notaBruta: parsed.notaBruta,
        formula: parsed.formula || null,
        valorCacheado: parsed.valorCacheado ?? null,
        formulaRevisada: false,
        bloqueioManual: parsed.bloqueioManual || null,
        linhaBruta: parsed.linhaBruta || String(linha).trim(),
      });
    });
  }

  const alertaPeriodo = detectingPeriodHelper(todasLinhas, bimestreDestino);

  return {
    registros,
    linhasDescartadas,
    alertaPeriodo,
  };
}

function detectingPeriodHelper(linhas, bimestreDestino) {
  return detectarOutroPeriodoTexto(linhas, bimestreDestino);
}

function extrairTextoCelula(celula) {
  if (celula === null || celula === undefined) return '';
  if (typeof celula === 'object') {
    if (celula.tipo === 'formula') {
      return String(celula.formula || '');
    }
    if (celula.vazio) return '';
    return String(celula.textoExibicao ?? celula.valorBruto ?? '').trim();
  }
  return String(celula).trim();
}

function verificarCabecalhoSuspeito(aba, linhaCabecalho, colunaNota) {
  if (!aba || colunaNota === null || colunaNota === undefined) return null;
  const idxCabecalho = Number(linhaCabecalho || 0) - 1;
  if (idxCabecalho < 0 || !aba.linhas?.[idxCabecalho]) return null;
  const celulaCabecalho = aba.linhas[idxCabecalho][colunaNota];
  const titulo = extrairTextoCelula(celulaCabecalho);
  const norm = semAcentosUpper(titulo);
  if (!norm) return null;
  if (PALAVRAS_COLUNA_SUSPEITA.some((p) => norm.includes(p)) && !norm.includes('SIMULADO')) {
    return `A coluna "${titulo}" parece representar total, média, atividade ou recuperação. Confirme antes de aplicar.`;
  }
  return null;
}

function extrairRegistrosDaAbaMapeada(arquivoDescriptor, bimestreDestino) {
  if (
    !arquivoDescriptor ||
    arquivoDescriptor.abaSelecionada === null ||
    arquivoDescriptor.colunaNome === null ||
    arquivoDescriptor.colunaNota === null
  ) {
    return { registros: [], alertaPeriodo: null, avisoColunaNota: null };
  }

  const aba = (arquivoDescriptor.abas || []).find(
    (a) => a.nome === arquivoDescriptor.abaSelecionada,
  );
  if (!aba) {
    return { registros: [], alertaPeriodo: null, avisoColunaNota: null };
  }

  const linhasTopo = [];
  const limiteTopo = Math.min(aba.linhas.length, Math.max(1, Number(arquivoDescriptor.linhaCabecalho || 1)));
  for (let r = 0; r < limiteTopo; r += 1) {
    linhasTopo.push((aba.linhas[r] || []).map(extrairTextoCelula).join(' '));
  }
  const alertaPeriodo = detectarOutroPeriodoTexto(linhasTopo, bimestreDestino);
  const avisoColunaNota = verificarCabecalhoSuspeito(
    aba,
    arquivoDescriptor.linhaCabecalho,
    arquivoDescriptor.colunaNota,
  );

  const inicioIdx = Math.max(0, Number(arquivoDescriptor.linhaInicioDados || 2) - 1);
  const registros = [];

  for (let i = inicioIdx; i < aba.linhas.length; i += 1) {
    const row = aba.linhas[i] || [];
    const celNome = row[arquivoDescriptor.colunaNome];
    const celNota = row[arquivoDescriptor.colunaNota];
    const nome = extrairTextoCelula(celNome);

    const notaEhObjeto = celNota && typeof celNota === 'object';
    const temFormula =
      (notaEhObjeto && (celNota.tipo === 'formula' || Boolean(celNota.formula))) ||
      (!notaEhObjeto && /^=/.test(String(celNota ?? '').trim()));

    const notaVazia = notaEhObjeto
      ? Boolean(celNota.vazio)
      : celNota === undefined || celNota === null || String(celNota).trim() === '';

    if (!nome && (notaVazia && !temFormula)) {
      continue;
    }

    if (temFormula) {
      const formula = notaEhObjeto ? celNota.formula || '' : String(celNota).trim();
      const valorCacheado = notaEhObjeto ? celNota.valorCacheado ?? null : null;
      registros.push({
        nomeArquivo: arquivoDescriptor.nomeArquivo,
        fonte: arquivoDescriptor.fonte,
        aba: aba.nome,
        pagina: 1,
        linhaOrigem: i + 1,
        nome,
        notaBruta: '',
        formula: formula || '=',
        valorCacheado,
        formulaRevisada: false,
        bloqueioManual: null,
      });
      continue;
    }

    let notaBruta = '';
    if (!notaVazia) {
      if (notaEhObjeto) {
        if (typeof celNota.valorBruto === 'number') {
          notaBruta = celNota.valorBruto;
        } else {
          const texto = String(celNota.valorBruto ?? celNota.textoExibicao ?? '').trim();
          notaBruta = MARCADORES_AUSENCIA.has(semAcentosUpper(texto)) ? '' : texto;
        }
      } else if (typeof celNota === 'number') {
        notaBruta = celNota;
      } else {
        const texto = String(celNota).trim();
        notaBruta = MARCADORES_AUSENCIA.has(semAcentosUpper(texto)) ? '' : texto;
      }
    }

    registros.push({
      nomeArquivo: arquivoDescriptor.nomeArquivo,
      fonte: arquivoDescriptor.fonte,
      aba: aba.nome,
      pagina: 1,
      linhaOrigem: i + 1,
      nome,
      notaBruta,
      formula: null,
      valorCacheado: null,
      formulaRevisada: false,
      bloqueioManual: null,
    });
  }

  return { registros, alertaPeriodo, avisoColunaNota };
}

function normalizarCandidatoEntrada(registro, id) {
  return {
    id,
    arquivoId: registro.arquivoId || 'manual',
    nomeArquivo: registro.nomeArquivo || 'manual',
    fonte: registro.fonte || 'manual',
    aba: registro.aba || null,
    pagina: Number(registro.pagina || 1),
    linhaOrigem: Number(registro.linhaOrigem || 1),
    nome: String(registro.nome ?? ''),
    notaBruta:
      registro.notaBruta === 0 || typeof registro.notaBruta === 'number'
        ? registro.notaBruta
        : String(registro.notaBruta ?? ''),
    formula: registro.formula || null,
    valorCacheado: registro.valorCacheado ?? null,
    formulaRevisada: Boolean(registro.formulaRevisada),
    bloqueioManual: registro.bloqueioManual || null,
    linhaBruta: registro.linhaBruta || '',
    selecionadoExplicitamente:
      typeof registro.selecionadoExplicitamente === 'boolean'
        ? registro.selecionadoExplicitamente
        : null,
    alunoId: null,
    alunoNome: null,
    nota: null,
    notaAtual: undefined,
    situacao: 'nota_invalida',
    selecionado: false,
  };
}

function recalcularRevisao(estado, turma, bimestre) {
  const b = String(bimestre ?? estado.bimestre ?? '');
  const arquivos = estado.arquivos || [];
  const temMapeamentoPendente = arquivos.some(
    (a) =>
      a.ehPlanilha &&
      (a.abaSelecionada === null || a.colunaNome === null || a.colunaNota === null),
  );
  const temPeriodoPendente = arquivos.some(
    (a) => Boolean(a.alertaPeriodo) && !a.periodoConferido,
  );
  const temColunaSuspeitaPendente = arquivos.some(
    (a) => Boolean(a.avisoColunaNota) && !a.colunaNotaSuspeitaConfirmada,
  );

  const candidatosOrig = estado.candidatos || [];
  const registrosParaDominio = candidatosOrig.map((c) => {
    const bloqueadoLocalmente =
      (Boolean(c.formula) && !c.formulaRevisada) || Boolean(c.bloqueioManual);
    return {
      nome: c.nome,
      nota: bloqueadoLocalmente ? null : c.notaBruta === '' ? null : c.notaBruta,
    };
  });

  const avaliacoes = prepararImportacaoSimulado(registrosParaDominio, turma, b);

  const candidatos = candidatosOrig.map((c, idx) => {
    const av = avaliacoes[idx] || {
      nome: c.nome,
      alunoId: null,
      alunoNome: null,
      nota: null,
      notaAtual: undefined,
      situacao: 'nota_invalida',
    };

    let situacao = av.situacao;
    if (c.formula && !c.formulaRevisada) {
      if (situacao === 'nota_invalida' || situacao === 'nota_existente') {
        situacao = 'formula_nao_revisada';
      }
    } else if (c.bloqueioManual === 'tabela_ambigua') {
      if (situacao === 'nota_invalida' || situacao === 'nota_existente') {
        situacao = 'tabela_ambigua';
      }
    }

    const selecionado =
      situacao === 'pronto'
        ? c.selecionadoExplicitamente !== false
        : false;

    return {
      ...c,
      alunoId: av.alunoId,
      alunoNome: av.alunoNome,
      nota: situacao === 'formula_nao_revisada' || situacao === 'tabela_ambigua' ? null : av.nota,
      notaAtual: av.notaAtual,
      situacao,
      selecionado,
    };
  });

  return {
    ...estado,
    bimestre: b,
    contextoAssinatura: gerarAssinaturaContextoTurma(turma, b),
    temMapeamentoPendente,
    temPeriodoPendente,
    temColunaSuspeitaPendente,
    candidatos,
  };
}

/**
 * Cria estado inicial imutável de revisão local para um lote de arquivos.
 * Confirmação sempre começa false e nenhuma planilha tem aba/colunas selecionadas silenciosamente.
 */
export function criarEstadoRevisaoSimulado({
  origem = {},
  arquivos = [],
  turma,
  bimestre,
} = {}) {
  let seqCand = 0;
  const candidatos = [];
  const linhasDescartadas = [];

  const descritoresArquivos = (arquivos || []).map((arq, idx) => {
    const id = arq.id || `arq_${idx + 1}`;
    const ehPlanilha =
      Array.isArray(arq.abas) || ['xlsx', 'xls', 'csv'].includes(arq.fonte);

    if (ehPlanilha) {
      return {
        id,
        nomeArquivo: arq.nomeArquivo || `planilha_${idx + 1}`,
        fonte: arq.fonte || 'xlsx',
        ehPlanilha: true,
        abas: (arq.abas || []).map((aba) => ({
          nome: String(aba?.nome || 'Planilha'),
          linhas: Array.isArray(aba?.linhas) ? aba.linhas : [],
        })),
        delimitador: arq.delimitador || null,
        textoBruto: arq.textoBruto || null,
        abaSelecionada: null,
        linhaCabecalho: Number(arq.linhaCabecalho ?? 1),
        linhaInicioDados: Number(arq.linhaInicioDados ?? 2),
        colunaNome: null,
        colunaNota: null,
        avisoColunaNota: null,
        colunaNotaSuspeitaConfirmada: false,
        alertaPeriodo: null,
        periodoConferido: false,
        textoOriginal: '',
        linhasDescartadas: [],
      };
    }

    const registrosDiretos = Array.isArray(arq.registrosDiretos)
      ? arq.registrosDiretos
      : null;

    if (registrosDiretos) {
      for (const reg of registrosDiretos) {
        seqCand += 1;
        candidatos.push(
          normalizarCandidatoEntrada(
            {
              ...reg,
              arquivoId: id,
              nomeArquivo: arq.nomeArquivo || 'documento',
              fonte: arq.fonte || 'local',
              notaBruta: reg.notaBruta !== undefined ? reg.notaBruta : reg.nota ?? '',
            },
            `cand_${seqCand}`,
          ),
        );
      }
      return {
        id,
        nomeArquivo: arq.nomeArquivo || `documento_${idx + 1}`,
        fonte: arq.fonte || 'local',
        ehPlanilha: false,
        alertaPeriodo: null,
        periodoConferido: false,
        textoOriginal: arq.textoOriginal || '',
        paginas: arq.paginas || [],
        linhasDescartadas: [],
      };
    }

    const analise = analisarTextoSimuladoLocal(arq.textoOriginal || '', {
      paginas: arq.paginas,
      nomeArquivo: arq.nomeArquivo || `documento_${idx + 1}`,
      fonte: arq.fonte || 'texto_local',
      bimestreDestino: bimestre,
    });

    for (const d of analise.linhasDescartadas) {
      linhasDescartadas.push(d);
    }

    for (const reg of analise.registros) {
      seqCand += 1;
      candidatos.push(
        normalizarCandidatoEntrada({ ...reg, arquivoId: id }, `cand_${seqCand}`),
      );
    }

    return {
      id,
      nomeArquivo: arq.nomeArquivo || `documento_${idx + 1}`,
      fonte: arq.fonte || 'texto_local',
      ehPlanilha: false,
      alertaPeriodo: analise.alertaPeriodo,
      periodoConferido: false,
      textoOriginal: String(arq.textoOriginal || ''),
      paginas: arq.paginas || [],
      linhasDescartadas: analise.linhasDescartadas,
    };
  });

  const estadoBase = {
    origem: Object.freeze({
      contaSessao: origem?.contaSessao ?? null,
      contaProp: origem?.contaProp ?? null,
      turmaId: origem?.turmaId ?? turma?.id ?? '',
      bimestre: String(origem?.bimestre ?? bimestre ?? ''),
      assinaturaArquivos: origem?.assinaturaArquivos ?? '',
      operacao: Number(origem?.operacao ?? 0),
    }),
    bimestre: String(bimestre ?? ''),
    arquivos: descritoresArquivos,
    candidatos,
    linhasDescartadas,
    confirmado: false,
    versaoRevisao: 1,
    proximoId: seqCand + 1,
  };

  return recalcularRevisao(estadoBase, turma, bimestre);
}

function substituirCandidatosDoArquivo(estado, arquivoId, novosRegistros) {
  let proximoId = Number(estado.proximoId || 1);
  const outros = (estado.candidatos || []).filter((c) => c.arquivoId !== arquivoId);
  const adicionados = novosRegistros.map((reg) => {
    const id = `cand_${proximoId}`;
    proximoId += 1;
    return normalizarCandidatoEntrada({ ...reg, arquivoId }, id);
  });

  // Mantém ordenação relativa simples por arquivo
  const ordemArquivos = new Map((estado.arquivos || []).map((a, idx) => [a.id, idx]));
  const combinados = [...outros, ...adicionados].sort((a, b) => {
    const oa = ordemArquivos.get(a.arquivoId) ?? 9999;
    const ob = ordemArquivos.get(b.arquivoId) ?? 9999;
    if (oa !== ob) return oa - ob;
    return 0;
  });

  return { combinados, proximoId };
}

/**
 * Seleciona explicitamente uma aba da planilha, limpando seleções de coluna anteriores.
 */
export function selecionarAbaArquivoSimulado(estado, arquivoId, nomeAba, turma, bimestre) {
  const arquivos = (estado.arquivos || []).map((a) => {
    if (a.id !== arquivoId || !a.ehPlanilha) return a;
    const existe = a.abas.some((aba) => aba.nome === nomeAba);
    if (!existe) {
      throw new Error('A aba selecionada não existe nesta planilha.');
    }
    return {
      ...a,
      abaSelecionada: nomeAba,
      colunaNome: null,
      colunaNota: null,
      avisoColunaNota: null,
      colunaNotaSuspeitaConfirmada: false,
      alertaPeriodo: null,
      periodoConferido: false,
    };
  });

  const candidatosSemArquivo = (estado.candidatos || []).filter(
    (c) => c.arquivoId !== arquivoId,
  );

  return recalcularRevisao(
    {
      ...estado,
      arquivos,
      candidatos: candidatosSemArquivo,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

/**
 * Configura linha de cabeçalho, linha de início e colunas de nome e nota para um arquivo de planilha.
 */
export function configurarMapeamentoArquivoSimulado(
  estado,
  arquivoId,
  {
    linhaCabecalho,
    linhaInicioDados,
    colunaNome,
    colunaNota,
    confirmarColunaSuspeita = false,
  },
  turma,
  bimestre,
) {
  let arquivoAtualizado = null;
  const arquivos = (estado.arquivos || []).map((a) => {
    if (a.id !== arquivoId || !a.ehPlanilha) return a;
    if (a.abaSelecionada === null) {
      throw new Error('Selecione primeiro a aba da planilha.');
    }

    const nextCabecalho =
      linhaCabecalho !== undefined ? Math.max(0, Number(linhaCabecalho)) : a.linhaCabecalho;
    const nextInicio =
      linhaInicioDados !== undefined
        ? Math.max(1, Number(linhaInicioDados))
        : a.linhaInicioDados;
    const nextColNome = colunaNome !== undefined ? colunaNome : a.colunaNome;
    const nextColNota = colunaNota !== undefined ? colunaNota : a.colunaNota;

    if (
      nextColNome !== null &&
      nextColNota !== null &&
      Number(nextColNome) === Number(nextColNota)
    ) {
      throw new Error('As colunas de nome e nota devem ser distintas.');
    }

    const rascunho = {
      ...a,
      linhaCabecalho: nextCabecalho,
      linhaInicioDados: nextInicio,
      colunaNome: nextColNome === null ? null : Number(nextColNome),
      colunaNota: nextColNota === null ? null : Number(nextColNota),
      colunaNotaSuspeitaConfirmada:
        nextColNota !== a.colunaNota
          ? Boolean(confirmarColunaSuspeita)
          : Boolean(confirmarColunaSuspeita || a.colunaNotaSuspeitaConfirmada),
    };

    arquivoAtualizado = rascunho;
    return rascunho;
  });

  if (!arquivoAtualizado) return estado;

  const extracao = extrairRegistrosDaAbaMapeada(arquivoAtualizado, bimestre ?? estado.bimestre);
  const arquivosFinais = arquivos.map((a) =>
    a.id === arquivoId
      ? {
          ...a,
          alertaPeriodo: extracao.alertaPeriodo,
          avisoColunaNota: extracao.avisoColunaNota,
          periodoConferido:
            extracao.alertaPeriodo?.encontrado === a.alertaPeriodo?.encontrado
              ? a.periodoConferido
              : false,
        }
      : a,
  );

  const { combinados, proximoId } = substituirCandidatosDoArquivo(
    { ...estado, arquivos: arquivosFinais },
    arquivoId,
    extracao.registros,
  );

  return recalcularRevisao(
    {
      ...estado,
      arquivos: arquivosFinais,
      candidatos: combinados,
      proximoId,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

/**
 * Atualiza abas reparseadas após troca explícita de delimitador CSV, sem alterar outros arquivos.
 */
export function alterarDelimitadorCsvSimulado(
  estado,
  arquivoId,
  novoDelimitador,
  novasAbas,
  turma,
  bimestre,
) {
  const arquivos = (estado.arquivos || []).map((a) => {
    if (a.id !== arquivoId || !a.ehPlanilha) return a;
    return {
      ...a,
      delimitador: novoDelimitador,
      abas: (novasAbas || []).map((aba) => ({
        nome: String(aba?.nome || 'CSV'),
        linhas: Array.isArray(aba?.linhas) ? aba.linhas : [],
      })),
      colunaNome: null,
      colunaNota: null,
      avisoColunaNota: null,
      colunaNotaSuspeitaConfirmada: false,
      alertaPeriodo: null,
      periodoConferido: false,
    };
  });

  const candidatosSemArquivo = (estado.candidatos || []).filter(
    (c) => c.arquivoId !== arquivoId,
  );

  return recalcularRevisao(
    {
      ...estado,
      arquivos,
      candidatos: candidatosSemArquivo,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

/**
 * Reanalisa texto editado manualmente pelo docente para um documento PDF/OCR.
 */
export function reanalisarTextoArquivoSimulado(
  estado,
  arquivoId,
  novoTexto,
  turma,
  bimestre,
) {
  const arquivo = (estado.arquivos || []).find((a) => a.id === arquivoId);
  if (!arquivo) return estado;

  const analise = analisarTextoSimuladoLocal(novoTexto, {
    nomeArquivo: arquivo.nomeArquivo,
    fonte: arquivo.fonte,
    bimestreDestino: bimestre ?? estado.bimestre,
  });

  const arquivos = (estado.arquivos || []).map((a) =>
    a.id === arquivoId
      ? {
          ...a,
          textoOriginal: String(novoTexto || ''),
          alertaPeriodo: analise.alertaPeriodo,
          periodoConferido: false,
          linhasDescartadas: analise.linhasDescartadas,
        }
      : a,
  );

  const { combinados, proximoId } = substituirCandidatosDoArquivo(
    { ...estado, arquivos },
    arquivoId,
    analise.registros,
  );

  return recalcularRevisao(
    {
      ...estado,
      arquivos,
      candidatos: combinados,
      proximoId,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

/**
 * Registra conferência explícita quando o documento cita outro bimestre ou coluna suspeita.
 */
export function confirmarPeriodoArquivoSimulado(
  estado,
  arquivoId,
  conferido,
  turma = null,
  bimestre = undefined,
) {
  const arquivos = (estado.arquivos || []).map((a) =>
    a.id === arquivoId ? { ...a, periodoConferido: Boolean(conferido) } : a,
  );
  const proximo = {
    ...estado,
    arquivos,
    temPeriodoPendente: arquivos.some(
      (a) => Boolean(a.alertaPeriodo) && !a.periodoConferido,
    ),
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
  return turma
    ? recalcularRevisao(proximo, turma, bimestre ?? estado.bimestre)
    : proximo;
}

export function confirmarColunaSuspeitaArquivoSimulado(
  estado,
  arquivoId,
  conferido,
  turma = null,
  bimestre = undefined,
) {
  const arquivos = (estado.arquivos || []).map((a) =>
    a.id === arquivoId ? { ...a, colunaNotaSuspeitaConfirmada: Boolean(conferido) } : a,
  );
  const proximo = {
    ...estado,
    arquivos,
    temColunaSuspeitaPendente: arquivos.some(
      (a) => Boolean(a.avisoColunaNota) && !a.colunaNotaSuspeitaConfirmada,
    ),
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
  return turma
    ? recalcularRevisao(proximo, turma, bimestre ?? estado.bimestre)
    : proximo;
}

/**
 * Alterna seleção explícita de um candidato, invalidando confirmação e preservando escolha em recálculos.
 */
export function alternarSelecaoCandidatoSimulado(estado, candidatoId, selecionado) {
  const candidatos = (estado.candidatos || []).map((c) => {
    if (c.id !== candidatoId) return c;
    if (c.situacao !== 'pronto') {
      return { ...c, selecionado: false, selecionadoExplicitamente: false };
    }
    const marcado = Boolean(selecionado);
    return {
      ...c,
      selecionado: marcado,
      selecionadoExplicitamente: marcado,
    };
  });

  return {
    ...estado,
    candidatos,
    confirmado: false,
    versaoRevisao: estado.versaoRevisao + 1,
  };
}

/**
 * Edita nome e/ou nota de uma linha em revisão, liberando bloqueio de fórmula/tabela ambígua
 * ao revisar e preservando escolhas explícitas das demais linhas.
 */
export function atualizarCandidatoSimulado(
  estado,
  candidatoId,
  { nome, notaBruta },
  turma,
  bimestre,
) {
  const candidatos = (estado.candidatos || []).map((c) => {
    if (c.id !== candidatoId) return c;
    const next = { ...c };
    if (nome !== undefined) {
      next.nome = String(nome);
    }
    if (notaBruta !== undefined) {
      next.notaBruta =
        notaBruta === 0 || typeof notaBruta === 'number'
          ? notaBruta
          : String(notaBruta ?? '');
      if (next.formula) {
        next.formulaRevisada = true;
      }
      if (next.bloqueioManual === 'tabela_ambigua') {
        next.bloqueioManual = null;
      }
    } else if (nome !== undefined && next.bloqueioManual === 'tabela_ambigua' && next.notaBruta !== '') {
      next.bloqueioManual = null;
    }
    return next;
  });

  return recalcularRevisao(
    {
      ...estado,
      candidatos,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

export function removerCandidatoSimulado(estado, candidatoId, turma, bimestre) {
  const candidatos = (estado.candidatos || []).filter((c) => c.id !== candidatoId);
  return recalcularRevisao(
    {
      ...estado,
      candidatos,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

export function adicionarCandidatoManualSimulado(
  estado,
  { nome, notaBruta },
  turma,
  bimestre,
) {
  const nomeLimpo = String(nome || '').trim();
  if (!nomeLimpo) {
    throw new Error('Informe o nome completo do aluno para adicionar.');
  }
  const proximoId = Number(estado.proximoId || 1);
  const novo = normalizarCandidatoEntrada(
    {
      arquivoId: 'manual',
      nomeArquivo: 'entrada manual',
      fonte: 'manual',
      pagina: 1,
      linhaOrigem: 1,
      nome: nomeLimpo,
      notaBruta: notaBruta === 0 || typeof notaBruta === 'number' ? notaBruta : String(notaBruta ?? ''),
      selecionadoExplicitamente: true,
    },
    `cand_${proximoId}`,
  );

  return recalcularRevisao(
    {
      ...estado,
      candidatos: [...(estado.candidatos || []), novo],
      proximoId: proximoId + 1,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

/**
 * Reavalia a revisão quando roster, escala, notas existentes ou bimestre mudam no Diário,
 * invalidando confirmação sempre que o contexto divergir.
 */
export function sincronizarContextoTurmaRevisao(estado, turma, bimestre) {
  if (!estado) return estado;
  const assinaturaAtual = gerarAssinaturaContextoTurma(turma, bimestre ?? estado.bimestre);
  if (assinaturaAtual === estado.contextoAssinatura) {
    return estado;
  }
  return recalcularRevisao(
    {
      ...estado,
      confirmado: false,
      versaoRevisao: estado.versaoRevisao + 1,
    },
    turma,
    bimestre,
  );
}

export function definirConfirmacaoSimulado(estado, confirmado) {
  return {
    ...estado,
    confirmado: Boolean(confirmado),
    versaoRevisao: estado.versaoRevisao + 1,
  };
}

/**
 * Valida todas as travas de segurança e extrai o lote final no contrato canônico [{ nome, nota }].
 */
export function extrairPayloadConfirmadoSimulado(estado, turmaAtual, bimestreAtual) {
  if (!estado) {
    throw new Error('Nenhuma revisão de notas disponível.');
  }
  if (estado.temMapeamentoPendente) {
    throw new Error('Selecione a aba e as colunas de nome e nota de todas as planilhas antes de aplicar.');
  }
  if ((estado.arquivos || []).some((a) => Boolean(a.alertaPeriodo) && !a.periodoConferido)) {
    throw new Error('Há arquivo mencionando outro bimestre. Confira o alerta antes de aplicar.');
  }
  if ((estado.arquivos || []).some((a) => Boolean(a.avisoColunaNota) && !a.colunaNotaSuspeitaConfirmada)) {
    throw new Error('Confirme ou troque a coluna selecionada (Total/Média/Atividade/Recuperação) antes de aplicar.');
  }
  if (!estado.confirmado) {
    throw new Error('Marque a confirmação explícita antes de aplicar as notas ao Simulado.');
  }

  const assinaturaAtual = gerarAssinaturaContextoTurma(
    turmaAtual,
    bimestreAtual ?? estado.bimestre,
  );
  if (assinaturaAtual !== estado.contextoAssinatura) {
    throw new Error(
      'O contexto da turma (alunos, escala ou notas existentes) mudou após a conferência. Revise novamente antes de aplicar.',
    );
  }

  const prontas = (estado.candidatos || []).filter(
    (c) => c.selecionado && c.situacao === 'pronto',
  );
  if (prontas.length === 0) {
    return [];
  }

  // Revalidação canônica final sobre o lote consolidado antes de retornar
  const avaliadas = prepararImportacaoSimulado(
    (estado.candidatos || []).map((c) => ({
      nome: c.nome,
      nota: c.formula && !c.formulaRevisada || c.bloqueioManual ? null : (c.notaBruta === '' ? null : c.notaBruta),
    })),
    turmaAtual,
    bimestreAtual ?? estado.bimestre,
  );

  const payload = [];
  (estado.candidatos || []).forEach((c, idx) => {
    if (!c.selecionado || c.situacao !== 'pronto') return;
    if (avaliadas[idx]?.situacao !== 'pronto') return;
    payload.push({
      nome: c.nome,
      nota: c.notaBruta === '' ? c.nota : c.notaBruta,
    });
  });

  return payload;
}
