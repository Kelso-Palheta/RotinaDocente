import {redigirDadosIA} from '@/infraestrutura/ai/redigirSegredoResposta';
import {respostaErroCofreIA} from '@/infraestrutura/ai/errosCofreHTTP';
import {resolverConfiguracaoCofreIA} from '@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA';
/**
 * Infraestrutura — IA-03 B2.2: Handler HTTP para /api/extrair com validação de revisão local
 * Camada: src/infraestrutura/ai/
 *
 * Em modo estrito (`exigirRevisaoArquivo: true`) ou sempre que `revisaoArquivo` for
 * enviado pelo cliente, valida criptograficamente bitmap achatado + MIME + finalidade
 * ANTES de chamar `extractTextOnly`.
 * Mantém o default `exigirRevisaoArquivo: false` na rota pública apenas para
 * consumidores B3 ainda não migrados, que ficam inventariados para lote B3.
 */

import { extractTextOnly } from '@/lib/redacao/ai-provider';
import { extractUserAIConfigFromHeaders } from '@/lib/ai-provider-central';
import {
  autenticarDocenteIA,
  respostaJsonPrivadaIA,
} from '@/infraestrutura/ai/acessoDocenteIA';
import { validarDeclaracaoRevisaoOCR } from '@/dominio/ai/revisaoArquivoIA';

export function criarHandlerExtrair({
  exigirRevisaoArquivo = false,
  autenticarDocente = autenticarDocenteIA,
  responderPrivado = respostaJsonPrivadaIA,
  extrairConfigUsuario = extractUserAIConfigFromHeaders,
  executarOCR = extractTextOnly,
} = {}) {
  return async function POST(request) {
    const auth = await autenticarDocente(request);
    if (!auth.autenticado) {
      return auth.resposta;
    }

    let providerLog = 'desconhecido';
    let segredoResposta=null;
    const responderSeguro=(dados,...opcoes)=>responderPrivado(redigirDadosIA(dados,segredoResposta),...opcoes);
    try {
      const userConfig = await resolverConfiguracaoCofreIA(request, await extrairConfigUsuario(request.headers), auth.usuario);
      segredoResposta=userConfig?.apiKey || null;
      providerLog = userConfig?.provider || 'desconhecido';

      if (!userConfig || !userConfig.apiKey) {
        return responderSeguro(
          {
            error: 'AI_KEY_REQUIRED',
            message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
          },
          400,
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return responderSeguro({ error: 'Payload JSON inválido.' }, 400);
      }

      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return responderSeguro({ error: 'Payload JSON inválido.' }, 400);
      }

      const { imageBase64, mediaType, finalidade, revisaoArquivo } = body;

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return responderSeguro(
          { error: 'Você precisa enviar uma imagem válida em base64 para extração.' },
          400,
        );
      }

      if (imageBase64.length > 10000000) {
        return responderSeguro(
          { error: 'A imagem excede o limite máximo permitido de 8MB.' },
          400,
        );
      }

      const cleanMediaType = mediaType ? String(mediaType).slice(0, 50) : 'image/jpeg';

      if (exigirRevisaoArquivo || revisaoArquivo !== undefined) {
        const finalidadeEfetiva =
          typeof finalidade === 'string' && finalidade.trim()
            ? finalidade.trim()
            : exigirRevisaoArquivo
              ? ''
              : 'documento';

        const validacao = validarDeclaracaoRevisaoOCR({
          imageBase64,
          mediaType: cleanMediaType,
          finalidade: finalidadeEfetiva,
          revisaoArquivo,
        });

        if (!validacao.valido) {
          return responderSeguro(
            {
              error: validacao.motivo,
              codigo: validacao.codigo,
              requerRevisaoArquivo: true,
            },
            400,
          );
        }
      }

      const usarModoDocumento =
        finalidade === 'documento' || finalidade === 'motivador';
      const text = usarModoDocumento
        ? await executarOCR(imageBase64, cleanMediaType, userConfig, {
            finalidade: 'documento',
          })
        : await executarOCR(imageBase64, cleanMediaType, userConfig);

      return responderSeguro({ text }, 200);
    } catch (error) {
      const erroCofre = respostaErroCofreIA(error);
      if (erroCofre) return erroCofre;
      const message = error?.message || '';
      if (error?.code === 'AI_KEY_REQUIRED' || message.startsWith('AI_KEY_REQUIRED')) {
        return responderSeguro(
          {
            error: 'AI_KEY_REQUIRED',
            message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
          },
          400,
        );
      }
      if (
        error?.code === 'DOCUMENT_TRUNCATED' ||
        message.startsWith('Transcrição incompleta:')
      ) {
        return responderSeguro(
          {
            error: 'DOCUMENT_TRUNCATED',
            message:
              'Transcrição incompleta: a página excedeu o limite de texto. Divida o conteúdo e tente novamente.',
          },
          422,
        );
      }
      if (message.includes('não suporta a transcrição de imagens')) {
        return responderSeguro(
          {
            error: 'UNSUPPORTED_PROVIDER',
            message:
              'O provedor selecionado não suporta transcrição de imagens. Utilize Gemini, OpenAI, Anthropic ou Maritaca.',
          },
          400,
        );
      }
      console.error('[/api/extrair] Falha na extração de imagem:', {
        provider: providerLog,
      });
      return responderSeguro(
        {
          error:
            'Não foi possível extrair o texto desta imagem. Verifique sua chave de IA e tente novamente.',
        },
        500,
      );
    }
  };
}
