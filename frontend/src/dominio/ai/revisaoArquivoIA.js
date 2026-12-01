/**
 * Domínio Puro — IA-03 B2.2: Revisão Visual Local de Arquivos Antes de OCR
 * Camada: src/dominio/ai/
 *
 * Gerencia classificação digital/visual de páginas sem descarte de texto curto,
 * normalização de retângulos opacos sob zoom, invalidação obrigatória da
 * confirmação por página ao editar, seleção incremental de pendentes após erro
 * parcial, montagem ordenada digital+OCR e vínculo criptográfico do bitmap
 * achatado ao contrato `revisaoArquivo`.
 *
 * IMPORTANTE: A revisão local reduz exposição visual acidental antes do OCR,
 * porém NÃO garante anonimização completa nem altera requisitos legais/LGPD.
 */

import { sha256HexUTF8, serializarJsonCanonico } from './revisaoConteudoIA';

export const VERSAO_CONTRATO_REVISAO_ARQUIVO = 'ia-revisao-arquivo-b2.2-v1';
export const MAX_PAGINAS_VISAO_REVISAO = 10;
export const TAMANHO_MINIMO_RETANGULO_PX = 8;
export const COR_COBERTURA_OPACA_PADRAO = '#111827';
export const LIMITE_IMAGEM_BYTES = 7 * 1024 * 1024;
export const LIMITE_DOCUMENTO_BYTES = 15 * 1024 * 1024;

export const FINALIDADES_REVISAO_ARQUIVO = Object.freeze([
  'redacao',
  'motivador',
  'documento',
]);

export const MEDIA_TYPES_OCR_SUPORTADOS = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const NIVEIS_ZOOM_REVISAO = Object.freeze([1, 1.5, 2, 2.5]);

const EXTENSOES_IMAGEM = Object.freeze([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'heic',
  'heif',
]);

const EXTENSOES_DOCUMENTO_LOCAL = Object.freeze(['docx', 'doc', 'txt', 'md']);

