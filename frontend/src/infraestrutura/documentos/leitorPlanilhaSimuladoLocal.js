/**
 * Infraestrutura — IA-03 B3.2b: Leitor local bruto de planilhas (XLSX/XLS/CSV) para notas
 * Camada: src/infraestrutura/documentos/
 *
 * Retorna células, abas e fórmulas brutas para seleção explícita do docente.
 * Nunca infere coluna, nunca escolhe aba silenciosamente e nunca confia em valor cacheado de fórmula.
 */

import * as XLSX from 'xlsx';
import { validarArquivoImportacaoSimulado } from '@/dominio/diario/importacaoSimuladoLocal';

export const DELIMITADORES_CSV = Object.freeze([',', ';', '\t', '|']);

function foiCancelada(signal, validarContinuacao) {
  return (
    Boolean(signal?.aborted) ||
    (typeof validarContinuacao === 'function' && validarContinuacao() !== true)
  );
}

function normalizarCelulaBrutaString(texto) {
  const bruto = String(texto ?? '');
  const trimmed = bruto.trim();
  if (!trimmed) {
    return {
      valorBruto: '',
      textoExibicao: '',
      tipo: 'vazio',
      formula: null,
      valorCacheado: null,
      vazio: true,
    };
  }
  if (trimmed.startsWith('=')) {
    return {
      valorBruto: '',
      textoExibicao: '',
      tipo: 'formula',
      formula: trimmed,
      valorCacheado: null,
      vazio: false,
    };
  }
  return {
    valorBruto: trimmed,
    textoExibicao: trimmed,
    tipo: 'texto',
    formula: null,
    valorCacheado: null,
    vazio: false,
  };
}

/**
 * Parser RFC-4180 para CSV preservando aspas, aspas escapadas "", quebras internas,
 * vírgula decimal PT-BR, fórmulas (=...) e células vazias.
 */
export function parseCsvLinhas(textoCsv, delimitador = ',') {
  const conteudo = String(textoCsv || '').replace(/^\uFEFF/, '');
  if (!conteudo.trim()) return [];

  const delim = DELIMITADORES_CSV.includes(delimitador) ? delimitador : ',';
  const linhas = [];
  let linhaAtual = [];
  let campo = '';
  let emAspas = false;

  for (let i = 0; i < conteudo.length; i += 1) {
    const ch = conteudo[i];
    const prox = conteudo[i + 1];

    if (emAspas) {
      if (ch === '"' && prox === '"') {
        campo += '"';
        i += 1;
      } else if (ch === '"') {
        emAspas = false;
      } else {
        campo += ch;
      }
      continue;
    }

    if (ch === '"' && campo.trim() === '') {
      emAspas = true;
      campo = '';
      continue;
    }

    if (ch === delim) {
      linhaAtual.push(normalizarCelulaBrutaString(campo));
      campo = '';
      continue;
    }

    if (ch === '\r' && prox === '\n') {
      linhaAtual.push(normalizarCelulaBrutaString(campo));
      linhas.push(linhaAtual);
      linhaAtual = [];
      campo = '';
      i += 1;
      continue;
    }

    if (ch === '\n' || ch === '\r') {
      linhaAtual.push(normalizarCelulaBrutaString(campo));
      linhas.push(linhaAtual);
      linhaAtual = [];
      campo = '';
      continue;
    }

    campo += ch;
  }

  if (campo.length > 0 || linhaAtual.length > 0) {
    linhaAtual.push(normalizarCelulaBrutaString(campo));
    linhas.push(linhaAtual);
  }

  // Normaliza quantidade de colunas para facilitar mapeamento em tabela
  const maxCols = linhas.reduce((acc, row) => Math.max(acc, row.length), 0);
  return linhas.map((row) => {
    if (row.length >= maxCols) return row;
    const faltam = maxCols - row.length;
    return [
      ...row,
      ...Array.from({ length: faltam }, () => normalizarCelulaBrutaString('')),
    ];
  });
}

function contarDelimitadorForaAspas(linha, delim) {
  let emAspas = false;
  let contagem = 0;
  for (let i = 0; i < linha.length; i += 1) {
    const ch = linha[i];
    if (ch === '"') {
      if (emAspas && linha[i + 1] === '"') {
        i += 1;
      } else {
        emAspas = !emAspas;
      }
      continue;
    }
    if (!emAspas && ch === delim) {
      contagem += 1;
    }
  }
  return contagem;
}

/**
 * Sugere delimitador provável apenas para exibição inicial na UI (o docente pode trocar na revisão).
 */
