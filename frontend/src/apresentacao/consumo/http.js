export function criarHandlerConsumo({
  verificarToken,
  service,
  adminUids = [],
  adminEmail = 'kelsopalhetadev@gmail.com'
}) {
  const resposta = (body, status) => new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
  return async request => {
    const match = /^Bearer ([^\s]+)$/i.exec(request.headers.get('authorization') || '');
    if (!match) return resposta({
      error: 'Faça login com a conta Firebase do administrador.'
    }, 401);
    let c;
    try {
      c = await verificarToken(match[1]);
    } catch {
      return resposta({
        error: 'Sessão inválida ou expirada.'
      }, 401);
    }
    if (!c?.uid) return resposta({
      error: 'Sessão inválida.'
    }, 401);
    if (!adminUids.includes(c.uid) && !(c.email_verified === true && typeof c.email === 'string' && c.email.toLowerCase() === adminEmail.toLowerCase())) return resposta({
      error: 'Painel exclusivo do administrador proprietário.'
    }, 403);
    try {
      const sp = new URL(request.url, 'http://localhost').searchParams;
      if (sp.get('verificar') === '1') {
        return resposta({ autorizado: true }, 200);
      }
      const filtros = {
        uid: sp.get('uid') || '',
        modulo: sp.get('modulo') || '',
        dataInicio: sp.get('dataInicio') || '',
        dataFim: sp.get('dataFim') || '',
      };
      return resposta(await service.carregar(filtros), 200);
    } catch (e) {
      if (e?.status === 422) return resposta({ error: e.message }, 422);
      return resposta({
        error: 'Não foi possível consultar o consumo. Nenhum valor zero foi presumido.'
      }, 503);
    }
  };
}
