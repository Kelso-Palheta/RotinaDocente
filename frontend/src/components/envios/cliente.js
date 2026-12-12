'use client';

const cache = new Map(),
  filas = new Map();
export const chaveEnvio = (conta, recurso) => `${conta}:${JSON.stringify(recurso)}`;
const storageKey = key => `envios-corte:${key}`;
export function corteObservado(conta, recurso) {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey(chaveEnvio(conta, recurso))) || 'null');
  } catch {
    return null;
  }
}
export function consultarEnvios(conta, recurso, headers, forcar = false) {
  const key = chaveEnvio(conta, recurso),
    old = cache.get(key);
  if (old?.promise) return old.promise;
  if (!forcar && old && Date.now() - old.em < 60000) return Promise.resolve(old.valor);
  let resolve;
  const promise = new Promise(r => {
    resolve = r;
  });
  cache.set(key, {
    promise
  });
  if (!filas.has(conta)) {
    filas.set(conta, []);
    queueMicrotask(() => enviar(conta));
  }
  filas.get(conta).push({
    key,
    recurso,
    headers,
    resolve
  });
  return promise;
}
async function enviar(conta) {
  const itens = filas.get(conta) || [];
  filas.delete(conta);
  for (let i = 0; i < itens.length; i += 40) {
    const lote = itens.slice(i, i + 40);
    let resposta;
    try {
      const headers = await lote[0].headers();
      const r = await fetch('/api/envios/resumo', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          acao: 'listar',
          recursos: lote.map(x => x.recurso)
        })
      });
      if (!r.ok) throw Error();
      resposta = await r.json();
      if (!Array.isArray(resposta.itens) || resposta.uid !== conta.slice(conta.indexOf(':') + 1)) throw Error();
    } catch {
      resposta = {
        itens: []
      };
    }
    for (const item of lote) {
      const valor = resposta.itens.find(x => JSON.stringify(x.recurso) === JSON.stringify(item.recurso)) || {
        estado: 'indisponivel'
      };
      cache.set(item.key, {
        em: Date.now(),
        valor
      });
      if (valor.estado === 'ok') {
        try {
          sessionStorage.setItem(storageKey(item.key), JSON.stringify({
            corte: valor.corte,
            em: Date.now()
          }));
        } catch {/* Sem corte salvo, preservar novidades. */}
      }
      item.resolve(valor);
    }
  }
}
export async function confirmarConsulta(conta, recurso, headers) {
  const corte = corteObservado(conta, recurso);
  if (!corte || Date.now() - corte.em > 300000) return;
  const r = await fetch('/api/envios/resumo', {
    method: 'POST',
    headers: {
      ...(await headers()),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      acao: 'visto',
      recurso,
      corte: corte.corte
    })
  });
  if (!r.ok) throw Error('Não foi possível registrar a consulta.');
  cache.delete(chaveEnvio(conta, recurso));
  window.dispatchEvent(new CustomEvent('envios-consultados', {
    detail: chaveEnvio(conta, recurso)
  }));
  try {
    sessionStorage.removeItem(storageKey(chaveEnvio(conta, recurso)));
  } catch {/* Cache indisponível. */}
}
