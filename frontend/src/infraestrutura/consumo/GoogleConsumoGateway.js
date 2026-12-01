import { janelaCota, moduloSeguro, somarPontosMetricas } from '@/dominio/consumo/metricas';
const METRICAS = {
  leituras: 'read_ops_count',
  gravacoes: 'write_ops_count',
  exclusoes: 'delete_ops_count'
};
export class GoogleConsumoGateway {
  constructor({
    projectId,
    getAccessToken,
    fetcher = fetch,
    agora = () => new Date(),
    maxPaginas = 20
  }) {
    if (!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(projectId || '')) throw Error('Projeto de observabilidade inválido.');
    Object.assign(this, {
      projectId,
      getAccessToken,
      fetcher,
      agora,
      maxPaginas
    });
  }
  async solicitar(url, body) {
    const t = await this.getAccessToken();
    const token = typeof t === 'string' ? t : t?.access_token;
    if (!token) throw Object.assign(Error('Credencial indisponível.'), {
      code: 'GOOGLE_PERMISSION_DENIED'
    });
    const res = await this.fetcher(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      ...(body ? {
        body: JSON.stringify(body)
      } : {}),
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) throw Object.assign(Error('Observabilidade Google indisponível.'), {
      code: res.status === 403 || res.status === 401 ? 'GOOGLE_PERMISSION_DENIED' : 'GOOGLE_UNAVAILABLE'
    });
    return res.json();
  }
  async metrica(campo, janela = janelaCota(this.agora())) {
    if (!METRICAS[campo]) throw Error('Métrica inválida.');
    let pageToken,
      total = 0,
      amostras = 0,
      ultimaAmostra = null;
    for (let i = 0; i < this.maxPaginas; i++) {
      const params = new URLSearchParams({
        filter: `metric.type="firestore.googleapis.com/document/${METRICAS[campo]}" AND resource.type="firestore.googleapis.com/Database" AND resource.labels.database_id="(default)"`,
        'interval.startTime': janela.inicio,
        'interval.endTime': janela.fim,
        view: 'FULL',
        pageSize: '1000',
        ...(pageToken ? {
          pageToken
        } : {})
      });
      const d = await this.solicitar(`https://monitoring.googleapis.com/v3/projects/${this.projectId}/timeSeries?${params}`);
      total += somarPontosMetricas(d.timeSeries || []);
      for (const s of d.timeSeries || []) for (const p of s.points || []) {
        amostras++;
        const ts = p.interval?.endTime;
        if (ts && (!ultimaAmostra || ts > ultimaAmostra)) ultimaAmostra = ts;
      }
      pageToken = d.nextPageToken;
      if (!pageToken) return {
        valor: total,
        semAmostras: amostras === 0,
        ultimaAmostra,
        origem: 'google_monitoring'
      };
    }
    throw Object.assign(Error('Consulta incompleta.'), {
      code: 'GOOGLE_DATA_TRUNCATED'
    });
  }
  async modulos(janela = janelaCota(this.agora())) {
    let pageToken;
    const mapa = new Map();
    let paginas = 0;
    do {
      const d = await this.solicitar('https://logging.googleapis.com/v2/entries:list', {
        resourceNames: [`projects/${this.projectId}`],
        filter: `logName="projects/${this.projectId}/logs/rotinadocente-consumo" AND timestamp >= "${janela.inicio}" AND timestamp <= "${janela.fim}"`,
        pageSize: 5000,
        orderBy: 'timestamp asc',
        ...(pageToken ? {
          pageToken
        } : {})
      });
      for (const entry of d.entries || []) {
        const e = entry.jsonPayload || {};
        const modulo = moduloSeguro(e.modulo);
        const r = mapa.get(modulo) || {
          modulo,
          leituras: 0,
          gravacoes: 0,
          exclusoes: 0,
          falhas: 0,
          chamadasIA: 0,
          tokensIA: 0
        };
        for (const campo of ['leituras', 'gravacoes', 'exclusoes', 'falhas', 'chamadasIA', 'tokensIA']) {
          const n = Number(e[campo]);
          if (Number.isSafeInteger(n) && n >= 0 && n <= 1e9) r[campo] += n;
        }
        mapa.set(modulo, r);
      }
      pageToken = d.nextPageToken;
      paginas++;
    } while (pageToken && paginas < this.maxPaginas);
    return {
      itens: [...mapa.values()].sort((a, b) => b.leituras - a.leituras),
      truncado: Boolean(pageToken),
      origem: 'instrumentacao_servidor',
      estimado: true
    };
  }
  async gravarEventos(entries) {
    if (!entries.length) return;
    return this.solicitar('https://logging.googleapis.com/v2/entries:write', {
      logName: `projects/${this.projectId}/logs/rotinadocente-consumo`,
      resource: {
        type: 'global'
      },
      entries: entries.map(e => ({
        insertId: e.id,
        timestamp: e.timestamp,
        severity: 'INFO',
        jsonPayload: Object.fromEntries(['modulo', 'leituras', 'gravacoes', 'exclusoes', 'falhas', 'chamadasIA', 'tokensIA'].filter(k => e[k] !== undefined).map(k => [k, k === 'modulo' ? moduloSeguro(e[k]) : e[k]]))
      }))
    });
  }
}
