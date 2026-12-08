import {redigirDadosIA} from '@/infraestrutura/ai/redigirSegredoResposta';
import {respostaErroCofreIA} from '@/infraestrutura/ai/errosCofreHTTP';
import {resolverConfiguracaoCofreIA} from '@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA';
import { fetchComConsumoIA } from '@/infraestrutura/consumo/registroIA';
import { extractUserAIConfigFromHeaders } from '@/lib/ai-provider-central';
import { ImagemPedagogicaBuilder } from '@/dominio/adaptacoes/ImagemPedagogicaBuilder';
import { gerarImagemV2 } from '@/infraestrutura/adaptacoes/validarImagemServidor';
import { autenticarDocenteIA, respostaJsonPrivadaIA } from '@/infraestrutura/ai/acessoDocenteIA';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request) {
    let segredoResposta=null;
    const responder=(dados,...opcoes)=>respostaJsonPrivadaIA(redigirDadosIA(dados,segredoResposta),...opcoes);
  const auth = await autenticarDocenteIA(request);
  if (!auth.autenticado) return auth.resposta;

  try {
    const userConfig = await resolverConfiguracaoCofreIA(request, extractUserAIConfigFromHeaders(request.headers), auth.usuario);
      segredoResposta=userConfig?.apiKey || null;

    if (!userConfig || !userConfig.apiKey) {
      return responder(
        {
          error: 'AI_KEY_REQUIRED',
          message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
        },
        400
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return responder({ error: 'Requisição inválida.' }, 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return responder({ error: 'Requisição inválida.' }, 400);
    }

    if (body.versaoVisual === 2) {
      try {
        return responder(await gerarImagemV2(body, userConfig, request.signal), 200);
      } catch (error) {
      const erroCofre = respostaErroCofreIA(error);
      if (erroCofre) return erroCofre;
        const status = error?.status || (error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 504 : 502);
        console.error('[/api/adaptacoes/imagem] Falha na geração v2:', status);
        return responder(
          { error: error?.seguro ? error.message : 'Falha ao processar a imagem. Tente novamente.' },
          status
        );
      }
    }
    const { prompt = '', descricaoApoio = '', disciplina = 'Geral', necessidades = [] } = body;

    // Combina audiodescrição (PT-BR) e prompt detalhado (EN) em um único texto base,
    // descartando duplicatas e valores vazios (RN-39).
    const textoBase = [descricaoApoio, prompt]
      .map((t) => (typeof t === 'string' ? t.trim() : ''))
      .filter((t, i, arr) => t && arr.indexOf(t) === i)
      .join(' — ');

    if (!textoBase?.trim()) {
      return responder(
        { error: 'A descrição do apoio visual é obrigatória para gerar a imagem.' },
        400
      );
    }

    const promptRefinado = ImagemPedagogicaBuilder.construirPrompt({
      descricaoApoio: textoBase,
      disciplina,
      necessidades,
    });

    const provider = String(userConfig.provider || 'gemini').toLowerCase().trim();

    // 1. Provedor Google Gemini / AI Studio (Cota Gratuita do AI Studio)
    if (provider === 'gemini') {
      const modelosGemini = [
        'gemini-3.1-flash-image',
        'gemini-2.5-flash-image',
        'imagen-3.0-generate-002',
      ];

      let ultimoErro = null;
      for (const modelo of modelosGemini) {
        try {
          if (modelo.startsWith('imagen-')) {
            // Chamada estilo Predict para Imagen 3
            const urlPredict = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:predict`;
            const res = await fetchComConsumoIA(urlPredict, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-goog-api-key': userConfig.apiKey },
              body: JSON.stringify({
                instances: [{ prompt: promptRefinado }],
                parameters: { sampleCount: 1, aspectRatio: '1:1', outputMimeType: 'image/jpeg' },
              }),
            });

            if (res.ok) {
              const data = await res.json();
              const pred = data.predictions?.[0];
              if (pred?.bytesBase64Encoded) {
                const dataUrl = ImagemPedagogicaBuilder.formatarDataUrl(
                  pred.bytesBase64Encoded,
                  pred.mimeType || 'image/jpeg'
                );
                return responder(
                  {
                    sucesso: true,
                    imagemUrl: dataUrl,
                    modelo,
                    promptUtilizado: promptRefinado,
                  },
                  200
                );
              }
            } else {
              ultimoErro = new Error('GEMINI_IMAGE_UPSTREAM_ERROR');
            }
          } else {
            // Chamada estilo generateContent com responseModalities IMAGE
            const urlGen = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;
            const res = await fetchComConsumoIA(urlGen, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-goog-api-key': userConfig.apiKey },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [{ text: promptRefinado }],
                  },
                ],
                generationConfig: {
                  responseModalities: ['IMAGE'],
                },
              }),
            });

            if (res.ok) {
              const data = await res.json();
              const parts = data.candidates?.[0]?.content?.parts || [];
              const imagePart = parts.find((p) => p.inlineData?.data);

              if (imagePart) {
                const mimeType = imagePart.inlineData.mimeType || 'image/png';
                const dataUrl = ImagemPedagogicaBuilder.formatarDataUrl(
                  imagePart.inlineData.data,
                  mimeType
                );
                return responder(
                  {
                    sucesso: true,
                    imagemUrl: dataUrl,
                    modelo,
                    promptUtilizado: promptRefinado,
                  },
                  200
                );
              }
            } else {
              ultimoErro = new Error('GEMINI_IMAGE_UPSTREAM_ERROR');
            }
          }
        } catch {
          ultimoErro = new Error('GEMINI_IMAGE_UPSTREAM_ERROR');
        }
      }

      throw ultimoErro || new Error('GEMINI_IMAGE_UPSTREAM_ERROR');
    }

    // 2. Provedor OpenAI (DALL-E 3)
    if (provider === 'openai') {
      const res = await fetchComConsumoIA('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: 'dall-e-3',
          prompt: promptRefinado,
          n: 1,
          size: '1024x1024',
          response_format: 'b64_json',
        }),
      });

      if (!res.ok) {
        throw new Error('OPENAI_IMAGE_UPSTREAM_ERROR');
      }

      const data = await res.json();
      const b64 = data.data?.[0]?.b64_json;
      if (!b64) throw new Error('OPENAI_IMAGE_EMPTY_RESPONSE');

      const dataUrl = ImagemPedagogicaBuilder.formatarDataUrl(b64, 'image/png');
      return responder(
        {
          sucesso: true,
          imagemUrl: dataUrl,
          modelo: 'dall-e-3',
          promptUtilizado: promptRefinado,
        },
        200
      );
    }

    return responder(
      {
        error: 'O provedor informado não suporta geração de imagens diretamente. Conecte uma chave do Google Gemini (AI Studio) ou OpenAI.',
      },
      400
    );
  } catch (error) {
    const erroCofre = respostaErroCofreIA(error);
    if (erroCofre) return erroCofre;
    console.error('[/api/adaptacoes/imagem] Erro interno na geração de imagem.');
    return responder(
      { error: 'Não foi possível gerar a ilustração pedagógica. Tente novamente.' },
      500
    );
  }
}