function clampNumero(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

function extrairExtensaoArquivo(nome = '') {
  const partes = String(nome || '').trim().toLowerCase().split('.');
  return partes.length > 1 ? partes.pop() : '';
}

function limparEstadoOCRBase() {
  return {
    statusOCR: 'pendente',
    erroOCR: null,
    textoExtraido: '',
  };
}

const MIME_PARA_EXTENSAO = Object.freeze({
  'application/pdf': ['pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/msword': ['doc'],
  'text/plain': ['txt'],
  'text/markdown': ['md'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'image/gif': ['gif'],
  'image/bmp': ['bmp'],
  'image/heic': ['heic'],
  'image/heif': ['heif'],
});

/**
 * Valida formato e limite de tamanho do arquivo antes de qualquer preparo local.
 */
export function validarArquivoBrutoParaPreparacao({
  nome = '',
  tipo = '',
  tamanhoBytes = 0,
  permitirImagens = true,
  extensoesPermitidas = null,
} = {}) {
  const ext = extrairExtensaoArquivo(nome);
  const tipoNorm = String(tipo || '').toLowerCase();
  const ehImagem =
    tipoNorm.startsWith('image/') || EXTENSOES_IMAGEM.includes(ext);
  const ehPdf = ext === 'pdf' || tipoNorm === 'application/pdf';
  const ehDocumentoLocal = EXTENSOES_DOCUMENTO_LOCAL.includes(ext);

  if (!ehImagem && !ehPdf && !ehDocumentoLocal) {
    return {
      valido: false,
      codigo: 'FORMATO_NAO_SUPORTADO',
      motivo: 'Envie imagem, PDF, DOCX, DOC, TXT ou MD.',
    };
  }

  if (permitirImagens === false && ehImagem) {
    return {
      valido: false,
      codigo: 'FORMATO_NAO_SUPORTADO',
      motivo: 'Este fluxo aceita apenas documentos (PDF, DOCX, DOC, TXT ou MD).',
    };
  }

  if (Array.isArray(extensoesPermitidas)) {
    const permitidas = extensoesPermitidas.map((e) =>
      String(e || '').trim().toLowerCase(),
    );
    const extsPorMime = MIME_PARA_EXTENSAO[tipoNorm] || [];
    const extPermitida = ext
      ? permitidas.includes(ext)
      : extsPorMime.some((candidata) => permitidas.includes(candidata));

    if (!extPermitida) {
      return {
        valido: false,
        codigo: 'FORMATO_NAO_SUPORTADO',
        motivo: `Formato não suportado neste fluxo. Aceitos: ${permitidas.map((e) => e.toUpperCase()).join(', ')}.`,
      };
    }
  }

  const categoria = ehImagem ? 'imagem' : ehPdf ? 'pdf' : 'documento_local';
  const limite = ehImagem ? LIMITE_IMAGEM_BYTES : LIMITE_DOCUMENTO_BYTES;
  const limiteMB = ehImagem ? 7 : 15;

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
    ehHeic: ext === 'heic' || ext === 'heif',
  };
}

/**
 * Classifica páginas de um PDF preservando a ordem original.
 * Qualquer página com texto digital não vazio permanece `digital`, mesmo curta.
 */
export function classificarPaginasExtracaoPDF(paginasBrutas = []) {
  const paginas = Array.isArray(paginasBrutas) ? paginasBrutas : [];
  const classificadas = paginas.map((pag, idx) => {
    const numeroPagina = Number(pag?.numeroPagina) || idx + 1;
    const texto = String(pag?.textoDigital ?? '');
    if (texto.trim().length > 0) {
      return {
        id: pag?.id || `pag-${numeroPagina}`,
        numeroPagina,
        tipo: 'digital',
        textoDigital: texto,
        confirmada: true,
        statusOCR: 'digital',
        retangulos: Object.freeze([]),
      };
    }

    return {
      id: pag?.id || `pag-${numeroPagina}`,
      numeroPagina,
      tipo: 'visual',
      textoDigital: '',
      confirmada: false,
      statusOCR: 'pendente',
      retangulos: Object.freeze([]),
    };
  });

  const paginasDigitais = classificadas.filter((p) => p.tipo === 'digital');
  const paginasVisuais = classificadas.filter((p) => p.tipo === 'visual');

  return {
    paginas: classificadas,
    paginasDigitais,
    paginasVisuais,
    requerRevisaoVisual: paginasVisuais.length > 0,
  };
}

/**
 * Normaliza um retângulo de cobertura em coordenadas naturais da página/imagem.
 */
export function normalizarRetanguloCobertura(
  retangulo,
  {
    larguraNatural,
    alturaNatural,
    tamanhoMinimo = TAMANHO_MINIMO_RETANGULO_PX,
  } = {},
) {
  if (!retangulo || typeof retangulo !== 'object') return null;
  if (
    !Number.isFinite(larguraNatural) ||
    !Number.isFinite(alturaNatural) ||
    larguraNatural <= 0 ||
    alturaNatural <= 0
  ) {
    return null;
  }

  const rawX = Number(retangulo.x);
  const rawY = Number(retangulo.y);
  const rawW = Number(retangulo.width);
  const rawH = Number(retangulo.height);
  if (![rawX, rawY, rawW, rawH].every(Number.isFinite)) return null;

  const x1 = clampNumero(Math.min(rawX, rawX + rawW), 0, larguraNatural);
  const y1 = clampNumero(Math.min(rawY, rawY + rawH), 0, alturaNatural);
  const x2 = clampNumero(Math.max(rawX, rawX + rawW), 0, larguraNatural);
  const y2 = clampNumero(Math.max(rawY, rawY + rawH), 0, alturaNatural);

  const x = Math.round(x1);
  const y = Math.round(y1);
  const width = Math.round(x2) - x;
  const height = Math.round(y2) - y;

  if (width < tamanhoMinimo || height < tamanhoMinimo) {
    return null;
  }

  return Object.freeze({
    id:
      typeof retangulo.id === 'string' && retangulo.id.trim()
        ? retangulo.id.trim()
        : `cob-${x}-${y}-${width}-${height}`,
    x,
    y,
    width,
    height,
    cor:
      typeof retangulo.cor === 'string' && retangulo.cor.trim()
        ? retangulo.cor.trim()
        : COR_COBERTURA_OPACA_PADRAO,
  });
}

/**
 * Converte coordenadas de arraste (mouse/touch) no canvas exibido (qualquer zoom)
 * para retângulo normalizado nas dimensões naturais do bitmap.
 */
export function converterArrasteExibicaoParaRetangulo({
  id,
  inicioX,
  inicioY,
  fimX,
  fimY,
  rectExibicao,
  larguraNatural,
  alturaNatural,
  tamanhoMinimo = TAMANHO_MINIMO_RETANGULO_PX,
} = {}) {
  if (
    !rectExibicao ||
    !Number.isFinite(rectExibicao.width) ||
    !Number.isFinite(rectExibicao.height) ||
    rectExibicao.width <= 0 ||
    rectExibicao.height <= 0
  ) {
    return null;
  }

  const left = Number(rectExibicao.left) || 0;
  const top = Number(rectExibicao.top) || 0;
  const escalaX = larguraNatural / rectExibicao.width;
  const escalaY = alturaNatural / rectExibicao.height;

  const p1x = (Number(inicioX) - left) * escalaX;
  const p1y = (Number(inicioY) - top) * escalaY;
  const p2x = (Number(fimX) - left) * escalaX;
  const p2y = (Number(fimY) - top) * escalaY;

  return normalizarRetanguloCobertura(
    {
      id,
      x: Math.min(p1x, p2x),
      y: Math.min(p1y, p2y),
      width: Math.abs(p2x - p1x),
      height: Math.abs(p2y - p1y),
    },
    { larguraNatural, alturaNatural, tamanhoMinimo },
  );
}

/**
 * Cria sessão imutável de revisão visual local antes de qualquer envio de OCR.
 */
export function criarSessaoRevisaoArquivo({
  idSessao,
  nomeExibicaoLocal = '',
  tipoOrigem = 'imagem',
  finalidade = 'documento',
  paginas = [],
  maximoPaginasVisao = MAX_PAGINAS_VISAO_REVISAO,
  avisos = [],
} = {}) {
  if (!FINALIDADES_REVISAO_ARQUIVO.includes(finalidade)) {
    throw new Error('Finalidade de revisão visual inválida.');
  }
  if (!Array.isArray(paginas) || paginas.length === 0) {
    throw new Error('Nenhuma página disponível para revisão.');
  }

  const ordenadas = [...paginas]
    .sort((a, b) => (Number(a?.numeroPagina) || 0) - (Number(b?.numeroPagina) || 0))
    .map((pag, idx) => {
      const numeroPagina = Number(pag?.numeroPagina) || idx + 1;
      const id = pag?.id || `pag-${numeroPagina}`;
      if (pag?.tipo === 'digital') {
        return {
          id,
          numeroPagina,
          tipo: 'digital',
          textoDigital: String(pag.textoDigital ?? ''),
          confirmada: true,
          statusOCR: 'digital',
          erroOCR: null,
          textoExtraido: '',
          retangulos: Object.freeze([]),
        };
      }

      const larguraNatural = Number(pag?.larguraNatural) || 0;
      const alturaNatural = Number(pag?.alturaNatural) || 0;
      const bitmapAchatadoBase64 = String(pag?.bitmapAchatadoBase64 || '');
      const digestBitmapAchatado = bitmapAchatadoBase64
        ? sha256HexUTF8(bitmapAchatadoBase64)
        : '';

      return {
        id,
        numeroPagina,
        tipo: 'visual',
        larguraNatural,
        alturaNatural,
        retangulos: Object.freeze([]),
        zoom: 1,
        confirmada: false,
        mediaTypeSaida: pag?.mediaTypeSaida || 'image/jpeg',
        bitmapAchatadoBase64,
        digestBitmapAchatado,
        bitmapAchatadoPreviewUrl: String(pag?.bitmapAchatadoPreviewUrl || ''),
        previewOriginalUrl: String(pag?.previewOriginalUrl || ''),
        revisaoPagina: Number(pag?.revisaoPagina) || 1,
        estadoAchatamento: bitmapAchatadoBase64 ? 'pronto' : 'pendente',
        erroAchatamento: null,
        avisos: Object.freeze(Array.isArray(pag?.avisos) ? [...pag.avisos] : []),
        ...limparEstadoOCRBase(),
      };
    });

  const paginasVisuais = ordenadas.filter((p) => p.tipo === 'visual');
  if (paginasVisuais.length > maximoPaginasVisao) {
    throw new Error(
      `O arquivo possui ${paginasVisuais.length} páginas para OCR. Máximo permitido: ${maximoPaginasVisao}.`,
    );
  }

  const primeiroIndiceVisual = ordenadas.findIndex((p) => p.tipo === 'visual');

  return {
    versao: VERSAO_CONTRATO_REVISAO_ARQUIVO,
    idSessao:
      idSessao ||
      `rev-arq-${sha256HexUTF8(`${nomeExibicaoLocal}|${finalidade}|${ordenadas.length}`).slice(0, 12)}`,
    nomeExibicaoLocal: String(nomeExibicaoLocal || 'arquivo'),
    tipoOrigem,
    finalidade,
    paginas: ordenadas,
    indicePaginaAtiva: primeiroIndiceVisual >= 0 ? primeiroIndiceVisual : 0,
    avisos: Object.freeze(Array.isArray(avisos) ? [...avisos] : []),
    criadaEm: new Date().toISOString(),
  };
}

function atualizarPaginaVisual(sessao, paginaId, transformar) {
  if (!sessao || !Array.isArray(sessao.paginas)) {
    throw new Error('Sessão de revisão de arquivo inválida.');
  }
  let encontrada = false;
  const paginas = sessao.paginas.map((pag) => {
    if (pag.id !== paginaId) return pag;
    if (pag.tipo !== 'visual') {
      throw new Error('Somente páginas visuais aceitam revisão visual.');
    }
    encontrada = true;
    return transformar(pag);
  });

  if (!encontrada) {
    throw new Error(`Página "${paginaId}" não encontrada na sessão.`);
  }
  return { ...sessao, paginas };
}

function invalidarAposEdicaoCoberturas(pag, retangulos) {
  return {
    ...pag,
    retangulos: Object.freeze(retangulos),
    revisaoPagina: (Number(pag.revisaoPagina) || 1) + 1,
    confirmada: false,
    bitmapAchatadoBase64: '',
    digestBitmapAchatado: '',
    bitmapAchatadoPreviewUrl: '',
    estadoAchatamento: 'gerando',
    erroAchatamento: null,
    ...limparEstadoOCRBase(),
  };
}

export function solicitarRegeneracaoBitmapPagina(sessao, paginaId) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) =>
    invalidarAposEdicaoCoberturas(pag, pag.retangulos),
  );
}

