/** Referências nativas e estimativas locais. Falhas de medição nunca alteram operações. */
import * as sdk from 'firebase/firestore';
import { moduloDoCaminho } from '@/dominio/consumo/metricas';
import { registrarLocal } from './registroCliente';
export * from 'firebase/firestore';
const modulos = new WeakMap();
const objeto = v => v && typeof v === 'object';
const dono = () => {
  try {
    return globalThis[Symbol.for('rotinadocente.consumo.uid')]?.();
  } catch {
    return undefined;
  }
};
const modulo = ref => objeto(ref) ? modulos.get(ref) || moduloDoCaminho(ref.path) : 'sistema';
function emitir(ref, dados, uid) {
  try {
    if (uid && uid === dono()) registrarLocal(uid, {
      modulo: modulo(ref),
      ...dados
    });
  } catch {}
}
if (typeof window !== 'undefined') globalThis[Symbol.for('rotinadocente.consumo.cliente')] = evento => registrarLocal(dono(), evento);
function referencia(nome, args) {
  const r = sdk[nome](...args);
  if (objeto(r)) {
    const base = moduloDoCaminho(r.path || args.filter(a => typeof a === 'string').join('/'));
    modulos.set(r, base === 'sistema' && objeto(args[0]) ? modulo(args[0]) : base);
  }
  return r;
}
export const doc = (...a) => referencia('doc', a);
export const collection = (...a) => referencia('collection', a);
export const collectionGroup = (...a) => referencia('collectionGroup', a);
export const query = (...a) => {
  const r = sdk.query(...a);
  if (objeto(r)) modulos.set(r, modulo(a[0]));
  return r;
};
async function ler(nome, args) {
  const uid = dono();
  try {
    const r = await sdk[nome](...args);
    if (r?.metadata?.fromCache !== true) emitir(args[0], {
      leituras: Array.isArray(r?.docs) ? Math.max(1, r.docs.length) : 1
    }, uid);
    return r;
  } catch (e) {
    emitir(args[0], {
      falhas: 1
    }, uid);
    throw e;
  }
}
export const getDoc = (...a) => ler('getDoc', a);
export const getDocs = (...a) => ler('getDocs', a);
export const getDocFromServer = (...a) => ler('getDocFromServer', a);
export const getDocsFromServer = (...a) => ler('getDocsFromServer', a);
async function escrever(nome, args, campo) {
  const uid = dono();
  try {
    const r = await sdk[nome](...args);
    emitir(args[0], {
      [campo]: 1
    }, uid);
    return r;
  } catch (e) {
    emitir(args[0], {
      falhas: 1
    }, uid);
    throw e;
  }
}
export const setDoc = (...a) => escrever('setDoc', a, 'gravacoes');
export const updateDoc = (...a) => escrever('updateDoc', a, 'gravacoes');
export const addDoc = (...a) => escrever('addDoc', a, 'gravacoes');
export const deleteDoc = (...a) => escrever('deleteDoc', a, 'exclusoes');
export function onSnapshot(ref, ...args) {
  const uid = dono();
  let inicial = true;
  const i = args.findIndex(a => typeof a === 'function' || a && typeof a.next === 'function');
  const medir = r => {
    try {
      if (r?.metadata?.fromCache !== true) {
        const n = Array.isArray(r?.docs) ? inicial ? Math.max(1, r.docs.length) : r.docChanges().filter(d => d.type !== 'removed').length : 1;
        if (n) emitir(ref, {
          leituras: n
        }, uid);
        inicial = false;
      }
    } catch {}
  };
  if (i >= 0) {
    const cb = args[i];
    args[i] = typeof cb === 'function' ? r => {
      medir(r);
      cb(r);
    } : {
      next: r => {
        medir(r);
        cb.next(r);
      },
      error: e => cb.error?.(e),
      complete: () => cb.complete?.()
    };
  }
  return sdk.onSnapshot(ref, ...args);
}
export function writeBatch(...args) {
  const batch = sdk.writeBatch(...args),
    uid = dono(),
    fila = [];
  const proxy = new Proxy(batch, {
    get(t, k) {
      if (['set', 'update', 'delete'].includes(k)) return (ref, ...rest) => {
        t[k](ref, ...rest);
        fila.push([ref, k === 'delete' ? 'exclusoes' : 'gravacoes']);
        return proxy;
      };
      if (k === 'commit') return async () => {
        const r = await t.commit();
        fila.splice(0).forEach(([ref, c]) => emitir(ref, {
          [c]: 1
        }, uid));
        return r;
      };
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    }
  });
  return proxy;
}
export function runTransaction(db, fn, ...opts) {
  const uid = dono();
  let fila = [];
  return sdk.runTransaction(db, async tx => {
    fila = [];
    const proxy = new Proxy(tx, {
      get(t, k) {
        if (k === 'get') return async ref => {
          const r = await t.get(ref);
          emitir(ref, {
            leituras: 1
          }, uid);
          return r;
        };
        if (['set', 'update', 'delete'].includes(k)) return (ref, ...rest) => {
          t[k](ref, ...rest);
          fila.push([ref, k === 'delete' ? 'exclusoes' : 'gravacoes']);
          return proxy;
        };
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      }
    });
    return fn(proxy);
  }, ...opts).then(r => {
    fila.forEach(([ref, c]) => emitir(ref, {
      [c]: 1
    }, uid));
    return r;
  });
}
