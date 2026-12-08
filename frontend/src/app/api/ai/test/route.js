import {resolverConfiguracaoCofreIA} from '@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA';
import {respostaErroCofreIA} from '@/infraestrutura/ai/errosCofreHTTP';
import { callAI } from '@/lib/ai-provider-central';
import { autenticarDocenteIA, respostaJsonPrivadaIA } from '@/infraestrutura/ai/acessoDocenteIA';

const PROVEDORES_CONHECIDOS = new Set(['gemini', 'openai', 'anthropic', 'maritaca', 'openrouter']);

export async function POST(request) {
  const auth = await autenticarDocenteIA(request);
  if (!auth.autenticado) {
    return auth.resposta;
  }

  const startTime = Date.now();
  let providerLog = 'desconhecido';
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return respostaJsonPrivadaIA(
        { ok: false, error: 'Corpo JSON inválido.' },
        400
      );
    }

    let userCfg;
    if (request.headers.has('x-user-ai-vault-version')) {
      if (body?.usarCofre !== true || body?.apiKey !== undefined || body?.provider !== undefined || body?.model !== undefined) {
        return respostaJsonPrivadaIA({ok:false,error:'Configuração de teste inválida.'},400);
      }
      userCfg = await resolverConfiguracaoCofreIA(request,null,auth.usuario);
    } else {
      const {provider,apiKey,model} = body || {};
      if (body?.usarCofre === true || typeof provider !== 'string' || typeof apiKey !== 'string' || !provider.trim() || !apiKey.trim()) {
        return respostaJsonPrivadaIA({ok:false,error:'Provedor e chave de API são obrigatórios para o teste.'},400);
      }
      userCfg = {provider:provider.trim().toLowerCase(),apiKey:apiKey.trim(),model:typeof model === 'string' && model.trim() ? model.trim() : undefined};
    }
    const provNormalizado = userCfg.provider;
    providerLog = PROVEDORES_CONHECIDOS.has(provNormalizado) ? provNormalizado : 'custom';

    await callAI({
      messages: [{ role: 'user', content: 'Olá. Responda apenas "OK".' }],
      maxTokens: 100,
      temperature: 0.1,
      userConfig: userCfg,
    });

    const latencyMs = Date.now() - startTime;
    const finalModel = userCfg.activeModel || userCfg.model || null;

    return respostaJsonPrivadaIA(
      {
        ok: true,
        provider: provNormalizado,
        model: finalModel,
        latencyMs,
        message: 'Conexão estabelecida com sucesso!',
      },
      200
    );
  } catch (error) {
    const erroCofre = respostaErroCofreIA(error);
    if (erroCofre) return erroCofre;
    const latencyMs = Date.now() - startTime;
    const msg = String(error?.message || '');
    const mensagemPublica = msg.includes('429')
      ? 'Limite de requisições ou saldo insuficiente no provedor selecionado.'
      : msg.includes('503')
        ? 'O provedor selecionado está temporariamente sobrecarregado. Tente novamente em instantes.'
        : 'Chave de API inválida, modelo indisponível ou sem saldo no provedor selecionado.';

    console.error('[/api/ai/test] Falha no teste de conexão:', { provider: providerLog });
    return respostaJsonPrivadaIA(
      {
        ok: false,
        error: mensagemPublica,
        latencyMs,
      },
      400
    );
  }
}