export function marcarErroAchatamentoPagina(
  sessao,
  paginaId,
  { erro, revisaoEsperada } = {},
) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    if (revisaoEsperada !== undefined && pag.revisaoPagina !== revisaoEsperada) {
      return pag;
    }
    return {
      ...pag,
      confirmada: false,
      bitmapAchatadoBase64: '',
      digestBitmapAchatado: '',
      bitmapAchatadoPreviewUrl: '',
      estadoAchatamento: 'erro',
      erroAchatamento: String(erro || 'Falha ao gerar prévia achatada.'),
      ...limparEstadoOCRBase(),
    };
  });
}

export function adicionarRetanguloPagina(sessao, paginaId, retangulo) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    const normalizado = normalizarRetanguloCobertura(retangulo, {
      larguraNatural: pag.larguraNatural,
      alturaNatural: pag.alturaNatural,
    });
    if (!normalizado) return pag;
    return invalidarAposEdicaoCoberturas(pag, [...pag.retangulos, normalizado]);
  });
}

export function desfazerUltimoRetanguloPagina(sessao, paginaId) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    if (!pag.retangulos.length) return pag;
    return invalidarAposEdicaoCoberturas(pag, pag.retangulos.slice(0, -1));
  });
}

export function removerRetanguloPagina(sessao, paginaId, retanguloId) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    const filtrados = pag.retangulos.filter((r) => r.id !== retanguloId);
    if (filtrados.length === pag.retangulos.length) return pag;
    return invalidarAposEdicaoCoberturas(pag, filtrados);
  });
}

