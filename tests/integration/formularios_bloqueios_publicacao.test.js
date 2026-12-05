import { it, expect } from 'vitest';
import { FirestoreFormulariosStore } from '@/infraestrutura/formularios/FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
function ambiente() {
  const docs = new Map([
    [
      'professores/p/turmas/data',
      {
        turmas: [{ id: 't', nome: '103', alunos: [{ id: 'a', nome: 'Ana' }] }],
      },
    ],
  ]);
  const snap = (p) => ({
    exists: docs.has(p),
    id: p.split('/').at(-1),
    data: () => structuredClone(docs.get(p)),
  });
  const query = (path, filters = [], n = Infinity) => ({
    where: (k, _op, v) => query(path, [...filters, [k, v]], n),
    limit: (m) => query(path, filters, m),
    orderBy: () => query(path, filters, n),
    get: async () => ({
      docs: [...docs]
        .filter(
          ([p, v]) =>
            p.startsWith(path + '/') &&
            !p.slice(path.length + 1).includes('/') &&
            filters.every(([k, x]) => v[k] === x),
        )
        .slice(0, n)
        .map(([p]) => snap(p)),
    }),
  });
  const db = {
    doc: (p) => ({
      path: p,
      get: async () => snap(p),
      set: async (v) => docs.set(p, structuredClone(v)),
    }),
    collection: (p) => query(p),
    runTransaction: async (fn) => {
      let writes = [];
      const r = await fn({
        get: (r) => (r.path ? Promise.resolve(snap(r.path)) : r.get()),
        set: (r, v) => writes.push(() => docs.set(r.path, structuredClone(v))),
        delete: (r) => writes.push(() => docs.delete(r.path)),
      });
      writes.forEach((f) => f());
      return r;
    },
  };
  const store = new FirestoreFormulariosStore({ db });
  return {
    docs,
    store,
    forms: new FormulariosService({ store, agora: () => 1000 }),
    aps: new AplicacoesService({ store, agora: () => 1000 }),
  };
}
const ator = { tipo: 'professor', uid: 'p' };
const body = (id) => ({
  expectedRevision: 1,
  turmaId: 't',
  destinatarioIds: ['a'],
  prazoEmMs: 100000,
  requestId: id,
  bloquearDuplicataAberta: true,
});
it('Aaberta permanece bloqueando após overrideB e encerramento deB; legado semlock também bloqueia', async () => {
  const e = ambiente(),
    form = await e.forms.criar(ator, { modeloId: 'jogos_estudantes_v1' });
  const a = await e.forms.publicar(ator, form.id, body('a'));
  const b = await e.forms.publicar(ator, form.id, {
    ...body('b'),
    bloquearDuplicataAberta: false,
  });
  const p = `aplicacoesFormularios/${b.aplicacao.id}`;
  e.docs.set(p, { ...e.docs.get(p), estado: 'encerrada' });
  await expect(
    e.forms.publicar(ator, form.id, body('c')),
  ).rejects.toMatchObject({ status: 409 });
  e.docs.delete(`formulariosPedagogicos/${form.id}/turmasPublicadas/t`);
  await expect(
    e.forms.publicar(ator, form.id, body('d')),
  ).rejects.toMatchObject({ status: 409 });
  expect(e.docs.has(`aplicacoesFormularios/${a.aplicacao.id}`)).toBe(true);
});
it('rascunho impede exclusão e permanece intacto; aplicação sem conteúdo pode ser excluída e replay retorna409', async () => {
  const e = ambiente(),
    form = await e.forms.criar(ator, { modeloId: 'jogos_estudantes_v1' }),
    a = await e.forms.publicar(ator, form.id, body('a'));
  const p = `aplicacoesFormularios/${a.aplicacao.id}`,
    draft = { respostas: { texto: 'RASCUNHO_PRIVADO' } };
  e.docs.set(p + '/rascunhos/legado', draft);
  await expect(
    e.aps.excluir(ator, a.aplicacao.id, { expectedRevision: 1 }),
  ).rejects.toMatchObject({ status: 409 });
  expect(e.docs.get(p + '/rascunhos/legado')).toEqual(draft);
  expect(e.docs.has(p)).toBe(true);
  const outro = await e.forms.publicar(ator, form.id, {
    ...body('b'),
    bloquearDuplicataAberta: false,
  });
  await e.aps.excluir(ator, outro.aplicacao.id, { expectedRevision: 1 });
  await expect(
    e.forms.publicar(ator, form.id, {
      ...body('b'),
      bloquearDuplicataAberta: false,
    }),
  ).rejects.toMatchObject({ status: 409 });
});
