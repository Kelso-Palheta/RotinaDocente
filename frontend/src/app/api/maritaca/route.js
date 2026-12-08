import {redigirDadosIA} from '@/infraestrutura/ai/redigirSegredoResposta';
import {respostaErroCofreIA} from '@/infraestrutura/ai/errosCofreHTTP';
import {resolverConfiguracaoCofreIA} from '@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA';
import { callAIRaw, extractUserAIConfigFromHeaders } from '@/lib/ai-provider-central';
import { validarPayloadIA } from '@/dominio/atividades/orcamentoPayloadIA';
import { autenticarDocenteIA, respostaJsonPrivadaIA } from '@/infraestrutura/ai/acessoDocenteIA';

const MENSAGENS_FALHA_PROVEDOR = {
  400: 'O provedor de IA recusou os parâmetros enviados.',
  401: 'Chave de API inválida ou recusada pelo provedor de IA.',
  403: 'Acesso negado pelo provedor de IA para a chave ou modelo selecionado.',
  404: 'Modelo de IA não encontrado no provedor selecionado.',
  422: 'O provedor de IA não pôde processar o conteúdo enviado.',
  429: 'Limite de requisições ou saldo excedido no provedor de IA.',
  502: 'O provedor de IA retornou uma resposta incompleta ou truncada. Tente novamente.',
  503: 'O provedor de IA está temporariamente indisponível. Tente novamente.',
};

/**
 * Gateway de IA unificado (BYOK + Sessão Docente Obrigatórios).
 */
export async function POST(request) {
  const auth = await autenticarDocenteIA(request);
  if (!auth.autenticado) {
    return auth.resposta;
  }

  let providerLog = 'desconhecido';
  try {
    const userConfig = await resolverConfiguracaoCofreIA(request, extractUserAIConfigFromHeaders(request.headers), auth.usuario);
    providerLog = userConfig?.provider || 'desconhecido';

    if (!userConfig || !userConfig.apiKey) {
      return respostaJsonPrivadaIA(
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
      return respostaJsonPrivadaIA({ error: 'Payload JSON inválido.' }, 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return respostaJsonPrivadaIA({ error: 'Payload JSON inválido.' }, 400);
    }

    // Orçamento de payload declarado por campo (RN-77).
    const validacao = validarPayloadIA(body);
    if (!validacao.ok) {
      return respostaJsonPrivadaIA({ error: validacao.erro }, 400);
    }

    if (!body.messages && !body.prompt && !body.contents) {
      return respostaJsonPrivadaIA(
        { error: 'Formato de requisição de IA inválido (messages ou prompt obrigatório).' },
        400
      );
    }

    const { data, status, ok } = await callAIRaw(body, userConfig);

    if (!ok) {
      const codigoBruto = Number(status) || 502;
      const mensagemPublica =
        MENSAGENS_FALHA_PROVEDOR[codigoBruto] ||
        'Não foi possível obter resposta do provedor de IA no momento.';
      const statusSaida =
        codigoBruto === 401 || codigoBruto === 403
          ? 400
          : [400, 404, 422, 429, 502, 503].includes(codigoBruto)
            ? codigoBruto
            : 502;

      console.error('[/api/maritaca] Falha no provedor de IA:', {
        provider: providerLog,
        upstreamStatus: codigoBruto,
      });
      return respostaJsonPrivadaIA(
        { error: mensagemPublica, message: mensagemPublica },
        statusSaida
      );
    }

    return respostaJsonPrivadaIA(redigirDadosIA(data,userConfig.apiKey), 200);
  } catch (error) {
      const erroCofre = respostaErroCofreIA(error);
      if (erroCofre) return erroCofre;
    if (error?.code === 'AI_KEY_REQUIRED') {
      return respostaJsonPrivadaIA(
        {
          error: 'AI_KEY_REQUIRED',
          message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
        },
        400
      );
    }
    console.error('[/api/maritaca] Erro inesperado no gateway:', { provider: providerLog });
    return respostaJsonPrivadaIA(
      { error: 'Não foi possível processar a requisição de IA no momento.' },
      500
    );
  }
}
