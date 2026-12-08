import {possuiCredencialIA} from '@/dominio/ai/cabecalhosConfiguracaoIA';
import { obterHeadersAutenticadosIA } from '@/utils/aiHeaders';
import { comporHeadersOCRSeguro } from '@/infraestrutura/ai/comporHeadersOCR';

/**
 * RN-47: Transcrição de redação manuscrita via modelo de visão (rota /api/extrair).
 * O Tesseract.js (OCR de texto impresso) não é usado aqui — ele não lê caligrafia.
 */

export function getMediaTypeFromDataUrl(dataUrl) {
  const match = /^data:([^;,]+)/i.exec(String(dataUrl || ''));
  return match ? match[1] : 'image/jpeg';
}

/**
 * Envia a imagem da redação para a rota /api/extrair e devolve o texto transcrito.
 * @param {string} imageBase64 Imagem sem o prefixo `data:...;base64,`.
 * @param {{ mediaType?: string, headers?: Record<string,string>, signal?: AbortSignal, contaEsperada?: string, finalidade?: string }} [options]
 * @returns {Promise<string>} Texto transcrito, sem espaços nas bordas.
 */
export async function extractTextFromImageVision(imageBase64, options = {}) {
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    throw new Error('Nenhuma imagem de redação foi selecionada para extração.');
  }

  const headers = await comporHeadersOCRSeguro(options.headers, {
    signal: options.signal,
    contaEsperada: options.contaEsperada,
    obterAutenticados: obterHeadersAutenticadosIA,
  });
  if (!possuiCredencialIA(headers)) {
    throw new Error(
      'AI_KEY_REQUIRED: Conecte sua chave de IA nas configurações para transcrever a redação manuscrita.'
    );
  }

  const res = await fetch('/api/extrair', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({
      imageBase64,
      mediaType: options.mediaType || 'image/jpeg',
      ...(options.finalidade === 'documento' ? { finalidade: 'documento' } : {}),
    }),
    ...(options.signal ? { signal: options.signal } : {}),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Não foi possível extrair o texto desta imagem.');
  }

  const text = String(data.text || '').trim();
  if (!text) {
    throw new Error(
      'Não foi possível ler o texto da imagem. Tente uma foto mais nítida, bem iluminada e sem sombras.'
    );
  }
  return text;
}

const MAX_VISION_PAGES = 10;

async function renderPageToDataUrl(page) {
  const viewport = page.getViewport({ scale: 2.0 });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: context, viewport }).promise;
  return canvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Processa um documento PDF já carregado (RN-47):
 * 1. Preserva a camada digital de cada página, sem IA;
 * 2. Nas páginas sem camada de texto, renderiza os pixels e
 *    transcreve pela visão de IA, uma chamada por página.
 */
export async function extractTextFromPDFDocument(pdf, options = {}) {
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((item) => `${item.str || ''}${item.hasEOL ? '\n' : ' '}`).join('').trim();
    pages.push({ page, text });
  }
  // Texto digital curto continua sendo texto; apenas páginas vazias exigem OCR.
  const scanned = pages.filter((page) => !page.text);
  const maxPages = options.maxPages ?? MAX_VISION_PAGES;
  if (scanned.length > maxPages) {
    throw new Error(
      `PDF escaneado com ${scanned.length} páginas excede o limite de ${maxPages} páginas para transcrição por IA. Envie apenas as páginas da redação.`
    );
  }
  if (!scanned.length) {
    return pages.map((entry) => entry.text).join('\n\n').trim();
  }

  const headers = await comporHeadersOCRSeguro(options.headers, {
    signal: options.signal,
    contaEsperada: options.contaEsperada,
    obterAutenticados: obterHeadersAutenticadosIA,
  });
  if (!possuiCredencialIA(headers)) {
    throw new Error(
      'AI_KEY_REQUIRED: Conecte sua chave de IA nas configurações para transcrever a redação manuscrita.'
    );
  }

  const renderPage = options.renderPage || renderPageToDataUrl;
  const parts = [];
  for (let index = 0; index < pages.length; index++) {
    options.onProgress?.({ page: index + 1, total: pages.length });
    const entry = pages[index];
    if (entry.text) {
      parts.push(entry.text);
    } else {
      const dataUrl = await renderPage(entry.page);
      parts.push(
        await extractTextFromImageVision(String(dataUrl).split(',')[1] || '', {
          mediaType: getMediaTypeFromDataUrl(dataUrl),
          headers,
          signal: options.signal,
          contaEsperada: options.contaEsperada,
        })
      );
    }
  }
  return parts.join('\n\n').trim();
}

/**
 * Carrega um arquivo PDF e delega para extractTextFromPDFDocument.
 */
export async function extractTextFromPDFWithVision(file, options = {}) {
  const { getPdfjsLib } = await import('./pdfExtractor');
  const pdfjsLib = await getPdfjsLib();
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  return extractTextFromPDFDocument(pdf, options);
}
