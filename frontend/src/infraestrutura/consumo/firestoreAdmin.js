import { moduloDoCaminho, moduloSeguro } from '@/dominio/consumo/metricas';
import { obterContextoConsumo } from './contextoServidor';
const nativos = new WeakMap();
const nativo = v => nativos.get(v) || v;
/** Proxy externo: métodos SDK recebem referências nativas, sem capturar conteúdo. */
export function instrumentarFirestoreAdmin(db, {
  registrar = () => {},
  modulo
} = {}) {
  const emitir = (ref, contagens, ctx = null) => {
    try {
      const identidade = ctx && ctx.atorUid && ctx.atorUid !== 'sistema_nao_atribuido'
        ? {
            atorUid: ctx.atorUid,
            tipoAtor: ctx.tipoAtor,
            ...(ctx.responsavelUid ? { responsavelUid: ctx.responsavelUid } : {}),
            origem: ctx.origem,
          }
        : {};
      registrar({
        modulo: modulo ? moduloSeguro(modulo) : moduloDoCaminho(ref?.path),
        ...identidade,
        ...contagens
      });
    } catch {}
  };
  const tamanho = snap => Array.isArray(snap) ? Math.max(1, snap.length) : Array.isArray(snap?.docs) ? Math.max(1, snap.docs.length) : 1;
  function envolver(alvo, pendentes = null) {
    if (!alvo || typeof alvo !== 'object') return alvo;
    const proxy = new Proxy(alvo, {
      get(obj, chave) {
        const valor = Reflect.get(obj, chave, obj);
        if (typeof valor !== 'function') return valor;
        if (chave === 'runTransaction') return async (fn, ...opts) => {
          let finais = [];
          const result = await valor.call(obj, async tx => {
            const escritas = [];
            finais = escritas;
            return fn(envolver(tx, escritas));
          }, ...opts);
          finais.forEach(([ref, op, ctx]) => emitir(ref, {
            [op]: 1
          }, ctx));
          return result;
        };
        if (chave === 'batch') return (...args) => envolver(valor.apply(obj, args), []);
        if (chave === 'commit' && pendentes) return async (...args) => {
          try {
            const result = await valor.apply(obj, args);
            pendentes.splice(0).forEach(([ref, op, ctx]) => emitir(ref, {
              [op]: 1
            }, ctx));
            return result;
          } catch (e) {
            emitir(null, {
              falhas: 1
            });
            throw e;
          }
        };
        if (['get', 'getAll', 'listDocuments', 'listCollections'].includes(chave)) return async (...args) => {
          try {
            const result = await valor.apply(obj, args.map(nativo));
            emitir(obj.path ? obj : args[0], {
              leituras: tamanho(result)
            });
            return result;
          } catch (e) {
            emitir(obj.path ? obj : args[0], {
              falhas: 1
            });
            throw e;
          }
        };
        if (['set', 'create', 'update', 'delete'].includes(chave)) return (...args) => {
          const op = chave === 'delete' ? 'exclusoes' : 'gravacoes';
          const ref = pendentes ? args[0] : obj;
          if (pendentes) {
            valor.apply(obj, args.map(nativo));
            pendentes.push([ref, op, obterContextoConsumo()]);
            return proxy;
          }
          try {
            return Promise.resolve(valor.apply(obj, args.map(nativo))).then(result => {
              emitir(ref, {
                [op]: 1
              });
              return result;
            }, e => {
              emitir(ref, {
                falhas: 1
              });
              throw e;
            });
          } catch (e) {
            emitir(ref, {
              falhas: 1
            });
            throw e;
          }
        };
        if (chave === 'onSnapshot') return (...args) => {
          let inicial = true;
          const medir = snap => {
            const count = Array.isArray(snap?.docs) ? inicial ? Math.max(1, snap.docs.length) : snap.docChanges().filter(c => c.type !== 'removed').length : 1;
            inicial = false;
            if (count) emitir(obj, {
              leituras: count
            });
          };
          const adaptados = args.map(a => typeof a === 'function' ? a : a);
          const i = adaptados.findIndex(a => typeof a === 'function' || a && typeof a.next === 'function');
          if (i >= 0) {
            const cb = adaptados[i];
            adaptados[i] = typeof cb === 'function' ? snap => {
              medir(snap);
              cb(snap);
            } : {
              ...cb,
              next: snap => {
                medir(snap);
                cb.next(snap);
              }
            };
          }
          return valor.apply(obj, adaptados);
        };
        return (...args) => {
          const result = valor.apply(obj, args.map(nativo));
          return result && typeof result === 'object' && (typeof result.get === 'function' || typeof result.doc === 'function') ? envolver(result, pendentes) : result;
        };
      }
    });
    nativos.set(proxy, nativo(alvo));
    return proxy;
  }
  return envolver(db);
}
