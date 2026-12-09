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
it('prévia e confirmação sem alteração não gravam plano, recibo, vínculo ou Diário', async () => {
  const { service, docs, writes } = ambiente();
  const p = await service.previa(ator, 'ap', pedido);
  await service.confirmar(ator, 'ap', { planoId: p.planoId, hash: p.hash, requestId: 'primeiro' });
  const antes = structuredClone([...docs]); const n = writes.length;
  const repetida = await service.previa(ator, 'ap', pedido);
  expect(repetida.alteracoes).toBe(0); expect(repetida.semAlteracoes).toBe(true);
  expect(writes.length).toBe(n);
  const res = await service.confirmar(ator, 'ap', { planoId: repetida.planoId, hash: repetida.hash, requestId: 'repetido' });
  expect(res.semAlteracoes).toBe(true); expect(res.recibo.alteracoes).toBe(0);
  expect(writes.length).toBe(n); expect([...docs]).toEqual(antes);
});

it('destinos exige resposta canônica calculável em aplicação aberta, preserva pendentes e chegada tardia', async () => {
  const { service, docs, writes } = ambiente();
  docs.get('aplicacoesFormularios/ap').estado = 'aberta';
  const turma = docs.get('professores/p/turmas/data').turmas[0];
  const original = destIdCanonico('p', 't', 'al');
  for (const alunoId of ['rascunho', 'ausente', 'na', 'revogado', 'versao']) {
    turma.alunos.push({ id: alunoId, nome: alunoId });
    const d = destIdCanonico('p', 't', alunoId);
    docs.set(`aplicacoesFormularios/ap/destinatarios/${d}`, { alunoId, enviadoEmMs: alunoId === 'ausente' || alunoId === 'rascunho' ? null : 1, revogado: alunoId === 'revogado' });
    if (['na', 'revogado', 'versao'].includes(alunoId)) docs.set(`aplicacoesFormularios/ap/respostas/${d}`, { ...structuredClone(docs.get(`aplicacoesFormularios/ap/respostas/${original}`)), ...(alunoId === 'versao' ? { versaoId: 'outra' } : {}), ...(alunoId === 'na' ? { respostas: {} } : {}) });
    if (alunoId === 'rascunho') docs.set(`aplicacoesFormularios/ap/rascunhos/${d}`, { respostas: { b_empenho: 5 } });
  }
  const n = writes.length;
  const destinos = await service.destinos(ator, 'ap');
  expect(destinos.alunos.find(a => a.alunoId === 'al').situacao).toBe('disponivel');
  expect(destinos.alunos.filter(a => a.situacao === 'disponivel')).toHaveLength(1);
  expect(writes.length).toBe(n);
  const p = await service.previa(ator, 'ap', { ...pedido, alunoIds: turma.alunos.map(a => a.id) });
  expect(p.patches.map(p => p.alunoId)).toEqual(['al']);
  const d = destIdCanonico('p', 't', 'ausente');
  docs.set(`aplicacoesFormularios/ap/respostas/${d}`, structuredClone(docs.get(`aplicacoesFormularios/ap/respostas/${original}`)));
  docs.get(`aplicacoesFormularios/ap/destinatarios/${d}`).enviadoEmMs = 2;
  const q = await service.previa(ator, 'ap', { ...pedido, alunoIds: ['ausente'] });
  expect(q.patches.map(p => p.alunoId)).toEqual(['ausente']);
  expect(docs.get('aplicacoesFormularios/ap').estado).toBe('aberta');
});

it('prévia virtual revalida snapshot atual e rejeita adulteração estrutural sem escrita', async () => {
  const { service, docs, writes } = ambiente();
  const p = await service.previa(ator, 'ap', pedido);
  await service.confirmar(ator, 'ap', { planoId: p.planoId, hash: p.hash, requestId: 'r' });
  const q = await service.previa(ator, 'ap', pedido);
  expect(q.semAlteracoes).toBe(true);
  const prefixo = 'sem_alteracoes_';
  const token = JSON.parse(Buffer.from(q.planoId.slice(prefixo.length), 'base64url').toString());
  for (const extra of [{ tipo: 'desfazer' }, { patches: [{ alunoId: 'al', campo: 'a', novo: 0 }] }, { ownerUid: 'outro' }]) {
    const n = writes.length;
    await expect(service.confirmar(ator, 'ap', { planoId: prefixo + Buffer.from(JSON.stringify({ ...token, ...extra })).toString('base64url'), hash: q.hash, requestId: 'virtual' })).rejects.toMatchObject({ status: 422 });
    expect(writes.length).toBe(n);
  }
  docs.get('professores/p/turmas/data').turmas[0].bimestres[1].notas.al.a = 1;
  const n = writes.length;
  await expect(service.confirmar(ator, 'ap', { planoId: q.planoId, hash: q.hash, requestId: 'manual' })).rejects.toMatchObject({ status: 409 });
  expect(writes.length).toBe(n);
});

