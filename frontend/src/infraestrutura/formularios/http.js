import { falhaFormulario } from '@/dominio/formularios/estados';
import { lerCorpoJsonLimitado, validarOrigemMutacao } from './acessoServidor';

export const HEADERS_FORMULARIOS = Object.freeze({
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
});

const MENSAGENS_PADRAO = {
  400: 'Requisição inválida.',
  401: 'Sessão inválida ou expirada.',
  403: 'Acesso não autorizado.',
  404: 'Recurso não encontrado.',
  405: 'Método não permitido.',
  409: 'Conflito de revisão ou estado.',
  413: 'Conteúdo excede o limite permitido.',
  422: 'Dados inválidos.',
  503: 'Serviço temporariamente indisponível.',
};

export function respostaJsonPrivada(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: HEADERS_FORMULARIOS,
  });
}

function tratarErro(err) {
  const status = [400, 401, 403, 404, 405, 409, 413, 422, 503].includes(err?.status)
    ? err.status
    : 503;
  return respostaJsonPrivada(
    { message: err?.publica ? err.message : MENSAGENS_PADRAO[status] },
    status
  );
}

async function executarComSeguranca(request, { metodo, mutacao = false, autenticar, acao }) {
  try {
    if (request.method !== metodo) throw falhaFormulario(405, 'Método não permitido.');
    if (mutacao) validarOrigemMutacao(request);
    const ator = await autenticar(request);
    const body = mutacao ? await lerCorpoJsonLimitado(request) : null;
    const { data, status = 200 } = await acao(ator, body, request);
    return respostaJsonPrivada(data, status);
  } catch (err) {
    return tratarErro(err);
  }
}

export function criarHandlerFormularios({ autenticar, service }) {
  return {
    turmas: (req) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => ({ data: await service.listarTurmas(ator) }),
      }),
    listar: (req) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => {
          const u = new URL(req.url);
          const data = await service.listar(ator, {
            cursor: u.searchParams.get('cursor') || null,
            limite: u.searchParams.get('limite') || undefined,
          });
          return { data };
        },
      }),
    criar: (req) =>
      executarComSeguranca(req, {
        metodo: 'POST',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => ({ data: { formulario: await service.criar(ator, body) }, status: 201 }),
      }),
    obter: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => ({ data: { formulario: await service.obter(ator, id) } }),
      }),
    atualizar: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'PATCH',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => ({ data: { formulario: await service.atualizar(ator, id, body) } }),
      }),
    publicar: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'POST',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => {
          const res = await service.publicar(ator, id, body);
          return { data: res, status: res.replay ? 200 : 201 };
        },
      }),
  };
}

export function criarHandlerAplicacoes({ autenticar, service }) {
  return {
    reabrir: (req, id) => executarComSeguranca(req, {
      metodo: 'POST', mutacao: true, autenticar,
      acao: async (ator, body) => ({ data: await service.reabrir(ator, id, body) }),
    }),
    notas: (req, id) => executarComSeguranca(req, {
      metodo: 'GET', autenticar,
      acao: async ator => { const u = new URL(req.url); return { data: await service.listarNotas(ator, id, {
        cursor: u.searchParams.get('cursor') || null, limite: u.searchParams.get('limite') || undefined,
      }) }; },
    }),
    configurarNota: (req, id) => executarComSeguranca(req, {
      metodo: 'PUT', mutacao: true, autenticar,
      acao: async (ator, body) => ({ data: await service.configurarCalculoNota(ator, id, body) }),
    }),
    listar: (req) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => {
          const u = new URL(req.url);
          const data = await service.listar(ator, {
            turmaId: u.searchParams.get('turmaId') || null,
            estado: u.searchParams.get('estado') || null,
            cursor: u.searchParams.get('cursor') || null,
            limite: u.searchParams.get('limite') || undefined,
          });
          return { data };
        },
      }),
    obter: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => ({ data: await service.obterAcompanhamento(ator, id) }),
      }),
    respostas: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => {
          const u = new URL(req.url);
          const data = await service.listarRespostas(ator, id, {
            cursor: u.searchParams.get('cursor') || null,
            limite: u.searchParams.get('limite') || undefined,
            destId: u.searchParams.get('destId') || null,
          });
          return { data };
        },
      }),
    encerrar: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'POST',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => ({ data: await service.encerrar(ator, id, body) }),
      }),
    revogar: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'POST',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => ({ data: await service.revogarDestinatario(ator, id, body) }),
      }),
    excluir: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'DELETE',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => ({ data: await service.excluir(ator, id, body) }),
      }),
  };
}

export function criarHandlerAlunoFormularios({ autenticar, service }) {
  return {
    listar: (req) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => {
          const u = new URL(req.url);
          const data = await service.listarCards(ator, {
            cursor: u.searchParams.get('cursor') || null,
            limite: u.searchParams.get('limite') || undefined,
          });
          return { data };
        },
      }),
    obter: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'GET',
        autenticar,
        acao: async (ator) => ({ data: await service.obterFormulario(ator, id) }),
      }),
    rascunho: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'PUT',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => ({ data: { rascunho: await service.salvarRascunho(ator, id, body) } }),
      }),
    enviar: (req, id) =>
      executarComSeguranca(req, {
        metodo: 'POST',
        mutacao: true,
        autenticar,
        acao: async (ator, body) => ({ data: await service.enviarResposta(ator, id, body) }),
      }),
  };
}

/** Todas as mutações do Diário exigem sessão docente e origem explícita. */
export function criarHandlerEnvioDiario({ autenticar, service }) {
  const get = (acao) => (req, id) =>
    executarComSeguranca(req, {
      metodo: 'GET',
      autenticar,
      acao: async (ator) => ({ data: await acao(ator, id, req) }),
    });
  const post = (acao) => (req, id) =>
    executarComSeguranca(req, {
      metodo: 'POST',
      mutacao: true,
      autenticar,
      acao: async (ator, body) => ({ data: await acao(ator, id, body) }),
    });
  return {
    destinos: get((ator, id) => service.destinos(ator, id)),
    previa: post((ator, id, body) => service.previa(ator, id, body)),
    confirmar: post((ator, id, body) => service.confirmar(ator, id, body)),
    envios: get((ator, id, req) =>
      service.envios(ator, id, {
        cursor: new URL(req.url).searchParams.get('cursor') || null,
      }),
    ),
    previaDesfazer: post((ator, id, body) =>
      service.previaDesfazer(ator, id, body),
    ),
  };
}
