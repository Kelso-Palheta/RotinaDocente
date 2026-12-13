import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
export function cenarioReabertura() {
  let agora = 1000;
  const docs = new Map(),
    writes = [],
    reads = [];
  const app = {
    id: 'ap',
    ownerUid: 'prof',
    formId: 'f',
    versaoId: 'v',
    turmaId: 't',
    turmaNome: '101',
    titulo: 'Formulário',
    revisao: 1,
    estado: 'encerrada',
    prazoEmMs: 500,
    calculoNota: {
      valorMaximo: 10
    },
    totalDestinatariosOriginal: 3
  };
  docs.set('aplicacoesFormularios/ap', app);
  docs.set('formulariosPedagogicos/f/versoes/v', {
    versaoId: 'v',
    titulo: 'Formulário',
    secoes: [{
      id: 's',
      perguntas: [{
        id: 'p',
        tipo: 'texto_curto',
        enunciado: 'Pergunta',
        obrigatoria: true
      }]
    }]
  });
  docs.set('professores/prof/turmas/data', {
    turmas: [{
      id: 't',
      alunos: ['a', 'b', 'c'].map(id => ({
        id,
        nome: id
      }))
    }]
  });
  const ids = Object.fromEntries(['a', 'b', 'c'].map(a => [a, destIdCanonico('prof', 't', a)]));
  for (const a of ['a', 'b', 'c']) {
    docs.set(`aplicacoesFormularios/ap/destinatarios/${ids[a]}`, {
      destId: ids[a],
      ownerUid: 'prof',
      aplicacaoId: 'ap',
      versaoId: 'v',
      turmaId: 't',
      alunoId: a,
      alunoNome: a,
      enviadoEmMs: a === 'c' ? 200 : null
    });
    docs.set(`alunoLogin/${a.repeat(64)}/vinculos/prof`, {
      professorUid: 'prof',
      turmaId: 't',
      alunoId: a
    });
  }
  docs.set(`aplicacoesFormularios/ap/rascunhos/${ids.a}`, {
    revisao: 3,
    respostas: {
      p: 'Início'
    },
    atualizadoEmMs: 400
  });
  docs.set(`aplicacoesFormularios/ap/respostas/${ids.c}`, {
    versaoId: 'v',
    respostas: {
      p: 'Já entregue'
    },
    nota: 0,
    reciboId: 'antigo'
  });
  docs.set('professores/prof/notasAluno/c', {
    nota: 0
  });
  const clone = d => d === undefined ? null : structuredClone(d);
  let staged = null;
  const store = {
    doc: p => p,
    ler: async p => {
      if (staged?.length) throw Error('Leitura após escrita');
      reads.push(p);
      return clone(docs.get(p));
    },
    lerTurmasDocente: async () => clone(docs.get('professores/prof/turmas/data').turmas),
    lerVinculoAluno: async (k, uid) => clone(docs.get(`alunoLogin/${k}/vinculos/${uid}`)),
    listarVinculosAluno: async k => [clone(docs.get(`alunoLogin/${k}/vinculos/prof`))],
    listarDestinatariosPorAluno: async keys => [...docs.entries()].filter(([p, d]) => p.includes('/destinatarios/') && keys.includes(d.destId)).map(([, d]) => clone({
      ...d,
      modulo: 'central_formularios',
      publicadoEmMs: 1
    })),
    listarDestinatariosAplicacao: async () => [...docs.entries()].filter(([p]) => p.startsWith('aplicacoesFormularios/ap/destinatarios/')).map(([, d]) => clone(d)),
    listarAplicacoesFormulario: async () => [...docs.entries()].filter(([p]) => /^aplicacoesFormularios\/[^/]+$/.test(p)).map(([, d]) => clone(d)),
    runTransaction: async fn => {
      staged = [];
      try {
        const result = await fn({
          set: (p, d) => staged.push([p, clone(d)]),
          delete: p => staged.push([p, null])
        });
        for (const [p, d] of staged) {
          writes.push(p);
          d === null ? docs.delete(p) : docs.set(p, d);
        }
        return result;
      } finally {
        staged = null;
      }
    }
  };
  return {
    docs,
    writes,
    reads,
    store,
    ids,
    ator: {
      tipo: 'professor',
      uid: 'prof'
    },
    body: {
      destIds: [ids.a],
      prazoEmMs: 2000,
      expectedRevision: 1,
      requestId: 'reabrir-1'
    },
    setAgora: n => {
      agora = n;
    },
    prof: new AplicacoesService({
      store,
      agora: () => agora,
      gerarId: () => `evento-${writes.length}`
    }),
    aluno: new RespostasAlunoService({
      store,
      agora: () => agora
    })
  };
}
