// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { normalizarQuestao } from '@/dominio/aula-gamificada/questoes';
import { gerarVariantesDeterministicas } from '@/dominio/aula-gamificada/variantes';
import { criarHandlerAulaGamificada } from '@/infraestrutura/aula-gamificada/httpServidor';

function criarBancoCompartilhado(questaoInicial) {
  const path = `aulaGamificadaDocentes/prof-1/questoes/${questaoInicial.id}`;
  const docs = new Map([[path, structuredClone(questaoInicial)]]);
  const get = async (p) => (docs.has(p) ? structuredClone(docs.get(p)) : null);
  let fila = Promise.resolve();
  const novoStore = () => ({
    get,
    list: async (prefixo) =>
      [...docs.entries()]
        .filter(([k]) => k.startsWith(prefixo))
        .map(([, v]) => structuredClone(v)),
    transaction: (fn) => {
      const exec = fila.then(async () => {
        const staged = [];
        const res = await fn({
          get,
          set: (p, v) => staged.push([p, structuredClone(v)]),
        });
        for (const [p, v] of staged) docs.set(p, v);
        return res;
      });
      fila = exec.then(
        () => {},
        () => {}
      );
      return exec;
    },
  });
  const marcadores = () =>
    [...docs.entries()]
      .filter(([k]) => k.includes('/requisicoes/'))
      .map(([, v]) => v);
  return { path, docs, novoStore, marcadores };
}

function questaoBase(overrides = {}) {
  const q = normalizarQuestao(
    {
      id: 'q1',
      tipo: 'multipla_escolha',
      disciplina: 'Biologia',
      anoEscolar: '1º ano EM',
      conteudo: 'Ecologia',
      dificuldade: 'facil',
      enunciado: 'Quem produz matéria orgânica pela fotossíntese?',
      alternativas: [
        { id: 'A', texto: 'Produtores' },
        { id: 'B', texto: 'Consumidores' },
        { id: 'C', texto: 'Predadores' },
        { id: 'D', texto: 'Decompositores' },
      ],
      respostaCorreta: 'A',
      explicacao: 'Organismos fotossintetizantes são produtores primários.',
      ...overrides,
    },
    { professorId: 'prof-1', gerarId: () => 'q1' }
  );
  Object.assign(q, gerarVariantesDeterministicas(q));
  return q;
}

const ator = { tipo: 'professor', uid: 'prof-1' };
const payloadPares = (texto) => ({
  pares: {
    enunciado: texto,
    pares: [
      { esquerda: 'Planta', direita: 'Produtora' },
      { esquerda: 'Herbívoro', direita: 'Consumidor' },
    ],
  },
});