export function limparRetangulosPagina(sessao, paginaId) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    if (!pag.retangulos.length) return pag;
    return invalidarAposEdicaoCoberturas(pag, []);
  });
}

export function definirZoomPagina(sessao, paginaId, zoom) {
  const zoomNum = Number(zoom);
  const zoomValido = NIVEIS_ZOOM_REVISAO.includes(zoomNum) ? zoomNum : 1;
  return atualizarPaginaVisual(sessao, paginaId, (pag) => ({
    ...pag,
    zoom: zoomValido,
  }));
}

export function atualizarBitmapAchatadoPagina(
  sessao,
  paginaId,
  {
    bitmapAchatadoBase64,
    mediaTypeSaida = 'image/jpeg',
    bitmapAchatadoPreviewUrl = '',
    revisaoEsperada,
  } = {},
) {
  const base64 = String(bitmapAchatadoBase64 || '').trim();
  if (!base64) {
    throw new Error('Bitmap achatado vazio.');
  }
  if (!MEDIA_TYPES_OCR_SUPORTADOS.includes(mediaTypeSaida)) {
    throw new Error(`Tipo de mídia achatado não suportado: ${mediaTypeSaida}`);
  }
  const digest = sha256HexUTF8(base64);
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    if (revisaoEsperada !== undefined && pag.revisaoPagina !== revisaoEsperada) {
      return pag;
    }
    return {
      ...pag,
      confirmada: false,
      estadoAchatamento: 'pronto',
      erroAchatamento: null,
      bitmapAchatadoBase64: base64,
      mediaTypeSaida,
      digestBitmapAchatado: digest,
      bitmapAchatadoPreviewUrl: String(bitmapAchatadoPreviewUrl || ''),
    };
  });
}

