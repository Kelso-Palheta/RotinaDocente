import { it, expect } from 'vitest';
import { EnvioNotasDiarioService } from '@/aplicacao/formularios/EnvioNotasDiarioService';
import { criarModeloJogosEstudantes } from '@/dominio/formularios/modelosJogosEscolares';
import { configurarNota } from '@/dominio/formularios/nota';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
const ator = { tipo: 'professor', uid: 'p' },
  v = criarModeloJogosEstudantes();
function ambiente() {
  const d = destIdCanonico('p', 't', 'al'),
    docs = new Map([
      [
        'aplicacoesFormularios/ap',
        {
          id: 'ap',
          ownerUid: 'p',
          turmaId: 't',
          formId: 'f',
          versaoId: 'v',
          calculoNota: { ...configurarNota(v, 10), revisao: 1 },
        },
      ],
      ['formulariosPedagogicos/f/versoes/v', v],
      [
        'professores/p/turmas/data',
        {
          revision: 1,
          turmas: [
            {
              id: 't',
              nome: '103',
              anoLetivo: 2026,
              alunos: [{ id: 'al', nome: 'Aluno' }],
              bimestres: {
                1: {
                  config: {
                    simuladoMaxLanca: 10,
                    simuladoMaxFinal: 4,
                    atividadesMaxFinal: 6,
                  },
                  atividades: [{ id: 'a', nome: 'Atividade', max: 2 }],
                  notas: { al: { simulado: 0 } },
                },
              },
            },
          ],
        },
      ],
      [
        `aplicacoesFormularios/ap/destinatarios/${d}`,
        { destId: d, alunoId: 'al', enviadoEmMs: 1 },
      ],
      [
        `aplicacoesFormularios/ap/respostas/${d}`,
        {
          versaoId: 'v',
          respostas: {
            b_empenho: 5,
            b_combinados: 5,
            b_organizacao: 5,
            b_equipe: 5,
            b_respeito: 5,
            b_esportivo: 5,
            b_engajamento: 5,
          },
        },
      ],
    ]);
  let seq = 0,
    agora = 1000;
  const writes = [];
  const repo = {
    get: async (p) => structuredClone(docs.get(p) || null),
    list: async (p) =>
      [...docs]
        .filter(
          ([k]) =>
            k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/'),
        )
        .map(([k, x]) => ({ id: k.split('/').pop(), ...structuredClone(x) })),
    transaction: async (fn) => {
      const s = [];
      const result = await fn({ set: (p, x) => s.push([p, x]) });
      for (const [p, x] of s) {
        docs.set(p, structuredClone(x));
        writes.push(p);
      }
      return result;
    },
    set: async (p, x, tx) =>
      tx ? tx.set(p, x) : (docs.set(p, structuredClone(x)), writes.push(p)),
  };
  return {
    docs,
    writes,
    service: new EnvioNotasDiarioService({
      repository: repo,
      agora: () => agora,
      gerarId: () => `id${++seq}`,
    }),
    passarTempo: () => (agora += 1800001),
  };
}
const pedido = {
  anoLetivo: 2026,
  bimestre: '1',
  destino: { tipo: 'existente', atividadeId: 'a' },
  alunoIds: ['al'],
  substituirAlunoIds: [],
};
it('prévia não lança; confirmar grava célula escalada, preserva zero e replay não escreve', async () => {
  const { docs, writes, service } = ambiente();
  const antes = JSON.stringify(docs.get('professores/p/turmas/data'));
  const p = await service.previa(ator, 'ap', pedido);
  expect(JSON.stringify(docs.get('professores/p/turmas/data'))).toBe(antes);
  const x = await service.confirmar(ator, 'ap', {
    planoId: p.planoId,
    hash: p.hash,
    requestId: 'r1',
  });
  expect(x.recibo.alteracoes).toBe(1);
  expect(
    docs.get('professores/p/turmas/data').turmas[0].bimestres['1'].notas.al,
  ).toEqual({ simulado: 0, a: 2 });
  const n = writes.length;
  expect(
    (
      await service.confirmar(ator, 'ap', {
        planoId: p.planoId,
        hash: p.hash,
        requestId: 'r2',
      })
    ).replay,
  ).toBe(true);
  expect(writes).toHaveLength(n);
});
it('zero existente exige seleção específica e confirmação, no-op não regrava revisão', async () => {
  const { service, docs } = ambiente();
  const p = await service.previa(ator, 'ap', {
    ...pedido,
    destino: { tipo: 'simulado' },
  });
  expect(p.alteracoes).toBe(0);
  await service.confirmar(ator, 'ap', {
    planoId: p.planoId,
    hash: p.hash,
    requestId: 'r',
  });
  expect(docs.get('professores/p/turmas/data').revision).toBe(1);
  const q = await service.previa(ator, 'ap', {
    ...pedido,
    destino: { tipo: 'simulado' },
    substituirAlunoIds: ['al'],
  });
  await expect(
    service.confirmar(ator, 'ap', {
      planoId: q.planoId,
      hash: q.hash,
      requestId: 'r3',
    }),
  ).rejects.toMatchObject({ status: 422 });
  await service.confirmar(ator, 'ap', {
    planoId: q.planoId,
    hash: q.hash,
    requestId: 'r3',
    confirmarSubstituicoes: true,
  });
  expect(
    docs.get('professores/p/turmas/data').turmas[0].bimestres['1'].notas.al
      .simulado,
  ).toBe(10);
});
it('isolamento, revisão/hash e expiração impedem escritas indevidas', async () => {
  const { service, docs, passarTempo } = ambiente();
  await expect(
    service.previa({ tipo: 'professor', uid: 'outro' }, 'ap', pedido),
  ).rejects.toMatchObject({ status: 403 });
  const p = await service.previa(ator, 'ap', pedido);
  docs.get('professores/p/turmas/data').turmas[0].nome = 'Mudança sem revision';
  await expect(
    service.confirmar(ator, 'ap', {
      planoId: p.planoId,
      hash: p.hash,
      requestId: 'r',
    }),
  ).rejects.toMatchObject({ status: 409 });
  const q = await service.previa(ator, 'ap', pedido);
  passarTempo();
  await expect(
    service.confirmar(ator, 'ap', {
      planoId: q.planoId,
      hash: q.hash,
      requestId: 'r',
    }),
  ).rejects.toMatchObject({ status: 409 });
});
it('nova coluna é única, histórico e desfazer seguro não apagam edição posterior', async () => {
  const { service, docs } = ambiente();
  const p = await service.previa(ator, 'ap', {
    ...pedido,
    destino: { tipo: 'nova', nome: 'Autoavaliação', max: 2 },
  });
  const x = await service.confirmar(ator, 'ap', {
    planoId: p.planoId,
    hash: p.hash,
    requestId: 'r',
  });
  expect((await service.envios(ator, 'ap')).envios).toHaveLength(1);
  const q = await service.previaDesfazer(ator, 'ap', { envioId: x.recibo.id });
  await service.confirmar(ator, 'ap', {
    planoId: q.planoId,
    hash: q.hash,
    requestId: 'undo',
  });
  expect(
    docs.get('professores/p/turmas/data').turmas[0].bimestres['1'].atividades,
  ).toHaveLength(1);
});
it('desfazer coluna invalida vínculo e permite outro lote sem coluna órfã', async () => {
  const { service, docs } = ambiente();
  const entrada = {
    ...pedido,
    destino: { tipo: 'nova', nome: 'Auto', max: 2 },
  };
  const p = await service.previa(ator, 'ap', entrada),
    x = await service.confirmar(ator, 'ap', {
      planoId: p.planoId,
      hash: p.hash,
      requestId: 'r',
    }),
    q = await service.previaDesfazer(ator, 'ap', { envioId: x.recibo.id });
  await service.confirmar(ator, 'ap', {
    planoId: q.planoId,
    hash: q.hash,
    requestId: 'u',
  });
  const nova = await service.previa(ator, 'ap', entrada);
  expect(nova.destino.nova).toBe(true);
  expect(
    docs.get('professores/p/turmas/data').turmas[0].bimestres['1'].atividades,
  ).toHaveLength(1);
});
it('desfazer bloqueia ano e escala alterados antes da prévia; acknowledgments são booleanos', async () => {
  const { service, docs } = ambiente();
  const p = await service.previa(ator, 'ap', pedido);
  await expect(
    service.confirmar(ator, 'ap', {
      planoId: p.planoId,
      hash: p.hash,
      requestId: 'r',
      reconhecerTeto: 'sim',
    }),
  ).rejects.toMatchObject({ status: 422 });
  const x = await service.confirmar(ator, 'ap', {
    planoId: p.planoId,
    hash: p.hash,
    requestId: 'r',
  });
  docs.get('professores/p/turmas/data').turmas[0].bimestres[
    '1'
  ].atividades[0].max = 1;
  await expect(
    service.previaDesfazer(ator, 'ap', { envioId: x.recibo.id }),
  ).rejects.toMatchObject({ status: 409 });
});
it('mais de100 alunos é413 antes de ler fontes', async () => {
  const { service } = ambiente();
  await expect(
    service.previa(ator, 'ap', {
      ...pedido,
      alunoIds: Array.from({ length: 101 }, (_, i) => `a${i}`),
    }),
  ).rejects.toMatchObject({ status: 413 });
});
it('outros lotes reusam coluna nova pelo vínculo, sem duplicar', async () => {
  const { service, docs } = ambiente();
  const entrada = {
    ...pedido,
    destino: { tipo: 'nova', nome: 'Auto', max: 2 },
  };
  const p = await service.previa(ator, 'ap', entrada);
  await service.confirmar(ator, 'ap', {
    planoId: p.planoId,
    hash: p.hash,
    requestId: 'r',
  });
  const q = await service.previa(ator, 'ap', entrada);
  expect(q.destino.campo).toBe(p.destino.campo);
  expect(q.alteracoes).toBe(0);
  await service.confirmar(ator, 'ap', {
    planoId: q.planoId,
    hash: q.hash,
    requestId: 'r2',
  });
  expect(
    docs.get('professores/p/turmas/data').turmas[0].bimestres['1'].atividades,
  ).toHaveLength(2);
});
it('histórico acusa alteração da configuração sem ressincronizar', async () => {
  const { service, docs } = ambiente();
  const p = await service.previa(ator, 'ap', pedido);
  await service.confirmar(ator, 'ap', {
    planoId: p.planoId,
    hash: p.hash,
    requestId: 'r',
  });
  expect((await service.envios(ator, 'ap')).envios[0].origemAlterada).toBe(
    false,
  );
  docs.get('aplicacoesFormularios/ap').calculoNota.valorMaximo = 4;
  expect((await service.envios(ator, 'ap')).envios[0].origemAlterada).toBe(
    true,
  );
  expect(
    docs.get('professores/p/turmas/data').turmas[0].bimestres['1'].notas.al.a,
  ).toBe(2);
});
it('prévia não guarda clínica/textos e DTO de desfazer mostra sentido reverso', async () => {
  const { service, docs } = ambiente();
  docs.get('professores/p/turmas/data').turmas[0].alunos[0].laudo =
    'CLINICA_PRIVADA';
  docs.get('professores/p/turmas/data').turmas[0].alunos[0].nome =
    'NOME_PRIVADO_IDENTIFICAVEL';
  const p = await service.previa(ator, 'ap', pedido);
  const plano = docs.get(`professores/p/previasFormulariosDiario/${p.planoId}`);
  expect(JSON.stringify(plano)).not.toContain('CLINICA_PRIVADA');
  expect(JSON.stringify(plano)).not.toContain('NOME_PRIVADO_IDENTIFICAVEL');
  const r = await service.confirmar(ator, 'ap', {
    planoId: p.planoId,
    hash: p.hash,
    requestId: 'r',
  });
  const undo = await service.previaDesfazer(ator, 'ap', {
    envioId: r.recibo.id,
  });
  expect(undo.linhas[0]).toMatchObject({
    notaAtual: 2,
    notaNova: null,
    acao: 'remover',
  });
});
it('coluna regular vinculada por ID ou fallback título não compete com sincronizador', async () => {
  for (const atv of [
    { id: 'ext', atvIdNoMapa: 'a' },
    { id: 'ext', titulo: '  ATIVIDADE ' },
  ]) {
    const { service, docs } = ambiente();
    docs.set('atividades/ext', {
      ...atv,
      professorId: 'p',
      turmaIds: ['t'],
      bimestre: 1,
    });
    expect(
      (await service.destinos(ator, 'ap')).bimestres[0].atividades[0].bloqueada,
    ).toBe(true);
    await expect(service.previa(ator, 'ap', pedido)).rejects.toMatchObject({
      status: 422,
    });
  }
});
it('vínculo externo surgido após prévia bloqueia confirmação e preserva coluna ao desfazer', async () => {
  const { service, docs } = ambiente();
  const p = await service.previa(ator, 'ap', pedido);
  docs.set('atividades/ext', {
    id: 'ext',
    professorId: 'p',
    turmaIds: ['t'],
    bimestre: 1,
    titulo: 'Atividade',
  });
  await expect(
    service.confirmar(ator, 'ap', {
      planoId: p.planoId,
      hash: p.hash,
      requestId: 'r',
    }),
  ).rejects.toMatchObject({ status: 409 });
  docs.delete('atividades/ext');
  const q = await service.previa(ator, 'ap', {
    ...pedido,
    destino: { tipo: 'nova', nome: 'Auto', max: 2 },
  });
  const r = await service.confirmar(ator, 'ap', {
    planoId: q.planoId,
    hash: q.hash,
    requestId: 'r2',
  });
  docs.set('atividades/ext', {
    id: 'ext',
    professorId: 'p',
    turmaIds: ['t'],
    bimestre: 1,
    titulo: ' Auto ',
  });
  const u = await service.previaDesfazer(ator, 'ap', { envioId: r.recibo.id });
  expect(u.avisoColuna).toBeTruthy();
  await service.confirmar(ator, 'ap', {
    planoId: u.planoId,
    hash: u.hash,
    requestId: 'undo',
  });
  expect(
    docs
      .get('professores/p/turmas/data')
      .turmas[0].bimestres['1'].atividades.some(
        (a) => a.id === q.destino.campo,
      ),
  ).toBe(true);
});
it('desfazer recusa IDs de coluna duplicados mesmo com escala igual', async () => {
  const { service, docs } = ambiente();
  const p = await service.previa(ator, 'ap', pedido),
    r = await service.confirmar(ator, 'ap', {
      planoId: p.planoId,
      hash: p.hash,
      requestId: 'r',
    });
  docs
    .get('professores/p/turmas/data')
    .turmas[0].bimestres['1'].atividades.push({
      id: 'a',
      nome: 'Duplicada',
      max: 2,
    });
  await expect(
    service.previaDesfazer(ator, 'ap', { envioId: r.recibo.id }),
  ).rejects.toMatchObject({ status: 409 });
});
it('auditoria retém configuração e versão mínimas; histórico detecta resposta alterada sem lançar novamente', async () => {
  const { service, docs } = ambiente();
  const p = await service.previa(ator, 'ap', pedido),
    r = await service.confirmar(ator, 'ap', {
      planoId: p.planoId,
      hash: p.hash,
      requestId: 'r',
    });
  expect(r.recibo.origem).toMatchObject({
    formId: 'f',
    versaoId: 'v',
    configuracao: {
      formula: 'jogos_v1',
      modeloOrigem: 'jogos_estudantes_v1',
      valorMaximo: 10,
      revisao: 1,
    },
    submissoes: [
      { alunoId: 'al', destId: destIdCanonico('p', 't', 'al'), enviadoEmMs: 1 },
    ],
  });
  expect(r.recibo.origem.submissoes[0].hashResposta).toMatch(/^[a-f0-9]{64}$/);
  docs.get(
    `aplicacoesFormularios/ap/respostas/${destIdCanonico('p', 't', 'al')}`,
  ).respostas.b_engajamento = 1;
  expect((await service.envios(ator, 'ap')).envios[0].origemAlterada).toBe(
    true,
  );
  expect(
    docs.get('professores/p/turmas/data').turmas[0].bimestres['1'].notas.al.a,
  ).toBe(2);
});
it('máximo fora de faixa e texto são422, não erro inesperado', async () => {
  for (const max of [101, 'texto']) {
    const { service } = ambiente();
    await expect(
      service.previa(ator, 'ap', {
        ...pedido,
        destino: { tipo: 'nova', nome: 'Auto', max },
      }),
    ).rejects.toMatchObject({ status: 422 });
  }
});
it('desfazer recusa edição manual antes da prévia e entre prévia/confirmação', async () => {
  for (const aposPrevia of [false, true]) {
    const { service, docs } = ambiente();
    const p = await service.previa(ator, 'ap', pedido),
      r = await service.confirmar(ator, 'ap', {
        planoId: p.planoId,
        hash: p.hash,
        requestId: 'r',
      });
    const u = aposPrevia
      ? await service.previaDesfazer(ator, 'ap', { envioId: r.recibo.id })
      : null;
    const diario = docs.get('professores/p/turmas/data');
    diario.turmas[0].bimestres['1'].notas.al.a = 1.25;
    diario.revision += 1;
    if (aposPrevia)
      await expect(
        service.confirmar(ator, 'ap', {
          planoId: u.planoId,
          hash: u.hash,
          requestId: 'undo',
        }),
      ).rejects.toMatchObject({ status: 409 });
    else
      await expect(
        service.previaDesfazer(ator, 'ap', { envioId: r.recibo.id }),
      ).rejects.toMatchObject({ status: 409 });
    expect(diario.turmas[0].bimestres['1'].notas.al.a).toBe(1.25);
  }
});
it('pagina atividades além de400 sem bloquear outras turmas e encontra vínculo na segunda página', async () => {
  const { service } = ambiente();
  const atividades = Array.from({ length: 405 }, (_, i) => ({
    id: `externa-${String(i).padStart(4, '0')}`,
    professorId: 'p',
    turmaIds: ['outra'],
    bimestre: 1,
    titulo: 'Outro',
  }));
  const listar = service.repo.list;
  service.repo.list = async (path, opts = {}, tx) =>
    path === 'atividades'
      ? atividades
          .filter((a) => !opts.cursor || a.id > opts.cursor)
          .slice(0, opts.limite)
      : listar(path, opts, tx);
  expect(
    (await service.destinos(ator, 'ap')).bimestres[0].atividades[0].bloqueada,
  ).toBe(false);
  atividades[404].turmaIds = ['t'];
  atividades[404].atvIdNoMapa = 'a';
  expect(
    (await service.destinos(ator, 'ap')).bimestres[0].atividades[0].bloqueada,
  ).toBe(true);
  await expect(service.previa(ator, 'ap', pedido)).rejects.toMatchObject({
    status: 422,
  });
});
