// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
import { normalizarQuestao } from '@/dominio/aula-gamificada/questoes';
import { gerarVariantesDeterministicas } from '@/dominio/aula-gamificada/variantes';

function ambiente() {
  const origem = normalizarQuestao({
    id: 'q1', tipo: 'multipla_escolha', disciplina: 'Biologia',
    anoEscolar: '1º ano EM', conteudo: 'Ecologia', dificuldade: 'facil',
    enunciado: 'Quem realiza fotossíntese?',
    alternativas: [
      { id: 'A', texto: 'Produtores' }, { id: 'B', texto: 'Consumidores' },
      { id: 'C', texto: 'Predadores' }, { id: 'D', texto: 'Decompositores' },
    ], respostaCorreta: 'A',
  }, { professorId: 'prof-1', gerarId: () => 'q1' });
  Object.assign(origem, gerarVariantesDeterministicas(origem));
  const path = 'aulaGamificadaDocentes/prof-1/questoes/q1';
  const docs = new Map([[path, origem]]);
  const get = async p => docs.has(p) ? structuredClone(docs.get(p)) : null;
  let fila = Promise.resolve();
  const novoStore = () => ({ get, transaction: fn => {
    const exec = fila.then(async () => {
      const staged = [];
      const resultado = await fn({ get, set: (p, v) => staged.push([p, structuredClone(v)]) });
      for (const [p, v] of staged) docs.set(p, v);
      return resultado;
    });
    fila = exec.then(() => {}, () => {});
    return exec;
  } });
  return { docs, path, novoStore };
}

describe('R3 — divergências durante geração efetivamente em voo', () => {
  it.each([false, true])('rejeita formato e fonte divergentes com outro store=%s', async outroStore => {
    const a = ambiente();
    let resolver;
    const ia = { gerarVariantesAgrupadas: vi.fn(() => new Promise(r => { resolver = r; })) };
    const store = a.novoStore();
    const svcA = new AdaptacaoVariantesService({ store, ia });
    const svcB = new AdaptacaoVariantesService({ store: outroStore ? a.novoStore() : store, ia });
    const ator = { tipo: 'professor', uid: 'prof-1' };
    const pedido = { questaoId: 'q1', formatos: ['pares'], requestId: 'revisao-em-voo', configIA: { apiKey: 'sintetica' } };
    const pendente = svcA.prepararVariantes(ator, pedido);
    await vi.waitFor(() => expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1));
    const marcador = [...a.docs.entries()].find(([p]) => p.includes('/requisicoes/'));
    expect(marcador[1].estado).toBe('em_andamento');
    await expect(svcB.prepararVariantes(ator, { ...pedido, formatos: ['ordenacao'] })).rejects.toMatchObject({ status: 409 });
    // Alteração só de gabarito, mantendo revision, deve invalidar também a assinatura em voo.
    a.docs.set(a.path, { ...a.docs.get(a.path), respostaCorreta: 'B' });
    await expect(svcB.prepararVariantes(ator, pedido)).rejects.toMatchObject({ status: 409 });
    expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);
    expect(a.docs.get(marcador[0])).toEqual(marcador[1]);
    resolver({ pares: { enunciado: 'Associe organismos', pares: [
      { esquerda: 'Planta', direita: 'Produtora' }, { esquerda: 'Animal', direita: 'Consumidor' },
    ] } });
    expect((await pendente).descartadaPorEdicao).toBe(true);
    expect(a.docs.get(a.path).respostaCorreta).toBe('B');
    expect(a.docs.get(a.path).variantes.pares.dados).toBeNull();
  });
});
