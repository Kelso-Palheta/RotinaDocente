const mensagens = { 400: 'Requisição inválida.', 401: 'Sessão inválida ou expirada.', 403: 'Acesso não autorizado.', 404: 'Aluno ou turma não encontrados no seu Diário.', 409: 'Conflito de acesso. Confira o cadastro e a associação no Diário.', 413: 'Limite de dados excedido.', 415: 'Envie JSON.', 503: 'Registro de acessos indisponível. Tente novamente.' };
const resposta = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
const erro = status => Object.assign(new Error(mensagens[status]), { status });
function origemPropria(request) {
  try {
    const url = new URL(request.url);
    const host = request.headers.get('host');
    if (host && /[\s\/\\@?#,]/.test(host)) return false;
    const esperada = host ? new URL(`${url.protocol}//${host}`).origin : url.origin;
    return request.headers.get('origin') === esperada;
  } catch { return false; }
}
async function ler(request) {
  if (Number(request.headers.get('content-length')) > 16384) throw erro(413);
  if (!request.headers.get('content-type')?.includes('application/json')) throw erro(415);
  const reader = request.body?.getReader();
  if (!reader) throw erro(400);
  const chunks = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) { await reader.cancel(); throw erro(413); }
    chunks.push(value);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw erro(400);
    return body;
  } catch { throw erro(400); }
}
export function criarHttpRegistro({ autenticar, obterRegistro }) {
  return async request => {
    try {
      if (!origemPropria(request)) throw erro(403);
      if (!/^Bearer [^\s]+$/i.test(request.headers.get('authorization') || '')) throw erro(401);
      let ator;
      try { ator = await autenticar(request); } catch { throw erro(401); }
      if (ator?.tipo !== 'professor' || !ator.uid) throw erro(403);
      const body = await ler(request);
      if (!['resolver', 'registrar', 'listar', 'limpar'].includes(body.acao)) throw erro(400);
      const dados = body.acao === 'limpar' ? { loginKeys: body.loginKeys, cursor: body.cursor } : { turmaId: body.turmaId, alunoId: body.alunoId, modulo: body.modulo, loginKey: body.loginKey, preservarContexto: body.preservarContexto === true };
      const registro = obterRegistro();
      return resposta(await registro[body.acao](ator.uid, dados));
    } catch (e) {
      const status = Object.hasOwn(mensagens, e?.status) ? Number(e.status) : 503;
      return resposta({ error: mensagens[status] }, status);
    }
  };
}
