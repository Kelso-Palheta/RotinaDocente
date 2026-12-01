import { extractTextFromDocument } from '@/utils/atividades/documentExtractor';
import { autenticarDocenteIA, respostaJsonPrivadaIA } from '@/infraestrutura/ai/acessoDocenteIA';
import {
  ehErroAborto,
  executarComAborto,
  lerFormDataLimitado,
  LIMITE_ARQUIVO_DOCUMENTO_BYTES,
  LIMITE_CORPO_MULTIPART_BYTES,
} from '@/infraestrutura/documentos/leituraMultipartLimitada';

async function respostaCancelamento(req) {
  await req?.body?.cancel?.().catch(() => {});
  return respostaJsonPrivadaIA({ error: 'Extração cancelada antes da conclusão.' }, 499);
}

function validarFormatoServidor(file) {
  const nome = String(file.name || '').toLowerCase();
  const tipo = String(file.type || '').toLowerCase();

  if (nome.endsWith('.pdf') || tipo === 'application/pdf') {
    return {
      ok: false,
      status: 422,
      mensagem:
        'A extração de PDF deve ser realizada no navegador antes do envio ao servidor.',
    };
  }

  const suportado =
    nome.endsWith('.docx') ||
    nome.endsWith('.doc') ||
    nome.endsWith('.txt') ||
    nome.endsWith('.md') ||
    tipo === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    tipo === 'application/msword' ||
    tipo.startsWith('text/');

  if (!suportado) {
    return {
      ok: false,
      status: 422,
      mensagem:
        'Formato de arquivo não suportado. Envie Word (.docx/.doc) ou texto (.txt/.md); PDFs devem ser extraídos no navegador.',
    };
  }

  return { ok: true };
}

/**
 * Endpoint de Extração de Texto de Documentos (DOCX, DOC, TXT)
 * POST /api/adaptacoes/extrair-documento
 */
export async function POST(req) {
  const auth = await autenticarDocenteIA(req);
  if (!auth.autenticado) return auth.resposta;

  if (req.signal?.aborted) {
    return respostaCancelamento(req);
  }

  try {
    const contentType = req.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      return respostaJsonPrivadaIA(
        { error: 'Requisição inválida. Envie o arquivo via multipart/form-data.' },
        400,
      );
    }

    const formData = await lerFormDataLimitado(req, {
      limiteBytes: LIMITE_CORPO_MULTIPART_BYTES,
    });
    if (req.signal?.aborted) {
      return respostaCancelamento(req);
    }

    const file = formData.get('file') || formData.get('arquivo') || formData.get('documento');

    if (!file || typeof file === 'string') {
      return respostaJsonPrivadaIA(
        { error: 'Nenhum arquivo enviado no campo file.' },
        400,
      );
    }

    if (Number(file.size || 0) > LIMITE_ARQUIVO_DOCUMENTO_BYTES) {
      return respostaJsonPrivadaIA(
        { error: 'O arquivo selecionado excede o limite máximo de 15 MiB.' },
        413,
      );
    }

    const checagemFormato = validarFormatoServidor(file);
    if (!checagemFormato.ok) {
      return respostaJsonPrivadaIA(
        { error: checagemFormato.mensagem },
        checagemFormato.status,
      );
    }

    if (req.signal?.aborted) {
      return respostaCancelamento(req);
    }

    // extractTextFromDocument é assíncrono sobre parser em memória sem suporte interno a AbortSignal:
    // revalidamos o sinal antes e descartamos qualquer conclusão após abort.
    const resultado = await executarComAborto(req.signal, () => extractTextFromDocument(file));
    if (req.signal?.aborted) {
      return respostaCancelamento(req);
    }

    return respostaJsonPrivadaIA(
      {
        sucesso: true,
        ...resultado,
      },
      200,
    );
  } catch (err) {
    if (ehErroAborto(err, req.signal)) {
      return respostaCancelamento(req);
    }
    if (err?.codigo === 'PAYLOAD_TOO_LARGE') {
      return respostaJsonPrivadaIA({ error: err.message }, 413);
    }
    if (err?.codigo === 'MULTIPART_INVALIDO') {
      return respostaJsonPrivadaIA({ error: err.message }, 400);
    }
    console.error('[/api/adaptacoes/extrair-documento] Falha controlada na extração.');
    return respostaJsonPrivadaIA(
      { error: 'Não foi possível processar o arquivo anexado.' },
      422,
    );
  }
}