export function definirConfirmacaoPagina(sessao, paginaId, confirmada) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    const valor = Boolean(confirmada);
    if (valor) {
      if (pag.estadoAchatamento === 'gerando' || pag.estadoAchatamento === 'erro') {
        throw new Error(
          'Conclua a geração da prévia achatada atual antes de confirmar a página.',
        );
      }
      if (!pag.bitmapAchatadoBase64 || !pag.digestBitmapAchatado) {
        throw new Error(
          'Gere o bitmap achatado final antes de confirmar a página.',
        );
      }
      if (sha256HexUTF8(pag.bitmapAchatadoBase64) !== pag.digestBitmapAchatado) {
        throw new Error('Digest do bitmap achatado está inconsistente.');
      }
    }
    return {
      ...pag,
      confirmada: valor,
    };
  });
}

export function todasPaginasVisaoConfirmadas(sessao) {
  if (!sessao || !Array.isArray(sessao.paginas)) return false;
  const visuais = sessao.paginas.filter((p) => p.tipo === 'visual');
  if (visuais.length === 0) return false;
  return visuais.every(
    (p) =>
      p.confirmada === true &&
      p.estadoAchatamento !== 'gerando' &&
      p.estadoAchatamento !== 'erro' &&
      typeof p.bitmapAchatadoBase64 === 'string' &&
      p.bitmapAchatadoBase64.length > 0 &&
      p.digestBitmapAchatado === sha256HexUTF8(p.bitmapAchatadoBase64),
  );
}