describe('Multijogo Lote B R3 — Fencing (M-R5) e Idempotência por fonte/revisão (M-R11)', () => {
  it('M-R5: após expiração (120s), se A termina antes ou falha enquanto B está em voo, marcador e conteúdo de B ficam íntegros', async () => {
    const banco = criarBancoCompartilhado(questaoBase());
    let clock = 5_000;
    const resolvers = [];
    const rejecters = [];

    const ia = {
      gerarVariantesAgrupadas: vi.fn(
        () =>
          new Promise((resolve, reject) => {
            resolvers.push(resolve);
            rejecters.push(reject);
          })
      ),
    };

    const pedido = {
      questaoId: 'q1',
      formatos: ['pares'],
      requestId: 'op-takeover-1',
      configIA: { apiKey: 'segredo-ia-nao-persistir' },
    };

    // Tentativa A em store 1 inicia reserva (fencingToken = 1)
    const svcA = new AdaptacaoVariantesService({ store: banco.novoStore(), ia, agora: () => clock });
    const promA = svcA.prepararVariantes(ator, pedido);
    await vi.waitFor(() => expect(resolvers).toHaveLength(1));
    expect(banco.marcadores()[0].fencingToken).toBe(1);

    // Avança >120s e tentativa B em store 2 retoma reserva (fencingToken = 2)
    clock += 120_001;
    const svcB = new AdaptacaoVariantesService({ store: banco.novoStore(), ia, agora: () => clock });
    const promB = svcB.prepararVariantes(ator, pedido);
    await vi.waitFor(() => expect(resolvers).toHaveLength(2));
    expect(banco.marcadores()[0].fencingToken).toBe(2);
    expect(banco.marcadores()[0].estado).toBe('em_andamento');

    // A falha na IA enquanto B ainda está em voo -> NÃO pode marcar reserva de B como 'falha'
    rejecters[0](new Error('Timeout tardio de A'));
    const resFalhaA = await promA;
    expect(resFalhaA.falhaIA).toContain('Timeout tardio de A');
    expect(resFalhaA.descartadaPorExpiracao).toBe(true);
    expect(banco.marcadores()[0].estado).toBe('em_andamento');
    expect(banco.marcadores()[0].fencingToken).toBe(2);

    // Tentativa A tardia com sucesso após outra retomada também não pode gravar
    resolvers[1](payloadPares('Conteúdo autorizado de B'));
    const resB = await promB;
    expect(resB.descartadaPorEdicao).toBe(false);
    expect(banco.docs.get(banco.path).variantes.pares.dados.enunciado).toBe('Conteúdo autorizado de B');
    expect(banco.marcadores()[0].estado).toBe('concluida');
    expect(banco.marcadores()[0].fencingToken).toBe(2);
    expect(JSON.stringify([...banco.docs.values()])).not.toContain('segredo-ia-nao-persistir');
  });

  it('M-R5: quando A expirada conclui ANTES de B em voo, A é descartada sem gravar e B conclui depois', async () => {
    const banco = criarBancoCompartilhado(questaoBase());
    let clock = 10_000;
    const resolvers = [];
    const ia = {
      gerarVariantesAgrupadas: vi.fn(
        () => new Promise((resolve) => resolvers.push(resolve))
      ),
    };
    const pedido = {
      questaoId: 'q1',
      formatos: ['pares'],
      requestId: 'op-ordem-inversa',
      configIA: { apiKey: 'sintetica' },
    };

    const storeComum = banco.novoStore();
    const svc1 = new AdaptacaoVariantesService({ store: storeComum, ia, agora: () => clock });
    const promA = svc1.prepararVariantes(ator, pedido);
    await vi.waitFor(() => expect(resolvers).toHaveLength(1));

    clock += 120_001;
    // Mesmo no mesmo store após TTL, não coalesce com tentativa expirada e assume posse
    const promB = svc1.prepararVariantes(ator, pedido);
    await vi.waitFor(() => expect(resolvers).toHaveLength(2));

    // A responde ANTES de B concluir
    resolvers[0](payloadPares('Conteúdo de A expirada antes de B'));
    const resA = await promA;
    expect(resA.descartadaPorExpiracao).toBe(true);
    expect(banco.docs.get(banco.path).variantes.pares.dados).toBeNull();
    expect(banco.marcadores()[0].estado).toBe('em_andamento');
    expect(banco.marcadores()[0].fencingToken).toBe(2);

    // B conclui em seguida normalmente
    resolvers[1](payloadPares('Conteúdo legítimo de B'));
    const resB = await promB;
    expect(resB.questao.variantes.pares.dados.enunciado).toBe('Conteúdo legítimo de B');
    expect(banco.marcadores()[0].estado).toBe('concluida');
  });

  it('M-R5: quando dona atual falha na IA, marcador vai para falha e nova chamada retoma imediatamente', async () => {
    const banco = criarBancoCompartilhado(questaoBase());
    let clock = 1_000;
    let chamada = 0;
    const ia = {
      gerarVariantesAgrupadas: vi.fn(async () => {
        chamada += 1;
        if (chamada === 1) throw new Error('Quota temporária');
        return payloadPares('Recuperada na segunda tentativa');
      }),
    };
    const pedido = {
      questaoId: 'q1',
      formatos: ['pares'],
      requestId: 'op-retomada-falha',
      configIA: { apiKey: 'sintetica' },
    };

    const svc = new AdaptacaoVariantesService({ store: banco.novoStore(), ia, agora: () => clock });
    const falhaRes = await svc.prepararVariantes(ator, pedido);
    expect(falhaRes.falhaIA).toBe('Quota temporária');
    expect(banco.marcadores()[0].estado).toBe('falha');

    clock += 500; // Apenas 500ms depois (sem esperar 120s)
    const okRes = await svc.prepararVariantes(ator, pedido);
    expect(okRes.questao.variantes.pares.dados.enunciado).toBe('Recuperada na segunda tentativa');
    expect(banco.marcadores()[0].estado).toBe('concluida');
    expect(banco.marcadores()[0].fencingToken).toBe(2);
  });

  it('M-R11: editar apenas gabarito (respostaCorreta) exige 409 ao reutilizar requestId concluído e preserva replay original válido', async () => {
    const banco = criarBancoCompartilhado(questaoBase());
    const ia = {
      gerarVariantesAgrupadas: vi.fn(async () => payloadPares('Associe corretamente')),
    };
    const svc = new AdaptacaoVariantesService({ store: banco.novoStore(), ia });
    const pedido = {
      questaoId: 'q1',
      formatos: ['pares'],
      requestId: 'req-m-r11-gab',
      configIA: { apiKey: 'sintetica' },
    };

    const res1 = await svc.prepararVariantes(ator, pedido);
    expect(res1.questao.variantes.pares.dados.enunciado).toBe('Associe corretamente');
    expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);

    // Replay exato sobre a mesma revisão/hash -> permitido sem rechamar IA
    const replay = await svc.prepararVariantes(ator, pedido);
    expect(replay.replay).toBe(true);
    expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);

    // Edita apenas o gabarito (mesma base de formatos, mesma revision ou incrementada)
    const editadaSemRev = questaoBase({ respostaCorreta: 'B' });
    banco.docs.set(banco.path, editadaSemRev);
    await expect(svc.prepararVariantes(ator, pedido)).rejects.toMatchObject({ status: 409 });

    // Divergência de formatos em andamento e concluída também retorna 409
    await expect(
      svc.prepararVariantes(ator, { ...pedido, formatos: ['ordenacao'] })
    ).rejects.toMatchObject({ status: 409 });
  });

  it('HTTP real /questoes/:id/adaptar: 1ª chamada grava, replay devolve replay:true e edição de gabarito/enunciado com mesmo requestId responde 409 sem vazar chave BYOK', async () => {
    const banco = criarBancoCompartilhado(questaoBase());
    const iaVariantes = {
      gerarVariantesAgrupadas: vi.fn(async () => payloadPares('Pares via HTTP real')),
    };
    let seq = 1;
    const service = new AulaGamificadaService({
      store: banco.novoStore(),
      iaVariantes,
      gerarId: () => `id_${seq++}`,
    });

    const handler = criarHandlerAulaGamificada({
      service,
      autenticar: async () => ator,
    });

    const chamarAdaptar = (body) =>
      handler(
        new Request('http://localhost/api/aula-gamificada/questoes/q1/adaptar', {
          method: 'POST',
          headers: {
            origin: 'http://localhost',
            'content-type': 'application/json',
            'x-user-ai-provider': 'gemini',
            'x-user-ai-key': 'chave-secreta-r3',
          },
          body: JSON.stringify(body),
        }),
        { params: Promise.resolve({ partes: ['questoes', 'q1', 'adaptar'] }) }
      );

    const r1 = await chamarAdaptar({ formatos: ['pares'], requestId: 'http-r3-1' });
    expect(r1.status).toBe(200);
    const txt1 = await r1.text();
    expect(txt1).not.toContain('chave-secreta-r3');
    expect(JSON.parse(txt1).questao.variantes.pares.dados.enunciado).toBe('Pares via HTTP real');

    const rReplay = await chamarAdaptar({ formatos: ['pares'], requestId: 'http-r3-1' });
    expect(rReplay.status).toBe(200);
    expect((await rReplay.json()).replay).toBe(true);

    // Edita questão via endpoint POST /questoes antes de tentar reusar requestId
    const editada = await handler(
      new Request('http://localhost/api/aula-gamificada/questoes', {
        method: 'POST',
        headers: {
          origin: 'http://localhost',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          requestId: 'http-save-edit',
          expectedRevision: 1,
          questao: {
            ...banco.docs.get(banco.path),
            enunciado: 'Qual grupo realiza a fotossíntese no ecossistema?',
            respostaCorreta: 'B',
          },
        }),
      }),
      { params: Promise.resolve({ partes: ['questoes'] }) }
    );
    expect(editada.status).toBe(200);

    const r409 = await chamarAdaptar({ formatos: ['pares'], requestId: 'http-r3-1' });
    expect(r409.status).toBe(409);
    expect(JSON.stringify([...banco.docs.values()])).not.toContain('chave-secreta-r3');
  });
});
