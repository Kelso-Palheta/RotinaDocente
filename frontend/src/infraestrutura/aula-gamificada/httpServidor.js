import {redigirDadosIA} from '@/infraestrutura/ai/redigirSegredoResposta';
import {resolverConfiguracaoCofreIA} from '@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA';
import { extractUserAIConfigFromHeaders } from '@/lib/ai-provider-central';
import { derivarIdentidadeAtor, executarComContextoConsumo } from '@/infraestrutura/consumo/contextoServidor';

const CABECALHOS = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
};
const MENSAGENS = {
  400: 'Requisição inválida.',
  401: 'Sessão inválida ou expirada.',
  403: 'Acesso não autorizado.',
  404: 'Recurso não encontrado.',
  405: 'Método não permitido.',
  409: 'O estado mudou. Atualize e tente novamente.',
  413: 'Arquivo de requisição muito grande.',
  422: 'Dados inválidos para esta operação.',
  429: 'Limite de acesso atingido. Tente novamente.',
  503: 'Serviço temporariamente indisponível.',
};
const LIMITE_CORPO = 400_000;
const CODES_COTA_CANONICOS = new Set([
  'resource-exhausted',
  'firestore/resource-exhausted',
  'resource_exhausted',
]);
const REGEX_MENSAGEM_COTA = /quota(\s+exceeded|\s+limit)?|resource[_\s-]*exhausted/i;

function ehErroCotaUnico(erro) {
  if (!erro || typeof erro !== 'object') return false;
  if (erro.status !== undefined && erro.status !== 503) return false;
  const codigoTexto = typeof erro.code === 'string' ? erro.code.trim().toLowerCase() : '';
  if (CODES_COTA_CANONICOS.has(codigoTexto)) return true;
  if (erro.code === 8 || codigoTexto === '8') {
    const detalhe = [erro.details, erro.message].filter((v) => typeof v === 'string').join(' ');
    return REGEX_MENSAGEM_COTA.test(detalhe);
  }
  return false;
}

function ehErroCotaFirestore(erro, profundidade = 0) {
  if (!erro || typeof erro !== 'object' || profundidade > 2) return false;
  if (ehErroCotaUnico(erro)) return true;
  return erro.cause ? ehErroCotaFirestore(erro.cause, profundidade + 1) : false;
}

const falha = (status) => Object.assign(new Error(MENSAGENS[status]), { status });

const erroPublico = (erro) => {
  if (ehErroCotaFirestore(erro)) {
    return {
      status: 503,
      error: 'SERVICE_QUOTA_EXCEEDED',
      message:
        'O serviço atingiu temporariamente o limite de leituras. Aguarde alguns instantes e tente novamente.',
      headers: { 'Retry-After': '60' },
      categoria: 'SERVICE_QUOTA_EXCEEDED',
    };
  }
  const status = Object.hasOwn(MENSAGENS, erro?.status) ? erro.status : 500;
  const mensagem =
    erro?.publica === true &&
    status !== 500 &&
    typeof erro.message === 'string' &&
    erro.message.trim()
      ? erro.message
      : MENSAGENS[status] || 'Não foi possível concluir a operação.';
  return { status, error: erro?.code === 'AI_KEY_REQUIRED' && status === 400 ? 'AI_KEY_REQUIRED' : mensagem, message: mensagem };
};

