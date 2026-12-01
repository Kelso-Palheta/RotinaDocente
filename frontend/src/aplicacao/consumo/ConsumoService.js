import { janelaCota, LIMITES_COTA, alertaCota } from '@/dominio/consumo/metricas';
export class ConsumoService {
  constructor({
    gateway,
    agora = () => new Date(),
    saude = () => null
  }) {
    Object.assign(this, {
      gateway,
      agora,
      saude
    });
    this.cache = null;
    this.emVoo = null;
    this.cacheFiltros = new Map();
    this.emVooFiltros = new Map();
  }
  normalizarFiltros(filtros = {}) {
    return {
      uid: String(filtros?.uid ?? '').trim(),
      modulo: String(filtros?.modulo ?? '').trim(),
      dataInicio: String(filtros?.dataInicio ?? '').trim(),
      dataFim: String(filtros?.dataFim ?? '').trim(),
    };
  }
  async carregar(filtros = {}) {
    const now = this.agora();
    const janela = janelaCota(now);
    const f = this.normalizarFiltros(filtros);
    const temFiltro = Boolean(f.uid || f.modulo || f.dataInicio || f.dataFim);
    if (!temFiltro) {
      if (this.cache && this.cache.janela.dia === janela.dia && now.getTime() - Date.parse(this.cache.consultadoEm) < 60000) return this.cache;
      if (this.emVoo?.dia === janela.dia) return this.emVoo.promise;
      const voo = { dia: janela.dia };
      voo.promise = this.consultar(janela, now).finally(() => {
        if (this.emVoo === voo) this.emVoo = null;
      });
      this.emVoo = voo;
      return voo.promise;
    }
    const chave = JSON.stringify([janela.dia, f]);
    const emCache = this.cacheFiltros.get(chave);
    if (emCache && now.getTime() - Date.parse(emCache.consultadoEm) < 60000) return emCache;
    if (this.emVooFiltros.has(chave)) return this.emVooFiltros.get(chave);
    const prom = this.consultarFiltrado(janela, now, f, chave).finally(() => {
      this.emVooFiltros.delete(chave);
    });
    this.emVooFiltros.set(chave, prom);
    return prom;
  }
  async consultarFiltrado(janela, now, filtros, chave) {
    const baseGlobal = (this.cache && this.cache.janela.dia === janela.dia && now.getTime() - Date.parse(this.cache.consultadoEm) < 60000)
      ? this.cache
      : await this.carregar({});
    let porModulo;
    try {
      porModulo = await this.gateway.modulos(janela, filtros);
    } catch (err) {
      if (err?.status === 422) throw err;
      porModulo = {
        itens: [],
        porUsuario: [],
        indisponivel: true,
        erro: err?.code === 'GOOGLE_PERMISSION_DENIED' ? 'permissao_ausente' : 'indisponivel'
      };
    }
    const result = {
      ...baseGlobal,
      consultadoEm: now.toISOString(),
      filtrosAplicados: filtros,
      consultaFiltrada: porModulo,
      saudeTelemetria: this.saude(),
    };
    if (this.cacheFiltros.size >= 20) this.cacheFiltros.clear();
    this.cacheFiltros.set(chave, result);
    return result;
  }
  async consultar(janela, now) {
    const campos = ['leituras', 'gravacoes', 'exclusoes'];
    const rs = await Promise.allSettled([...campos.map(c => this.gateway.metrica(c, janela)), this.gateway.modulos(janela)]);
    const metricas = Object.fromEntries(campos.map((c, i) => {
      const r = rs[i];
      return [c, r.status === 'fulfilled' ? {
        ...r.value,
        limite: LIMITES_COTA[c],
        alerta: alertaCota(r.value.valor, LIMITES_COTA[c])
      } : {
        valor: null,
        limite: LIMITES_COTA[c],
        alerta: 'indisponivel',
        erro: r.reason?.code === 'GOOGLE_PERMISSION_DENIED' ? 'permissao_ausente' : r.reason?.code === 'GOOGLE_DATA_TRUNCATED' ? 'dados_incompletos' : 'indisponivel'
      }];
    }));
    const logs = rs[3];
    const result = {
      janela,
      consultadoEm: now.toISOString(),
      metricas,
      porModulo: logs.status === 'fulfilled' ? logs.value : {
        itens: [],
        indisponivel: true,
        erro: logs.reason?.code === 'GOOGLE_PERMISSION_DENIED' ? 'permissao_ausente' : 'indisponivel'
      },
      saudeTelemetria: this.saude(),
      avisos: ['Dados do Google têm atraso de amostragem e não equivalem à fatura ou ao saldo exato de cota.', 'Estimativas por módulo abrangem operações instrumentadas desde a publicação; console, outros clientes, índices, regras e retries internos podem divergir.', 'IA e OCR usam quotas próprias; salvar e consultar materiais pode consumir Firestore.']
    };
    if (!this.cache || this.cache.consultadoEm <= result.consultadoEm) this.cache = result;
    return result;
  }
}
