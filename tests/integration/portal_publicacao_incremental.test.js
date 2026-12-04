import { expect, it } from 'vitest';
import { PublicacaoNotasService } from '@/aplicacao/diario/PublicacaoNotasService';
import { caminhoNotasPrivadas } from '@/dominio/diario/notasPublicadas';
function ambiente() {
  const turma = {
    id: 't',
    nome: '103',
    anoLetivo: 2026,
    alunos: [
      { id: 'a', nome: 'Ana Teste', dataNascimento: '1503' },
      { id: 'b', nome: 'Bia Teste', dataNascimento: '1603' },
    ],
    bimestres: {
      1: { atividades: [], notas: { a: { simulado: 0 }, b: { simulado: 4 } } },
    },
  };
  const docs = new Map([
    ['professores/p/turmas/data', { revision: 1, turmas: [turma] }],
  ]);
  let writes = [];
  const store = {
    transaction: async (fn) => {
      const fila = [];
      const r = await fn({
        get: async (path) => structuredClone(docs.get(path) || null),
        set: (path, value) => fila.push([path, value]),
      });
      for (const [path, value] of fila) {
        docs.set(path, structuredClone(value));
        writes.push(path);
      }
      return r;
    },
  };
  return {
    turma,
    docs,
    store,
    service: new PublicacaoNotasService({
      store,
      agora: () => '2026-12-04T12:00:00.000Z',
    }),
    get writes() {
      return writes;
    },
    zerar: () => {
      writes = [];
    },
  };
}
const entrada = (t) => ({
  turmas: [structuredClone(t)],
  periodo: '1',
  turmaId: 't',
  todasTurmas: false,
});
it('primeiro envio grava acesso e boletim; retry idêntico tem zero escritas, incluindo acesso', async () => {
  const a = ambiente();
  expect((await a.service.publicar('p', entrada(a.turma))).total).toBe(2);
  a.zerar();
  const r = await a.service.publicar('p', entrada(a.turma));
  expect(r.total).toBe(0);
  expect(r.semAlteracao).toBe(2);
  expect(r.resultados.every((x) => x.status === 'sem_alteracao')).toBe(true);
  expect(a.writes).toEqual([]);
});
it('aluno alterado é o único boletim regravado; outras turmas/períodos não são atingidos', async () => {
  const a = ambiente();
  await a.service.publicar('p', entrada(a.turma));
  a.zerar();
  a.turma.bimestres[1].notas.a.simulado = 3;
  const r = await a.service.publicar('p', entrada(a.turma));
  expect(r.total).toBe(1);
  expect(r.semAlteracao).toBe(1);
  expect(a.writes.filter((p) => p.includes('/notasAluno/'))).toEqual([
    caminhoNotasPrivadas('p', 't', 'a'),
  ]);
});
it('origem stale, turma arquivada, matrícula removida e UID diferente não publicam', async () => {
  for (const caso of ['stale', 'arquivada', 'removida', 'outraConta']) {
    const a = ambiente(),
      body = entrada(a.turma);
    if (caso === 'stale') a.turma.bimestres[1].notas.a.simulado = 2;
    if (caso === 'arquivada') a.turma.arquivada = true;
    if (caso === 'removida') a.turma.alunos = [];
    const r = await a.service.publicar(
      caso === 'outraConta' ? 'outro' : 'p',
      body,
    );
    expect(r.total).toBe(0);
    expect(r.erros).toBeGreaterThan(0);
    expect(a.writes).toEqual([]);
  }
});
it('turmaId explícito não permite payload com outra turma e valida duplicatas antes de I/O', async () => {
  const a = ambiente();
  await expect(
    a.service.publicar('p', { ...entrada(a.turma), turmaId: 'outra' }),
  ).rejects.toMatchObject({ status: 400 });
  const t = structuredClone(a.turma);
  t.alunos.push(t.alunos[0]);
  await expect(a.service.publicar('p', entrada(t))).rejects.toMatchObject({
    status: 400,
  });
  expect(a.writes).toEqual([]);
});
it('falha de commit não deixa boletim ou acesso parcial', async () => {
  const a = ambiente();
  a.store.transaction = async (fn) => {
    await fn({
      get: async (path) => structuredClone(a.docs.get(path) || null),
      set: () => {},
    });
    throw Error('commit indisponível');
  };
  const r = await a.service.publicar('p', entrada(a.turma));
  expect(r.total).toBe(0);
  expect(r.erros).toBe(2);
  expect(a.docs.size).toBe(1);
});
it('Todas exige turmaId nulo explícito; combinar turma selecionada com Todas não amplia escopo', async () => {
  const a = ambiente(),
    outra = { ...a.turma, id: 'outra' };
  await expect(
    a.service.publicar('p', {
      ...entrada(a.turma),
      todasTurmas: true,
      turmas: [a.turma, outra],
    }),
  ).rejects.toMatchObject({ status: 400 });
  expect(a.writes).toEqual([]);
});
