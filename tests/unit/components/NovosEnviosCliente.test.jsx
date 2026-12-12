import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { consultarEnvios, confirmarConsulta, corteObservado } from '@/components/envios/cliente';
beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());
const recurso = {
  tipo: 'atividade',
  id: 'teste-cache'
};
const headers = async () => ({
  Authorization: 'Bearer token'
});
function resposta(uid, recursos, corte = 1000) {
  return {
    ok: true,
    json: async () => ({
      uid,
      itens: recursos.map(recurso => ({
        recurso,
        estado: 'ok',
        total: 2,
        novos: 1,
        corte
      }))
    })
  };
}
it('cache evita nova leitura, refresh força e visto usa corte observado', async () => {
  const fetcher = vi.fn(async (_url, op) => {
    const body = JSON.parse(op.body);
    return body.acao === 'listar' ? resposta('cache', body.recursos) : {
      ok: true
    };
  });
  vi.stubGlobal('fetch', fetcher);
  await consultarEnvios('firebase:cache', recurso, headers);
  await consultarEnvios('firebase:cache', recurso, headers);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await confirmarConsulta('firebase:cache', recurso, headers);
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({
    acao: 'visto',
    recurso,
    corte: 1000
  });
  expect(corteObservado('firebase:cache', recurso)).toBeNull();
  await consultarEnvios('firebase:cache', recurso, headers, true);
  expect(fetcher).toHaveBeenCalledTimes(3);
});
it('resposta de outra conta não deixa corte nem contagem', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url, op) => resposta('outro', JSON.parse(op.body).recursos)));
  expect(await consultarEnvios('firebase:isolado', recurso, headers)).toEqual({
    estado: 'indisponivel'
  });
  expect(corteObservado('firebase:isolado', recurso)).toBeNull();
});
it('falha de ACK conserva corte para nova tentativa', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url, op) => JSON.parse(op.body).acao === 'listar' ? resposta('falha', [recurso]) : {
    ok: false
  }));
  await consultarEnvios('firebase:falha', recurso, headers);
  await expect(confirmarConsulta('firebase:falha', recurso, headers)).rejects.toThrow();
  expect(corteObservado('firebase:falha', recurso).corte).toBe(1000);
});
it('JSON inválido termina como indisponível sem travar cards', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ({
      uid: 'invalido',
      itens: null
    })
  })));
  expect(await consultarEnvios('firebase:invalido', recurso, headers)).toEqual({
    estado: 'indisponivel'
  });
});