export function listarPaginasPendentesOCR(sessao) {
  if (!sessao || !Array.isArray(sessao.paginas)) return [];
  return sessao.paginas.filter(
    (p) => p.tipo === 'visual' && p.statusOCR !== 'concluido',
  );
}

export function registrarResultadoOCRPagina(
  sessao,
  paginaId,
  { sucesso, textoExtraido = '', erro = '' } = {},
) {
  return atualizarPaginaVisual(sessao, paginaId, (pag) => {
    if (sucesso) {
      return {
        ...pag,
        statusOCR: 'concluido',
        textoExtraido: String(textoExtraido || ''),
        erroOCR: null,
      };
    }
    return {
      ...pag,
      statusOCR: 'erro',
      erroOCR: String(erro || 'Falha ao extrair texto da página.'),
    };
  });
}

export function montarTextoFinalSessao(sessao) {
  if (!sessao || !Array.isArray(sessao.paginas)) return '';
  return [...sessao.paginas]
    .sort((a, b) => a.numeroPagina - b.numeroPagina)
    .map((p) =>
      p.tipo === 'digital'
        ? String(p.textoDigital || '').trim()
        : String(p.textoExtraido || '').trim(),
    )
    .filter(Boolean)
    .join('\n\n');
}

export function montarSnapshotCanonicoOCR({
  imageBase64,
  mediaType,
  finalidade,
  numeroPagina,
  totalPaginasVisao,
  quantidadeCoberturas = 0,
} = {}) {
  const base64Limpo = String(imageBase64 || '');
  const digestBitmapBase64 = sha256HexUTF8(base64Limpo);
  const snapshot = {
    versao: VERSAO_CONTRATO_REVISAO_ARQUIVO,
    finalidade: String(finalidade || ''),
    mediaType: String(mediaType || ''),
    numeroPagina: Number(numeroPagina) || 0,
    totalPaginasVisao: Number(totalPaginasVisao) || 0,
    quantidadeCoberturas: Number(quantidadeCoberturas) || 0,
    digestBitmapBase64,
  };
  const digestSnapshot = sha256HexUTF8(serializarJsonCanonico(snapshot));
  return {
    snapshot,
    digestBitmapBase64,
    digestSnapshot,
  };
}

export function construirPedidoOCRRevisado({
  imageBase64,
  mediaType,
  finalidade,
  numeroPagina,
  totalPaginasVisao,
  quantidadeCoberturas = 0,
  confirmadoPeloDocente,
} = {}) {
  if (confirmadoPeloDocente !== true) {
    throw new Error(
      'Confirmação explícita da página pelo docente é obrigatória antes do OCR.',
    );
  }
  if (!FINALIDADES_REVISAO_ARQUIVO.includes(finalidade)) {
    throw new Error(`Finalidade OCR inválida: ${finalidade}`);
  }
  if (!MEDIA_TYPES_OCR_SUPORTADOS.includes(mediaType)) {
    throw new Error(`Tipo de mídia OCR inválido: ${mediaType}`);
  }

  const { digestBitmapBase64, digestSnapshot } = montarSnapshotCanonicoOCR({
    imageBase64,
    mediaType,
    finalidade,
    numeroPagina,
    totalPaginasVisao,
    quantidadeCoberturas,
  });

  return {
    imageBase64,
    mediaType,
    finalidade,
    revisaoArquivo: {
      versao: VERSAO_CONTRATO_REVISAO_ARQUIVO,
      finalidade,
      mediaType,
      numeroPagina: Number(numeroPagina),
      totalPaginasVisao: Number(totalPaginasVisao),
      quantidadeCoberturas: Number(quantidadeCoberturas) || 0,
      confirmadoPeloDocente: true,
      garanteAnonimizacao: false,
      digestBitmapBase64,
      digestSnapshot,
    },
  };
}