it('novo lote misto reaproveita coluna da aplicação e registra somente patches novos; mesma nota não altera histórico', async () => {
  const { service, docs, writes } = ambiente();
  const entrada = { ...pedido, destino: { tipo: 'nova', nome: 'Incremental', max: 2 } };
  const p = await service.previa(ator, 'ap', entrada);
  await service.confirmar(ator, 'ap', { planoId: p.planoId, hash: p.hash, requestId: 'primeiro' });
  const turma = docs.get('professores/p/turmas/data').turmas[0];
  turma.alunos.push({ id: 'novo', nome: 'Nova resposta' });
  const d = destIdCanonico('p', 't', 'novo');
  docs.set(`aplicacoesFormularios/ap/destinatarios/${d}`, { alunoId: 'novo', enviadoEmMs: 2 });
  docs.set(`aplicacoesFormularios/ap/respostas/${d}`, structuredClone(docs.get(`aplicacoesFormularios/ap/respostas/${destIdCanonico('p', 't', 'al')}`)));
  const q = await service.previa(ator, 'ap', { ...entrada, alunoIds: ['al', 'novo'] });
  expect(q.destino.campo).toBe(p.destino.campo);
  expect(q.patches.map(p => p.alunoId)).toEqual(['novo']);
  const n = writes.length;
  const r = await service.confirmar(ator, 'ap', { planoId: q.planoId, hash: q.hash, requestId: 'segundo' });
  expect(r.recibo.patches.map(p => p.alunoId)).toEqual(['novo']);
  expect(writes.length - n).toBe(3); // Diário, recibo e consumo do plano existente.
  expect(docs.get('professores/p/turmas/data').turmas[0].bimestres[1].atividades).toHaveLength(2);
  const final = writes.length;
  await service.previa(ator, 'ap', { ...entrada, alunoIds: ['al', 'novo'] });
  expect(writes.length).toBe(final);
  expect((await service.envios(ator, 'ap')).envios).toHaveLength(2);
});

it('token virtual fabricado com hash canônico de lote mutável é rejeitado sem gravação', async () => {
  const { service, writes } = ambiente();
  const p = await service.previa(ator, 'ap', pedido); // lote real tem uma alteração.
  const token = { id: p.planoId, entrada: pedido, criadoEmMs: 1000 };
  const virtualId = 'sem_alteracoes_' + Buffer.from(JSON.stringify(token)).toString('base64url');
  const n = writes.length;
  await expect(service.confirmar(ator, 'ap', { planoId: virtualId, hash: p.hash, requestId: 'forjado' })).rejects.toMatchObject({ status: 409 });
  expect(writes.length).toBe(n);
});

it('metadados canônicos divergentes, recibo incompleto e revisão pendente nunca produzem lançamento', async () => {
  for (const mutar of [
    ({ dest }) => { dest.ownerUid = 'outra_conta'; },
    ({ resposta }) => { resposta.alunoId = 'outro'; },
    ({ dest }) => { dest.reciboId = 'recibo_sem_resposta'; },
    ({ resposta }) => { resposta.enviadoEmMs = 999; },
    ({ resposta }) => { resposta.respostas = { b_empenho: { naoSeAplica: true } }; },
  ]) {
    const { service, docs, writes } = ambiente();
    const d = destIdCanonico('p', 't', 'al');
    mutar({ dest: docs.get(`aplicacoesFormularios/ap/destinatarios/${d}`), resposta: docs.get(`aplicacoesFormularios/ap/respostas/${d}`) });
    const n = writes.length;
    expect((await service.destinos(ator, 'ap')).alunos[0].situacao).not.toBe('disponivel');
    const p = await service.previa(ator, 'ap', pedido);
    expect(p.alteracoes).toBe(0);
    expect(writes.length).toBe(n);
  }
});

it('prévia virtual não aceita requestId já consumido por um envio real', async () => {
  const { service, writes } = ambiente();
  const p = await service.previa(ator, 'ap', pedido);
  await service.confirmar(ator, 'ap', { planoId: p.planoId, hash: p.hash, requestId: 'original' });
  const q = await service.previa(ator, 'ap', pedido);
  const n = writes.length;
  await expect(service.confirmar(ator, 'ap', { planoId: q.planoId, hash: q.hash, requestId: 'original' })).rejects.toMatchObject({ status: 409 });
  expect(writes.length).toBe(n);
});
