import { janelaCota, MODULOS_CONSUMO, moduloSeguro, somarPontosMetricas } from '@/dominio/consumo/metricas';
const METRICAS = {
  leituras: 'read_ops_count',
  gravacoes: 'write_ops_count',
  exclusoes: 'delete_ops_count'
};
const INICIO_IDENTIDADE = '2026-12-01';
const CAMPOS_WHITELIST_LOG = ['modulo', 'atorUid', 'tipoAtor', 'responsavelUid', 'origem', 'leituras', 'gravacoes', 'exclusoes', 'falhas', 'chamadasIA', 'tokensIA'];

function validarUidFiltro(valor) {
  if (!valor) return null;
  const limpo = String(valor).trim();
  if (!/^[A-Za-z0-9_:-]{1,128}$/.test(limpo)) {
    throw Object.assign(Error('Filtro de UID inválido.'), { code: 'INVALID_FILTER', status: 422 });
  }
  return limpo;
}

function validarDataFiltro(valor) {
  if (!valor) return null;
  const limpo = String(valor).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
    throw Object.assign(Error('Data de filtro inválida.'), { code: 'INVALID_FILTER', status: 422 });
  }
  const [ano, mes, dia] = limpo.split('-').map(Number);
  const dt = new Date(Date.UTC(ano, mes - 1, dia, 12, 0, 0));
  if (dt.getUTCFullYear() !== ano || dt.getUTCMonth() !== mes - 1 || dt.getUTCDate() !== dia) {
    throw Object.assign(Error('Data de filtro inexistente no calendário.'), { code: 'INVALID_FILTER', status: 422 });
  }
  return limpo;
}

function intervaloDias(inicioIso, fimIso) {
  return Math.round((Date.parse(`${fimIso}T00:00:00Z`) - Date.parse(`${inicioIso}T00:00:00Z`)) / 86400000);
}

function limitesDiaPacifico(dataIso) {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  const inicio = janelaCota(new Date(Date.UTC(ano, mes - 1, dia, 12, 0, 0))).inicio;
  const inicioSeguinte = janelaCota(new Date(Date.UTC(ano, mes - 1, dia + 1, 12, 0, 0))).inicio;
  const fim = new Date(Date.parse(inicioSeguinte) - 1).toISOString();
  return { inicio, fim };
}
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
  async modulos(janela = janelaCota(this.agora()), filtros = {}) {
    const uid = validarUidFiltro(filtros.uid);
    const moduloFiltro = filtros.modulo ? (MODULOS_CONSUMO.includes(filtros.modulo) ? filtros.modulo : (() => { throw Object.assign(Error('Módulo inválido.'), { code: 'INVALID_FILTER', status: 422 }); })()) : null;
    const dataInicioBruta = validarDataFiltro(filtros.dataInicio);
    const dataFimBruta = validarDataFiltro(filtros.dataFim);
    const dataInicio = dataInicioBruta || (dataFimBruta ? dataFimBruta : null);
    const dataFim = dataFimBruta || (dataInicioBruta ? janela.dia : null);
    if (dataInicio && dataFim) {
      const diasInclusivos = intervaloDias(dataInicio, dataFim) + 1;
      if (diasInclusivos < 1 || diasInclusivos > 7) throw Object.assign(Error('Período máximo de consulta é de 7 dias.'), { code: 'INVALID_FILTER', status: 422 });
    }
    const tsInicio = dataInicio ? limitesDiaPacifico(dataInicio).inicio : janela.inicio;
    const tsFim = dataFim ? (dataFim === janela.dia ? janela.fim : limitesDiaPacifico(dataFim).fim) : janela.fim;
    let filtroLogging = `logName="projects/${this.projectId}/logs/rotinadocente-consumo" AND timestamp >= "${tsInicio}" AND timestamp <= "${tsFim}"`;
    if (moduloFiltro) filtroLogging += ` AND jsonPayload.modulo="${moduloFiltro}"`;
    if (uid) filtroLogging += ` AND (jsonPayload.atorUid="${uid}" OR jsonPayload.responsavelUid="${uid}")`;

    let pageToken;
    const mapa = new Map();
    const mapaUsuarios = new Map();
    let legadoNaoAtribuido = 0;
    let paginas = 0;
    do {
      const d = await this.solicitar('https://logging.googleapis.com/v2/entries:list', {
        resourceNames: [`projects/${this.projectId}`],
        filter: filtroLogging,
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
        const atorUid = e.atorUid ? String(e.atorUid) : 'legado_nao_atribuido';
        const tipoAtor = e.tipoAtor ? String(e.tipoAtor) : 'legado';
        const responsavelUid = e.responsavelUid ? String(e.responsavelUid) : null;
        const origem = e.origem ? String(e.origem) : 'legado';
        if (!e.atorUid || atorUid === 'sistema_nao_atribuido') legadoNaoAtribuido++;
        const chaveU = `${atorUid}:${tipoAtor}:${responsavelUid || ''}:${modulo}:${origem}`;
        const ru = mapaUsuarios.get(chaveU) || {
          atorUid,
          tipoAtor,
          responsavelUid,
          modulo,
          origem,
          leituras: 0,
          gravacoes: 0,
          exclusoes: 0,
          falhas: 0,
          chamadasIA: 0,
          tokensIA: 0
        };
        for (const campo of ['leituras', 'gravacoes', 'exclusoes', 'falhas', 'chamadasIA', 'tokensIA']) {
          const n = Number(e[campo]);
          if (Number.isSafeInteger(n) && n >= 0 && n <= 1e9) {
            r[campo] += n;
            ru[campo] += n;
          }
        }
        mapa.set(modulo, r);
        mapaUsuarios.set(chaveU, ru);
      }
      pageToken = d.nextPageToken;
      paginas++;
    } while (pageToken && paginas < this.maxPaginas);
    return {
      itens: [...mapa.values()].sort((a, b) => b.leituras - a.leituras),
      porUsuario: [...mapaUsuarios.values()].sort((a, b) => b.leituras - a.leituras),
      legadoNaoAtribuido,
      cobertura: {
        inicioIdentidade: INICIO_IDENTIDADE,
        fontes: ['instrumentacao_servidor'],
      },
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
        jsonPayload: Object.fromEntries(CAMPOS_WHITELIST_LOG.filter(k => e[k] !== undefined && e[k] !== null).map(k => [k, k === 'modulo' ? moduloSeguro(e[k]) : e[k]]))
      }))
    });
  }
}