const responder = (dados, status, segredo, headersExtras = null) => {
  const corpo = JSON.stringify(redigirDadosIA(dados,segredo));
  return new Response(corpo, {
    status,
    headers: {
      ...CABECALHOS,
      ...(headersExtras || {}),
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};

async function lerBody(request) {
  if (Number(request.headers.get('content-length')) > LIMITE_CORPO)
    throw falha(413);
  const leitor = request.body?.getReader();
  if (!leitor) throw falha(400);
  const partes = [];
  let tamanho = 0;
  try {
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      tamanho += value.byteLength;
      if (tamanho > LIMITE_CORPO) {
        await leitor.cancel();
        throw falha(413);
      }
      partes.push(value);
    }
    const body = JSON.parse(Buffer.concat(partes, tamanho).toString('utf8'));
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw falha(400);
    return body;
  } catch (erro) {
    if (erro.status) throw erro;
    throw falha(400);
  } finally {
    leitor.releaseLock();
  }
}

function exigirOrigem(request) {
  if (request.method !== 'POST') return;
  const origem = request.headers.get('origin');
  if (!origem || origem !== new URL(request.url).origin) throw falha(403);
}

async function partesDoContexto(contexto) {
  const params = await contexto?.params;
  const partes = params?.partes;
  if (!Array.isArray(partes) || partes.some((parte) => typeof parte !== 'string'))
    throw falha(404);
  return partes;
}

const DEFINICOES = [
  { caminho: ['salas', ':codigo', 'reparar-leitura'], metodo: 'POST', docente: true, corpo: true, executar: ({ service, ator, params, body }) => service.repararLeitura(ator, params.codigo, body) },
  { caminho: ['atividades','minhas'], metodo: 'GET', executar: ({service,ator}) => service.atividadesAluno(ator) },
  { caminho: ['salas',':codigo','avancar'], metodo: 'POST', corpo: true, executar: ({service,ator,params,body}) => service.avancarRemoto(ator,params.codigo,body) },
  { caminho: ['salas',':codigo','reiniciar'], metodo: 'POST', docente: true, corpo: true, executar: ({service,ator,params,body}) => service.reiniciarSala(ator,params.codigo,body) },
  { caminho: ['salas',':codigo','arquivar'], metodo: 'POST', docente: true, corpo: true, executar: ({service,ator,params,body}) => service.arquivarSala(ator,params.codigo,body) },
  { caminho: ['salas',':codigo','editar'], metodo: 'POST', docente: true, corpo: true, executar: ({service,ator,params,body}) => service.editarSala(ator,params.codigo,body) },
  { caminho: ['planos','gerar-anual'], metodo: 'POST', docente: true, corpo: true, ia: true,
    executar: ({service,ator,body,configIA,request}) => service.gerarPlanoAnual(ator,body,configIA,{signal:request.signal}) },
  { caminho: ['planos','pesquisar-anual'], metodo: 'POST', docente: true, corpo: true, ia: true,
    executar: ({service,ator,body,configIA,request}) => service.pesquisarAnual(ator,body,configIA,{signal:request.signal}) },
  { caminho: ['planos'], metodo: 'GET', docente: true,
    executar: ({ service, ator }) => service.listarPlanos(ator) },
  { caminho: ['planos', ':id'], metodo: 'GET', docente: true,
    executar: ({ service, ator, params }) => service.obterPlano(ator, params.id) },
  { caminho: ['planos'], metodo: 'POST', docente: true, corpo: true,
    executar: ({ service, ator, body }) => service.salvarPlano(ator, body) },
  {
    caminho: ['catalogo'],
    metodo: 'GET',
    docente: true,
    executar: ({ service, ator }) => service.catalogo(ator),
  },
  {
    caminho: ['gerar'],
    ia: true,
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, configIA }) =>
      service.gerar(ator, body, configIA),
  },
  {
    caminho: ['questoes'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body }) => service.salvarQuestao(ator, body),
  },
  {
    caminho: ['questoes', ':id', 'revisar'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.revisarQuestao(ator, params.id, body),
  },
  {
    caminho: ['questoes', 'retroativo'],
    metodo: 'GET',
    docente: true,
    executar: ({ service, ator }) => service.previaRetroativa(ator),
  },
  {
    caminho: ['questoes', ':id', 'adaptar'],
    ia: true,
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, params, request, configIA }) =>
      service.prepararVariantes(ator, {
        ...(body || {}),
        questaoId: params.id,
        configIA,
        signal: request.signal,
      }),
  },
  {
    caminho: ['questoes', ':id', 'variantes', 'aprovar'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.aprovarVariantes(ator, params.id, body),
  },
  {
    caminho: ['salas'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body }) => service.criarSala(ator, body),
  },
  {
    caminho: ['salas', ':codigo', 'entrar'],
    metodo: 'POST',
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.entrar(ator, params.codigo, body),
  },
  {
    caminho: ['salas', ':codigo', 'correcoes'],
    metodo: 'GET',
    docente: true,
    executar: ({ service, ator, params }) => service.listarCorrecoesAbertas(ator, params.codigo),
  },
  {
    caminho: ['salas', ':codigo', 'estado'],
    metodo: 'GET',
    executar: ({ service, ator, params }) =>
      service.estado(ator, params.codigo),
  },
  {
    caminho: ['salas', ':codigo', 'comandos'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.comandar(ator, params.codigo, body),
  },
  {
    caminho: ['salas', ':codigo', 'respostas'],
    metodo: 'POST',
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.responder(ator, params.codigo, body),
  },
  {
    caminho: ['avaliacoes', 'contexto'],
    metodo: 'GET',
    docente: true,
    executar: ({ service, ator }) => service.contextoAvaliacao(ator),
  },
  {
    caminho: ['avaliacoes'],
    metodo: 'GET',
    docente: true,
    executar: ({ service, ator, request }) => {
      const sp = new URL(request.url).searchParams;
      return service.listarAvaliacoes(ator, Object.fromEntries(sp.entries()));
    },
  },
  {
    caminho: ['avaliacoes', 'minhas'],
    metodo: 'GET',
    executar: ({ service, ator }) => service.minhasAvaliacoes(ator),
  },
  {
    caminho: ['salas', ':codigo', 'relatorio'],
    metodo: 'GET',
    executar: ({ service, ator, params }) => service.relatorioSala(ator, params.codigo),
  },
  {
    caminho: ['salas', ':codigo', 'avaliacao', 'revisar'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.revisarNotaAvaliacao(ator, params.codigo, body),
  },
  {
    caminho: ['salas', ':codigo', 'avaliacao', 'finalizar'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.finalizarAvaliacao(ator, params.codigo, body),
  },
  {
    caminho: ['salas', ':codigo', 'avaliacao', 'sincronizar'],
    metodo: 'POST',
    docente: true,
    corpo: true,
    executar: ({ service, ator, body, params }) =>
      service.sincronizarDiario(ator, params.codigo, body),
  },
];

function combina(padrao, partes) {
  if (padrao.length !== partes.length) return false;
  return padrao.every(
    (segmento, indice) => segmento.startsWith(':') || segmento === partes[indice],
  );
}

function resolverRota(partes) {
  const mesmaForma = DEFINICOES.filter((definicao) =>
    combina(definicao.caminho, partes),
  );
  if (!mesmaForma.length) throw falha(404);
  return { mesmaForma };
}

/**
 * Handler puro: recebe o serviço e o autenticador injetados, sem Firebase.
 * Erros públicos preservam mensagem; os demais usam texto genérico.
 */
export function criarHandlerAulaGamificada({ service, autenticar }) {
  return async function handler(request, contexto) {
    let segredo = request.headers.get('x-user-ai-key') || null;
    let definicaoAtual = null;
    try {
      const partes = await partesDoContexto(contexto);
      const { mesmaForma } = resolverRota(partes);
      const definicao = mesmaForma.find(
        (candidata) => candidata.metodo === request.method,
      );
      if (!definicao) throw falha(405);
      definicaoAtual = definicao;

      exigirOrigem(request);
      const ator = await autenticar(request);
      if (definicao.docente && ator?.tipo !== 'professor') throw falha(403);

      const params = Object.fromEntries(
        definicao.caminho
          .map((segmento, indice) => [segmento, partes[indice]])
          .filter(([segmento]) => segmento.startsWith(':'))
          .map(([segmento, valor]) => [segmento.slice(1), valor]),
      );
      const body = definicao.corpo ? await lerBody(request) : null;
      const configIA = definicao.ia ? await resolverConfiguracaoCofreIA(request, extractUserAIConfigFromHeaders(request.headers)) : null;
      if (configIA?.apiKey) segredo = configIA.apiKey;
      const dados = await executarComContextoConsumo(derivarIdentidadeAtor(ator), () =>
        definicao.executar({
          service,
          ator,
          body,
          params,
          request,
          configIA,
        }),
      );
      return responder(dados, 200, segredo);
    } catch (erro) {
      const { status, headers: headersExtras, categoria, ...corpo } = erroPublico(erro);
      if (categoria === 'SERVICE_QUOTA_EXCEEDED') {
        const operacao = definicaoAtual
          ? `${definicaoAtual.metodo} /${definicaoAtual.caminho.join('/')}`
          : `${request.method} /aula-gamificada`;
        console.warn('Limite de leitura atingido em Aula Gamificada:', { categoria, operacao });
      }
      return responder(corpo, status, segredo, headersExtras);
    }
  };
}