export function detectarDelimitadorCsv(textoCsv) {
  const amostra = String(textoCsv || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .slice(0, 5);
  if (amostra.length === 0) return ';';

  const candidatos = [';', '\t', '|', ','];
  let melhor = ',';
  let melhorScore = -1;

  for (const delim of candidatos) {
    const contagens = amostra.map((l) => contarDelimitadorForaAspas(l, delim));
    const soma = contagens.reduce((a, b) => a + b, 0);
    if (soma > melhorScore && contagens.some((c) => c > 0)) {
      melhorScore = soma;
      melhor = delim;
    }
  }
  return melhorScore > 0 ? melhor : ',';
}

function converterCelulaSheetJS(cell) {
  if (!cell || cell.t === 'z') {
    return normalizarCelulaBrutaString('');
  }

  if (cell.f) {
    return {
      valorBruto: '',
      textoExibicao: '',
      tipo: 'formula',
      formula: `=${String(cell.f).replace(/^=+/, '')}`,
      valorCacheado: cell.v ?? null,
      vazio: false,
    };
  }

  if (cell.t === 'n') {
    const num = Number(cell.v);
    if (Number.isFinite(num)) {
      const exibicao = cell.w !== undefined ? String(cell.w).trim() : String(num);
      return {
        valorBruto: num,
        textoExibicao: exibicao,
        tipo: 'numero',
        formula: null,
        valorCacheado: null,
        vazio: false,
      };
    }
  }

  const texto = String(cell.w ?? cell.v ?? '').trim();
  return normalizarCelulaBrutaString(texto);
}

function extrairLinhasWorksheet(ws) {
  const ref = ws?.['!ref'];
  if (!ref) return [];
  const range = XLSX.utils.decode_range(ref);
  const linhas = [];

  for (let r = range.s.r; r <= range.e.r; r += 1) {
    const row = [];
    for (let c = range.s.c; c <= range.e.c; c += 1) {
      const addr = XLSX.utils.encode_cell({ r, c });
      row.push(converterCelulaSheetJS(ws[addr]));
    }
    linhas.push(row);
  }
  return linhas;
}

/**
 * Lê XLSX, XLS ou CSV localmente devolvendo abas e células brutas sem selecionar coluna nem aplicar nada.
 */
export async function lerPlanilhaSimuladoLocal(
  arquivo,
  { signal, validarContinuacao, delimitador } = {},
) {
  const validacao = validarArquivoImportacaoSimulado({
    nome: arquivo?.name,
    tipo: arquivo?.type,
    tamanhoBytes: arquivo?.size ?? 0,
  });
  if (!validacao.valido || validacao.categoria !== 'planilha') {
    throw new Error(validacao.motivo || 'Selecione uma planilha (.xlsx, .xls ou .csv) até 15 MB.');
  }

  if (foiCancelada(signal, validarContinuacao)) {
    return { abortado: true, abas: [], fonte: validacao.extensao };
  }

  const ext = validacao.extensao || 'xlsx';

  if (ext === 'csv') {
    let textoBruto = '';
    if (typeof arquivo.text === 'function') {
      textoBruto = await arquivo.text();
    } else {
      const buf = await arquivo.arrayBuffer();
      textoBruto = new TextDecoder('utf-8').decode(new Uint8Array(buf));
    }

    if (foiCancelada(signal, validarContinuacao)) {
      return { abortado: true, abas: [], fonte: 'csv' };
    }

    const delim = delimitador || detectarDelimitadorCsv(textoBruto);
    const linhas = parseCsvLinhas(textoBruto, delim);
    return {
      abortado: false,
      nomeArquivo: arquivo?.name || 'planilha.csv',
      fonte: 'csv',
      delimitador: delim,
      textoBruto,
      abas: [{ nome: 'CSV', linhas }],
    };
  }

  const buffer = await arquivo.arrayBuffer();
  if (foiCancelada(signal, validarContinuacao)) {
    return { abortado: true, abas: [], fonte: ext };
  }

  try {
    const wb = XLSX.read(new Uint8Array(buffer), {
      type: 'array',
      cellFormula: true,
      cellText: true,
      raw: true,
    });
    const abas = (wb.SheetNames || []).map((nomeAba) => ({
      nome: nomeAba,
      linhas: extrairLinhasWorksheet(wb.Sheets[nomeAba]),
    }));

    return {
      abortado: false,
      nomeArquivo: arquivo?.name || `planilha.${ext}`,
      fonte: ext,
      delimitador: null,
      textoBruto: null,
      abas,
    };
  } catch {
    throw new Error('Não foi possível ler a planilha localmente. Confira se o arquivo não está corrompido.');
  }
}
