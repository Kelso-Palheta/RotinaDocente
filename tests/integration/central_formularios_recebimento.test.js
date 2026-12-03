import { describe, it, expect } from 'vitest';
import { FirestoreFormulariosStore, destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';

function criarDbComLeituraRastreada() {
  const docs = new Map();
  const leiturasPaths = [];

  docs.set('professores/prof-1/turmas/data', {
    turmas: [
      {
        id: 't-1',
        nome: '1º A',
        arquivada: false,
        alunos: [
          { id: 'al-1', nome: 'Ana' },
          { id: 'al-2', nome: 'Bruno' },
          { id: 'al-3', nome: 'Carla' },
        ],
      },
    ],
  });
  docs.set(`alunoLogin/${'d'.repeat(64)}/vinculos/prof-1`, {
    professorUid: 'prof-1',
    turmaId: 't-1',
    alunoId: 'al-1',
  });

  const snap = (path) => {
    leiturasPaths.push(path);
    return {
      exists: docs.has(path),
      id: path.split('/').pop(),
      data: () => structuredClone(docs.get(path)),
    };
  };

  return {
    doc: (path) => ({
      path,
      get: async () => snap(path),
      set: async (val) => docs.set(path, structuredClone(val)),
    }),
    collection: (colPath) => ({
      limit: (n) => ({
        get: async () => ({
          docs: [...docs.entries()]
            .filter(([k]) => k.startsWith(`${colPath}/`) && !k.slice(colPath.length + 1).includes('/'))
            .slice(0, n)
            .map(([k, v]) => ({ id: k.split('/').pop(), data: () => structuredClone(v) })),
        }),
      }),
      orderBy: () => ({
        limit: (n) => ({
          get: async () => ({
            docs: [...docs.entries()]
              .filter(([k]) => k.startsWith(`${colPath}/`) && !k.slice(colPath.length + 1).includes('/'))
              .slice(0, n)
              .map(([k, v]) => ({ id: k.split('/').pop(), data: () => structuredClone(v) })),
          }),
        }),
      }),
    }),
    runTransaction: async (fn) => {
      const staged = [];
      const tx = {
        get: async (ref) => snap(ref.path),
        set: (ref, val) => staged.push(['set', ref.path, val]),
        delete: (ref) => staged.push(['delete', ref.path]),
      };
      const res = await fn(tx);
      for (const [op, path, val] of staged) {
        if (op === 'set') docs.set(path, structuredClone(val));
        if (op === 'delete') docs.delete(path);
      }
      return res;
    },
    _docs: docs,
    _leiturasPaths: leiturasPaths,
  };
}

describe('CF-12 Acompanhamento de recebimento, revogação e detalhe autorizado', () => {
  it('calcula recebidos/pendentes/indisponíveis sem reler textos de respostas e bloqueia terceiros', async () => {
    const agora = 1_700_000_000_000;
    const db = criarDbComLeituraRastreada();
    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const apSvc = new AplicacoesService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });

    const form = await formSvc.criar({ tipo: 'professor', uid: 'prof-1' }, { modeloId: 'jogos_comissao_v1' });
    const { aplicacao, versao } = await formSvc.publicar({ tipo: 'professor', uid: 'prof-1' }, form.id, {
      expectedRevision: 1,
      turmaId: 't-1',
      destinatarioIds: ['al-1', 'al-2', 'al-3'],
      prazoEmMs: agora + 50_000,
      requestId: 'pub-cf12',
    });

    // al-1 envia resposta completa
    const respostas = Object.fromEntries(
      versao.secoes
        .flatMap((s) => s.perguntas)
        .filter((p) => p.obrigatoria)
        .map((p) => [p.id, p.tipo === 'escala' ? 4 : 'Minha reflexão final'])
    );
    await alunoSvc.enviarResposta({ tipo: 'aluno', loginKey: 'd'.repeat(64) }, aplicacao.id, {
      versaoId: versao.versaoId,
      respostas,
      requestId: 'env-al1',
    });

    // al-2 tem acesso revogado pelo professor
    const dest2 = destIdCanonico('prof-1', 't-1', 'al-2');
    await apSvc.revogarDestinatario({ tipo: 'professor', uid: 'prof-1' }, aplicacao.id, {
      destId: dest2,
      motivo: 'Saiu da comissão',
      expectedRevision: 1,
      requestId: 'rev-2',
    });

    db._leiturasPaths.length = 0;
    const acomp = await apSvc.obterAcompanhamento({ tipo: 'professor', uid: 'prof-1' }, aplicacao.id);

    expect(acomp.contagens).toEqual({
      totalHistorico: 3,
      ativos: 2,
      recebidos: 1,
      pendentes: 1,
      indisponiveis: 1,
    });
    // Nunca lê documentos de respostas/* para calcular contagens!
    expect(db._leiturasPaths.some((p) => p.includes('/respostas/'))).toBe(false);

    // Detalhe individual autorizado
    const dest1 = destIdCanonico('prof-1', 't-1', 'al-1');
    const det = await apSvc.listarRespostas({ tipo: 'professor', uid: 'prof-1' }, aplicacao.id, {
      destId: dest1,
    });
    expect(det.respostas).toHaveLength(1);
    expect(det.respostas[0].respostas.a_auto_reflexao).toBe('Minha reflexão final');

    // Outro professor é bloqueado
    await expect(
      apSvc.obterAcompanhamento({ tipo: 'professor', uid: 'prof-2' }, aplicacao.id)
    ).rejects.toMatchObject({ status: 403 });
  });
});
