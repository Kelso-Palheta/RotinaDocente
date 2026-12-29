import { getClientAIHeaders } from '@/utils/aiHeaders';

const PREFIXO = '/api/aula-gamificada';

export function gerarRequestId(prefixo = 'req') {
  const aleatorio =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefixo}_${aleatorio}`;
}

async function requisitar(caminho, { method = 'GET', body, obterToken, incluirBYOK = false, signal, fetcher = fetch } = {}) {
  const headers = {};

  if (obterToken) {
    const token = await obterToken();
    if (!token) {
      const erroAuth = new Error('Faça login de professor com sua conta Firebase para continuar.');
      erroAuth.status = 401;
      erroAuth.code = 'AUTH_REQUIRED';
      throw erroAuth;
    }
    headers.Authorization = `Bearer ${token}`;
  }

  if (incluirBYOK) {
    const aiHeaders = getClientAIHeaders();
    if (aiHeaders && typeof aiHeaders === 'object') {
      Object.assign(headers, aiHeaders);
    }
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const resposta = await fetcher(`${PREFIXO}${caminho}`, {
    method,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const dados = await resposta.json().catch(() => ({}));

function parseRetryAfterSegundos(valor) {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  if (!/^\d+$/.test(limpo)) return null;
  const seg = Number(limpo);
  return Number.isFinite(seg) && seg > 0 ? seg : null;
}

  if (!resposta.ok) {
    const mensagem =
      dados?.message ||
      dados?.error ||
      'Não foi possível concluir a operação agora. Tente novamente.';
    const erro = new Error(mensagem);
    erro.status = resposta.status;
    erro.code = dados?.error || `HTTP_${resposta.status}`;
    const retryAfterSeconds = parseRetryAfterSegundos(resposta.headers?.get?.('retry-after'));
    if (retryAfterSeconds !== null) {
      erro.retryAfterSeconds = retryAfterSeconds;
    }
    if (erro.code === 'SERVICE_QUOTA_EXCEEDED') {
      erro.quotaExceeded = true;
    }
    erro.payload = dados;
    throw erro;
  }

  return dados;
}

export async function buscarCatalogo({ obterToken, signal, fetcher } = {}) {
  return requisitar('/catalogo', { method: 'GET', obterToken, signal, fetcher });
}

export async function gerarQuestoesIA({ entrada, obterToken, signal, fetcher } = {}) {
  return requisitar('/gerar', {
    method: 'POST',
    body: entrada,
    obterToken,
    incluirBYOK: true,
    signal,
    fetcher,
  });
}

export async function salvarQuestao({ questao, expectedRevision, requestId, obterToken, signal, fetcher } = {}) {
  const payload = {
    questao,
    requestId: requestId || gerarRequestId('questao'),
    ...(expectedRevision !== undefined && expectedRevision !== null ? { expectedRevision } : {}),
  };
  return requisitar('/questoes', {
    method: 'POST',
    body: payload,
    obterToken,
    signal,
    fetcher,
  });
}

export async function revisarQuestao({ id, expectedRevision, requestId, obterToken, signal, fetcher } = {}) {
  return requisitar(`/questoes/${encodeURIComponent(id)}/revisar`, {
    method: 'POST',
    body: {
      expectedRevision,
      requestId: requestId || gerarRequestId('revisar'),
    },
    obterToken,
    signal,
    fetcher,
  });
}

export async function adaptarQuestaoVariantes({ id, formatos, requestId, obterToken, signal, fetcher } = {}) {
  return requisitar(`/questoes/${encodeURIComponent(id)}/adaptar`, {
    method: 'POST',
    body: {
      formatos,
      requestId: requestId || gerarRequestId('adaptar'),
    },
    obterToken,
    incluirBYOK: true,
    signal,
    fetcher,
  });
}

export async function aprovarVariantesQuestao({
  id,
  formatos,
  edicoes,
  versoesVariantes,
  expectedRevision,
  requestId,
  obterToken,
  signal,
  fetcher,
} = {}) {
  return requisitar(`/questoes/${encodeURIComponent(id)}/variantes/aprovar`, {
    method: 'POST',
    body: {
      formatos,
      ...(edicoes && Object.keys(edicoes).length ? { edicoes } : {}),
      ...(versoesVariantes && Object.keys(versoesVariantes).length ? { versoesVariantes } : {}),
      expectedRevision,
      requestId: requestId || gerarRequestId('aprovar_var'),
    },
    obterToken,
    signal,
    fetcher,
  });
}

export async function buscarPreviaRetroativaQuestoes({ obterToken, signal, fetcher } = {}) {
  return requisitar('/questoes/retroativo', {
    method: 'GET',
    obterToken,
    signal,
    fetcher,
  });
}

export async function criarSala({ configuracao, requestId, obterToken, signal, fetcher } = {}) {
  return requisitar('/salas', {
    method: 'POST',
    body: {
      ...configuracao,
      requestId: requestId || gerarRequestId('sala'),
    },
    obterToken,
    signal,
    fetcher,
  });
}

export async function entrarSala({ codigo, requestId, signal, fetcher } = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/entrar`, {
    method: 'POST',
    body: {
      requestId: requestId || gerarRequestId('entrar'),
    },
    signal,
    fetcher,
  });
}

export async function obterEstadoSala({ codigo, obterToken, signal, fetcher } = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/estado`, {
    method: 'GET',
    obterToken,
    signal,
    fetcher,
  });
}

export async function enviarComandoSala({
  codigo,
  acao,
  expectedRevision,
  rodada,
  requestId,
  obterToken,
  signal,
  fetcher,
  ...extras
} = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/comandos`, {
    method: 'POST',
    body: {
      acao,
      expectedRevision,
      rodada,
      requestId: requestId || gerarRequestId('cmd'),
      ...extras,
    },
    obterToken,
    signal,
    fetcher,
  });
}

