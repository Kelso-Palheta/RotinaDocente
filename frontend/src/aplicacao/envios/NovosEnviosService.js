import { createHash } from 'node:crypto';
const erro = (status, message) => Object.assign(new Error(message), {
  status
});
const idOK = id => typeof id === 'string' && id.length > 0 && id.length <= 128 && !/[\s/\\\x00-\x1f]/.test(id) && !id.includes('..');
export function validarRecurso(r) {
  if (!r || !['atividade', 'formulario', 'jogo'].includes(r.tipo) || !idOK(r.id) || r.turmaId != null && (!idOK(r.turmaId) || r.tipo !== 'atividade')) throw erro(400, 'Recurso inválido.');
  return {
    tipo: r.tipo,
    id: r.id,
    ...(r.turmaId ? {
      turmaId: r.turmaId
    } : {})
  };
}
export const chaveRecurso = r => createHash('sha256').update(JSON.stringify(validarRecurso(r))).digest('hex');
export class NovosEnviosService {
  constructor({
    store,
    agora = () => Date.now()
  }) {
    this.store = store;
    this.agora = agora;
  }
  async fonte(uid, r) {
    const paths = {
      atividade: `atividades/${r.id}`,
      formulario: `aplicacoesFormularios/${r.id}`,
      jogo: `aulaGamificadaSalas/${r.id}`
    };
    const raiz = await this.store.get(paths[r.tipo]);
    if (!raiz || (r.tipo === 'formulario' ? raiz.ownerUid : raiz.professorId) !== uid) throw erro(403, 'Recurso não autorizado.');
    if (r.tipo === 'atividade') {
      if (r.turmaId && !raiz.turmaIds?.includes(r.turmaId)) throw erro(403, 'Turma não autorizada.');
      return {
        colecao: 'entregas',
        campo: 'submittedAt',
        timestamp: true,
        filtros: [['activityId', '==', r.id], ...(r.turmaId ? [['turmaId', '==', r.turmaId]] : [])],
        rotulo: 'envios'
      };
    }
    if (r.tipo === 'formulario') return {
      colecao: `aplicacoesFormularios/${r.id}/respostas`,
      campo: 'enviadoEmMs',
      filtros: [],
      rotulo: 'respostas'
    };
    const remota = raiz.modoAplicacao === 'remota';
    return {
      colecao: `aulaGamificadaSalas/${r.id}/${remota ? 'participantes' : 'respostas'}`,
      campo: remota ? 'concluidaEmMs' : 'ultimoRecibo.recebidoEmMs',
      filtros: [],
      minimo: 0,
      rotulo: remota ? 'conclusões' : 'respostas novas/atualizadas'
    };
  }
  async executar(uid, body) {
    if (!idOK(uid)) throw erro(403, 'Identidade inválida.');
    if (!['listar', 'visto'].includes(body?.acao)) throw erro(400, 'Ação inválida.');
    const corte = this.agora();
    if (body.acao === 'visto') {
      const r = validarRecurso(body.recurso);
      if (!Number.isSafeInteger(body.corte) || body.corte <= 0 || body.corte > corte) throw erro(400, 'Corte inválido.');
      await this.fonte(uid, r);
      await this.store.marcar(`professores/${uid}/enviosVistos/${chaveRecurso(r)}`, body.corte);
      return {
        ok: true
      };
    }
    if (!Array.isArray(body.recursos) || !body.recursos.length || body.recursos.length > 40) throw erro(400, 'Consulte de 1 a 40 recursos.');
    const recursos = body.recursos.map(validarRecurso);
    if (new Set(recursos.map(chaveRecurso)).size !== recursos.length) throw erro(400, 'Recursos repetidos.');
    const itens = [];
    for (let i = 0; i < recursos.length; i += 6) itens.push(...(await Promise.all(recursos.slice(i, i + 6).map(async recurso => {
      try {
        const fonte = await this.fonte(uid, recurso);
        const visto = await this.store.get(`professores/${uid}/enviosVistos/${chaveRecurso(recurso)}`);
        const desde = Number.isSafeInteger(visto?.corte) ? visto.corte : null;
        const total = await this.store.count(fonte, null, corte);
        const novos = desde == null ? total : await this.store.count(fonte, desde, corte);
        if (!Number.isSafeInteger(total) || !Number.isSafeInteger(novos) || total < 0 || novos < 0 || novos > total) throw erro(503, 'Contagem indisponível.');
        return {
          recurso,
          estado: 'ok',
          total,
          novos,
          corte,
          rotulo: fonte.rotulo
        };
      } catch {
        return {
          recurso,
          estado: 'indisponivel'
        };
      }
    }))));
    return {
      uid,
      itens
    };
  }
}