function validarCamposBasicosDeclaracaoOCR(revisaoArquivo, mediaType, finalidade) {
  if (!revisaoArquivo || typeof revisaoArquivo !== 'object') {
    return {
      valido: false,
      codigo: 'REVISAO_ARQUIVO_AUSENTE',
      motivo: 'Declaração de revisão visual obrigatória antes do OCR.',
    };
  }
  if (revisaoArquivo.versao !== VERSAO_CONTRATO_REVISAO_ARQUIVO) {
    return {
      valido: false,
      codigo: 'VERSAO_CONTRATO_INVALIDA',
      motivo: 'Versão de contrato de revisão de arquivo incompatível.',
    };
  }
  if (revisaoArquivo.confirmadoPeloDocente !== true) {
    return {
      valido: false,
      codigo: 'CONFIRMACAO_DOCENTE_AUSENTE',
      motivo: 'A página não foi confirmada pelo docente para OCR.',
    };
  }
  if (revisaoArquivo.garanteAnonimizacao !== false) {
    return {
      valido: false,
      codigo: 'ALEGACAO_ANONIMIZACAO_INVALIDA',
      motivo: 'A declaração de revisão visual não pode alegar anonimização garantida.',
    };
  }
  if (!FINALIDADES_REVISAO_ARQUIVO.includes(finalidade) || revisaoArquivo.finalidade !== finalidade) {
    return {
      valido: false,
      codigo: 'FINALIDADE_DIVERGENTE',
      motivo: 'A finalidade da revisão visual diverge da operação solicitada.',
    };
  }
  if (!MEDIA_TYPES_OCR_SUPORTADOS.includes(mediaType) || revisaoArquivo.mediaType !== mediaType) {
    return {
      valido: false,
      codigo: 'MEDIA_TYPE_DIVERGENTE',
      motivo: 'O tipo MIME da imagem diverge da revisão confirmada.',
    };
  }
  const numPag = Number(revisaoArquivo.numeroPagina);
  const totPag = Number(revisaoArquivo.totalPaginasVisao);
  const qtdCob = Number(revisaoArquivo.quantidadeCoberturas);
  if (
    !Number.isInteger(numPag) ||
    numPag < 1 ||
    !Number.isInteger(totPag) ||
    totPag < 1 ||
    totPag > MAX_PAGINAS_VISAO_REVISAO ||
    numPag > totPag ||
    !Number.isInteger(qtdCob) ||
    qtdCob < 0
  ) {
    return {
      valido: false,
      codigo: 'METADADOS_PAGINA_INVALIDOS',
      motivo: 'Metadados da página revisada são inválidos ou excedem o limite.',
    };
  }
  return null;
}

/**
 * Valida correspondência criptográfica do bitmap achatado e metadados recebidos
 * no servidor antes de chamar `extractTextOnly`.
 */
export function validarDeclaracaoRevisaoOCR({
  imageBase64,
  mediaType,
  finalidade,
  revisaoArquivo,
} = {}) {
  const erroBasico = validarCamposBasicosDeclaracaoOCR(
    revisaoArquivo,
    mediaType,
    finalidade,
  );
  if (erroBasico) return erroBasico;

  const esperado = montarSnapshotCanonicoOCR({
    imageBase64,
    mediaType,
    finalidade,
    numeroPagina: revisaoArquivo.numeroPagina,
    totalPaginasVisao: revisaoArquivo.totalPaginasVisao,
    quantidadeCoberturas: revisaoArquivo.quantidadeCoberturas,
  });

  if (revisaoArquivo.digestBitmapBase64 !== esperado.digestBitmapBase64) {
    return {
      valido: false,
      codigo: 'DIGEST_BITMAP_DIVERGENTE',
      motivo: 'O bitmap enviado para OCR diverge da imagem achatada confirmada.',
    };
  }

  if (revisaoArquivo.digestSnapshot !== esperado.digestSnapshot) {
    return {
      valido: false,
      codigo: 'DIGEST_SNAPSHOT_DIVERGENTE',
      motivo: 'O resumo criptográfico da revisão de arquivo não confere.',
    };
  }

  return {
    valido: true,
    digestBitmapBase64: esperado.digestBitmapBase64,
    digestSnapshot: esperado.digestSnapshot,
  };
}