export async function enviarRespostaSala({ codigo, rodada, requestId, resposta, signal, fetcher } = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/respostas`, {
    method: 'POST',
    body: {
      rodada,
      requestId: requestId || gerarRequestId('resp'),
      resposta,
    },
    signal,
    fetcher,
  });
}

export async function obterContextoAvaliacao({ obterToken, signal, fetcher } = {}) {
  return requisitar('/avaliacoes/contexto', { method: 'GET', obterToken, signal, fetcher });
}

export async function listarAvaliacoes({ filtros = {}, obterToken, signal, fetcher } = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(filtros || {})) {
    if (v !== undefined && v !== null && String(v).trim() !== '') sp.set(k, String(v));
  }
  const qs = sp.toString();
  return requisitar(`/avaliacoes${qs ? `?${qs}` : ''}`, { method: 'GET', obterToken, signal, fetcher });
}

export async function obterRelatorioSala({ codigo, obterToken, signal, fetcher } = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/relatorio`, {
    method: 'GET',
    obterToken,
    signal,
    fetcher,
  });
}

export async function revisarNotaAvaliacao({
  codigo,
  expectedRevision,
  participanteId,
  notaRevisada,
  justificativa,
  requestId,
  obterToken,
  signal,
  fetcher,
} = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/avaliacao/revisar`, {
    method: 'POST',
    body: {
      expectedRevision,
      participanteId,
      notaRevisada,
      justificativa,
      requestId: requestId || gerarRequestId('rev_nota'),
    },
    obterToken,
    signal,
    fetcher,
  });
}

export async function finalizarAvaliacao({
  codigo,
  expectedRevision,
  zerarAusentes = false,
  publicarPortal = false,
  requestId,
  obterToken,
  signal,
  fetcher,
} = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/avaliacao/finalizar`, {
    method: 'POST',
    body: {
      expectedRevision,
      zerarAusentes,
      publicarPortal,
      requestId: requestId || gerarRequestId('fin_av'),
    },
    obterToken,
    signal,
    fetcher,
  });
}

export async function sincronizarAvaliacaoDiario({
  codigo,
  expectedRevision,
  diarioRevisionEsperada,
  turmaIds,
  parcial = false,
  previaId,
  participanteIds,
  dryRun = false,
  confirmarSobrescrita = false,
  reconciliarAusentes = false,
  requestId,
  obterToken,
  signal,
  fetcher,
} = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/avaliacao/sincronizar`, {
    method: 'POST',
    body: {
      expectedRevision,
      ...(parcial ? { parcial: true } : {}),
      ...(previaId !== undefined ? { previaId } : {}),
      ...(participanteIds !== undefined ? { participanteIds } : {}),
      ...(diarioRevisionEsperada !== undefined ? { diarioRevisionEsperada } : {}),
      ...(Array.isArray(turmaIds) ? { turmaIds } : {}),
      dryRun,
      confirmarSobrescrita,
      ...(reconciliarAusentes ? { reconciliarAusentes: true } : {}),
      requestId: requestId || gerarRequestId('sync_av'),
    },
    obterToken,
    signal,
    fetcher,
  });
}

export async function obterMinhasAvaliacoes({ signal, fetcher } = {}) {
  return requisitar('/avaliacoes/minhas', { method: 'GET', signal, fetcher });
}

export function obterCorrecoesAbertas({ codigo, obterToken, signal, fetcher } = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/correcoes`, { obterToken, signal, fetcher });
}

export function listarPlanos({ obterToken, signal, fetcher } = {}) {
  return requisitar('/planos', { obterToken, signal, fetcher });
}
export function obterPlano({ id, obterToken, signal, fetcher } = {}) {
  return requisitar(`/planos/${encodeURIComponent(id)}`, { obterToken, signal, fetcher });
}
export function salvarPlano({ plano, expectedRevision, requestId, obterToken, signal, fetcher } = {}) {
  return requisitar('/planos', { method: 'POST', body: { plano, expectedRevision, requestId }, obterToken, signal, fetcher });
}

export function gerarPlanoAnualIA({entrada,obterToken,signal,fetcher} = {}) {
  return requisitar('/planos/gerar-anual',{method:'POST',body:entrada,obterToken,incluirBYOK:true,signal,fetcher});
}
export function pesquisarCurriculoAnualIA({entrada,obterToken,signal,fetcher} = {}) {
  return requisitar('/planos/pesquisar-anual',{method:'POST',body:entrada,obterToken,incluirBYOK:true,signal,fetcher});
}

export function obterAtividadesJogos({signal,fetcher} = {}) {
  return requisitar('/atividades/minhas',{signal,fetcher});
}
export function avancarAtividadeRemota({codigo,rodada,requestId,signal,fetcher} = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/avancar`,{method:'POST',body:{rodada,requestId},signal,fetcher});
}
export function gerirSala({codigo,acao,requestId,prazoEmMs,obterToken,signal,fetcher} = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/${acao}`,{method:'POST',body:{confirmar:true,requestId,...(prazoEmMs?{prazoEmMs}:{})},obterToken,signal,fetcher});
}
export function editarSala({codigo,expectedRevision,configuracao,confirmarNovaVersao=false,requestId,obterToken,signal,fetcher} = {}) {
  return requisitar(`/salas/${encodeURIComponent(codigo)}/editar`,{
    method:'POST',
    body:{...configuracao,expectedRevision,confirmarNovaVersao,requestId:requestId||gerarRequestId('editar_sala')},
    obterToken,
    signal,
    fetcher,
  });
}
