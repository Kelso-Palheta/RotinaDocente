import { beforeEach, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ docs: new Map(), reads: [], writes: [] }));
vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('../../frontend/node_modules/firebase/firestore/dist/index.mjs', () => ({
  doc: (_db, ...p) => ({ path: p.join('/') }),
  runTransaction: async (_db, fn) => {
    const writes = [];
    const result = await fn({
      get: async r => {
        m.reads.push(r.path);
        if (r.path.startsWith('entregas/') && !m.docs.has(r.path)) throw Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
        return { exists: () => m.docs.has(r.path), data: () => m.docs.get(r.path) };
      },
      set: (r, data) => writes.push([r.path, data]),
    });
    writes.forEach(([p, d]) => m.docs.set(p, d)); m.writes.push(...writes); return result;
  },
}));
import { prepararLancamentoRecuperacao } from '@/aplicacao/diario/lancarRecuperacao';
import { RecuperacaoRepository } from '@/infraestrutura/diario/RecuperacaoRepository';
import { chaveVinculoAtividade } from '@/utils/diario/tokenUtils';
const diario = 'professores/p/turmas/data';
function cenario(legado = false) {
  const turmas = [{ id: 't', anoLetivo: 2026, alunos: ['a','b','c'].map(id => ({id,nome:id})), bimestres: {1:{notas:{a:{simulado:4}}}}, recuperacao: {b:{rec2:7}} }];
  const conjunto = { id:'c', professorId:'p', turmaId:'t', anoLetivo:'2026', semestre:'1', destinatariosIds:['a','b','c'], atividadeIds:['r1','r2'], versao:1, estado:'pronto' };
  const atividades = ['r1','r2'].map(id=>({id,professorId:'p',turmaIds:['t'],finalidade:'recuperacao_semestral',conjuntoRecuperacaoId:'c',semestre:'1',notaMaxima:5,status:'ativa'}));
  const entregas = atividades.map(a=>({id:legado?`${a.id}_a`:`${a.id}__${chaveVinculoAtividade('t','a')}`,activityId:a.id,alunoId:'a',turmaId:'t',status:'corrigido',notaFinal:5}));
  entregas.push({id:`r1__${chaveVinculoAtividade('t','b')}`,activityId:'r1',alunoId:'b',turmaId:'t',status:'entregue'});
  m.docs.set(diario,{turmas,revision:1});m.docs.set('professores/p/conjuntos_recuperacao/c',conjunto);
  atividades.forEach(a=>m.docs.set(`atividades/${a.id}`,a));entregas.forEach(e=>m.docs.set(`entregas/${e.id}`,e));
  return {base:{turmas,revision:1},conjunto,atividades,previa:prepararLancamentoRecuperacao({turmas,conjunto,atividades,entregas}),selecionados:['a']};
}
beforeEach(()=>{m.docs.clear();m.reads=[];m.writes=[];});
it.each([false,true])('lança completo com pendentes preservados; legado=%s',async legado=>{
  const args=cenario(legado);const before=structuredClone(args.base.turmas[0]);
  const r=await new RecuperacaoRepository('p').lancar(args);
  expect(r.lancados).toHaveLength(1);expect(m.docs.get(diario).turmas[0].recuperacao).toEqual({a:{rec1:10},b:{rec2:7}});
  expect(m.docs.get(diario).turmas[0].bimestres).toEqual(before.bimestres);
  expect(m.reads.filter(p=>p.startsWith('entregas/'))).toEqual(args.previa.alunos[0].parcelas.map(p=>`entregas/${p.entregaId}`));
});
it('recusa correção alterada e não grava',async()=>{const args=cenario();m.docs.get(`entregas/${args.previa.alunos[0].parcelas[0].entregaId}`).notaFinal=4;await expect(new RecuperacaoRepository('p').lancar(args)).rejects.toMatchObject({code:'RECUPERACAO_PREVIA_OBSOLETA'});expect(m.writes).toEqual([]);});
it('recusa contexto da entrega divergente',async()=>{const args=cenario();m.docs.get(`entregas/${args.previa.alunos[0].parcelas[0].entregaId}`).alunoId='outro';await expect(new RecuperacaoRepository('p').lancar(args)).rejects.toThrow();expect(m.writes).toEqual([]);});
it('recusa referência arbitrária antes de ler outra entrega',async()=>{const args=cenario();args.previa.alunos[0].parcelas[0].entregaId='privada';await expect(new RecuperacaoRepository('p').lancar(args)).rejects.toThrow();expect(m.reads).not.toContain('entregas/privada');expect(m.writes).toEqual([]);});
