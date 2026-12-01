import { ImagemPedagogicaBuilder } from '@/dominio/adaptacoes/ImagemPedagogicaBuilder';
import { autenticarDocenteIA, respostaJsonPrivadaIA } from '@/infraestrutura/ai/acessoDocenteIA';

// A geração de imagens pode levar dezenas de segundos (RN-39).
export const maxDuration = 60;

const LIMITE_PROMPT = 4000;
const TIMEOUT_FETCH_MS = 50000;

function contentTypeDe(res) {
  return String(res.headers?.get?.('content-type') || '').toLowerCase();
}

export async function POST(request) {
  const auth = await autenticarDocenteIA(request);
  if (!auth.autenticado) return auth.resposta;

  try {
    const body = await request.json().catch(() => ({}));
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';

    if (!prompt) {
      return respostaJsonPrivadaIA(
        { error: 'O prompt da ilustração é obrigatório.' },
        400
      );
    }
    if (prompt.length > LIMITE_PROMPT) {
      return respostaJsonPrivadaIA(
        { error: `O prompt excede o limite de ${LIMITE_PROMPT} caracteres.` },
        400
      );
    }

    const apiKey = process.env.POLLINATIONS_API_KEY;
    const opcoes = { width: 800, height: 400 };

    // 1. Serviço novo (modelo Flux) com a chave própria do projeto
    const urlFlux = ImagemPedagogicaBuilder.montarUrlPollinationsFlux(prompt, {
      apiKey,
      ...opcoes,
    });

    if (urlFlux) {
      try {
        const res = await fetch(urlFlux, { signal: AbortSignal.timeout(TIMEOUT_FETCH_MS) });
        const contentType = contentTypeDe(res);
        if (res.ok && contentType.startsWith('image/')) {
          const buffer = Buffer.from(await res.arrayBuffer());
          if (buffer.length > 0) {
            const mimeType = contentType.split(';')[0] || 'image/jpeg';
            return respostaJsonPrivadaIA(
              {
                sucesso: true,
                imagemUrl: `data:${mimeType};base64,${buffer.toString('base64')}`,
                servico: 'flux',
              },
              200
            );
          }
        }
        console.warn('[/api/adaptacoes/imagem-fallback] Flux indisponível:', Number(res.status) || 0);
      } catch {
        console.warn('[/api/adaptacoes/imagem-fallback] Erro na chamada ao Flux.');
      }
    }

    // 2. Endpoint legado (sem chave — modelo degradado), validado antes de publicar
    const urlLegado = ImagemPedagogicaBuilder.montarUrlPollinations(prompt, opcoes);
    try {
      const res = await fetch(urlLegado, { signal: AbortSignal.timeout(TIMEOUT_FETCH_MS) });
      const contentType = contentTypeDe(res);
      if (res.ok && contentType.startsWith('image/')) {
        return respostaJsonPrivadaIA(
          {
            sucesso: true,
            imagemUrl: urlLegado,
            servico: 'legado',
          },
          200
        );
      }
      console.warn('[/api/adaptacoes/imagem-fallback] Legado indisponível:', Number(res.status) || 0);
    } catch {
      console.warn('[/api/adaptacoes/imagem-fallback] Erro na chamada ao legado.');
    }

    return respostaJsonPrivadaIA(
      { error: 'Não foi possível gerar a ilustração no momento. Tente novamente em instantes.' },
      502
    );
  } catch {
    console.error('[/api/adaptacoes/imagem-fallback] Erro interno.');
    return respostaJsonPrivadaIA(
      { error: 'Erro ao gerar a ilustração.' },
      500
    );
  }
}
