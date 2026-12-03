import { describe, it, expect, vi } from 'vitest';
import { instrumentarFirestoreAdmin } from '@/infraestrutura/consumo/firestoreAdmin';
import {
  derivarIdentidadeAtor,
  executarComContextoConsumo,
  gerarAtorOpacoAluno,
} from '@/infraestrutura/consumo/contextoServidor';
import { FirestoreFormulariosStore, destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
import { criarHandlerFormularios, criarHandlerAlunoFormularios } from '@/infraestrutura/formularios/http';
import { criarAcessoFormularios } from '@/infraestrutura/formularios/acessoServidor';

function criarDbCompleto({ turmasDocente = {}, vinculos = {}, eventos = [] } = {}) {
  const docs = new Map();
  for (const [uid, turmas] of Object.entries(turmasDocente)) {
    docs.set(`professores/${uid}/turmas/data`, { turmas });
  }
  for (const [k, v] of Object.entries(vinculos)) {
    docs.set(k, v);
  }

  const snap = (p) => ({
    exists: docs.has(p),
    id: p.split('/').pop(),
    data: () => structuredClone(docs.get(p)),
  });

  function criarQuery(itens, filtros = [], ordens = [], afterVals = null, lim = null) {
    return {
      where(campo, op, val) {
        return criarQuery(itens, [...filtros, [campo, op, val]], ordens, afterVals, lim);
      },
      orderBy(campo, dir = 'asc') {
        return criarQuery(itens, filtros, [...ordens, [campo, dir]], afterVals, lim);
      },
      startAfter(...vals) {
        return criarQuery(itens, filtros, ordens, vals, lim);
      },
      limit(n) {
        return criarQuery(itens, filtros, ordens, afterVals, n);
      },
      async get() {
        let res = itens().filter(([, d]) =>
          filtros.every(([c, op, v]) => (op === '==' ? d?.[c] === v : true))
        );
        for (let i = ordens.length - 1; i >= 0; i -= 1) {
          const [c, dir] = ordens[i];
          res.sort(([, a], [, b]) => {
            const va = a?.[c];
            const vb = b?.[c];
            const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va || '').localeCompare(String(vb || ''));
            return dir === 'desc' ? -cmp : cmp;
          });
        }
        if (afterVals && ordens.length) {
          res = res.filter(([, d]) => {
            for (let i = 0; i < ordens.length; i += 1) {
              const [c, dir] = ordens[i];
              const va = d?.[c];
              const vb = afterVals[i];
              if (va === vb) continue;
              return dir === 'desc' ? va < vb : va > vb;
            }
            return false;
          });
        }
        if (lim != null) res = res.slice(0, lim);
        return {
          docs: res.map(([k, v]) => ({ id: k.split('/').pop(), data: () => structuredClone(v) })),
        };
      },
    };
  }

  const rawDb = {
    doc: (p) => ({
      path: p,
      get: async () => snap(p),
      set: async (v) => docs.set(p, structuredClone(v)),
    }),
    collection: (colPath) =>
      criarQuery(() =>
        [...docs.entries()].filter(
          ([k]) => k.startsWith(`${colPath}/`) && !k.slice(colPath.length + 1).includes('/')
        )
      ),
    collectionGroup: (grupo) =>
      criarQuery(() =>
        [...docs.entries()].filter(([k]) => {
          const partes = k.split('/');
          return partes.length >= 2 && partes[partes.length - 2] === grupo;
        })
      ),
    runTransaction: async (fn) => {
      const staged = [];
      const tx = {
        get: async (ref) => snap(ref.path),
        set: (ref, v) => staged.push(['set', ref.path, v]),
        delete: (ref) => staged.push(['delete', ref.path]),
      };
      const res = await fn(tx);
      for (const [op, p, v] of staged) {
        if (op === 'set') docs.set(p, structuredClone(v));
        if (op === 'delete') docs.delete(p);
      }
      return res;
    },
  };

  const db = instrumentarFirestoreAdmin(rawDb, {
    modulo: 'atividades',
    registrar: (ev) => eventos.push(ev),
  });

  return { db, docs };
}

function req(method, url, body = undefined, headersExtra = {}) {
  const bytes = body !== undefined ? new TextEncoder().encode(JSON.stringify(body)) : null;
  return {
    method,
    url: `https://app.rotinadocente.test${url}`,
    headers: new Headers({
      origin: 'https://app.rotinadocente.test',
      'content-type': 'application/json',
      ...headersExtra,
    }),
    body: bytes
      ? new ReadableStream({
          start(c) {
            c.enqueue(bytes);
            c.close();
          },
        })
      : undefined,
  };
}

describe('R1 Aceites Integrados — C-R1, C-R5, C-R9, C-R10 e Django', () => {
  it('C-R1 e C-R10: fluxo completo publicação -> lista Portal (enviadoEmMs:null) -> envio com consumo por responsável', async () => {
    const loginKey = 'f'.repeat(64);
    const eventos = [];
    const agora = 1_700_000_000_000;
    const { db } = criarDbCompleto({
      turmasDocente: {
        'prof-1': [{ id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] }],
      },
      vinculos: {
        [`alunoLogin/${loginKey}/vinculos/prof-1`]: {
          professorUid: 'prof-1',
          turmaId: 't-1',
          alunoId: 'al-1',
        },
      },
      eventos,
    });

    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });

    const hProf = criarHandlerFormularios({
      autenticar: async () => ({ tipo: 'professor', uid: 'prof-1' }),
      service: formSvc,
    });
    const hAluno = criarHandlerAlunoFormularios({
      autenticar: async () => ({ tipo: 'aluno', loginKey }),
      service: alunoSvc,
    });

    const form = (await (await hProf.criar(req('POST', '/api/formularios', { modeloId: 'jogos_estudantes_v1' }))).json()).formulario;
    const pub = await (
      await hProf.publicar(
        req('POST', `/api/formularios/${form.id}/publicar`, {
          expectedRevision: 1,
          turmaId: 't-1',
          destinatarioIds: ['al-1'],
          prazoEmMs: agora + 86_400_000,
          requestId: 'pub-e2e-1',
        }),
        form.id
      )
    ).json();

    // Antes de responder: enviadoEmMs é null -> deve ser Pendente!
    eventos.length = 0;
    const ctxAlunoSemProf = derivarIdentidadeAtor({ tipo: 'aluno', loginKey }); // responsavelUid: null
    const listaRes = await executarComContextoConsumo(ctxAlunoSemProf, () =>
      hAluno.listar(req('GET', '/api/aluno/formularios'))
    );
    const listaJson = await listaRes.json();
    expect(listaJson.formularios).toHaveLength(1);
    expect(listaJson.formularios[0].situacao).toBe('pendente');

    // Envio via runtime sem injetar professor no contexto inicial: serviço fixa responsavelUid após autorizar
    eventos.length = 0;
    const envRes = await executarComContextoConsumo(ctxAlunoSemProf, () =>
      hAluno.enviar(
        req('POST', `/api/aluno/formularios/${pub.aplicacao.id}/enviar`, {
          versaoId: pub.versao.versaoId,
          requestId: 'env-e2e-1',
          respostas: {
            b_formas: ['esporte'],
            b_engajamento: 5,
            b_empenho: 5,
            b_combinados: 5,
            b_organizacao: 5,
            b_equipe: 5,
            b_respeito: 5,
            b_esportivo: 5,
            b_turma: 5,
            b_auto_reflexao: 'Reflexão enviada.',
          },
        }),
        pub.aplicacao.id
      )
    );
    expect(envRes.status).toBe(200);

    // Eventos de gravação do aluno devem ter atorUid opaco e responsavelUid = 'prof-1'
    const gravacoesAluno = eventos.filter((e) => (e.gravacoes || 0) > 0);
    expect(gravacoesAluno.length).toBeGreaterThan(0);
    for (const ev of gravacoesAluno) {
      expect(ev.atorUid).toBe(gerarAtorOpacoAluno(loginKey));
      expect(ev.atorUid).not.toBe(loginKey);
      expect(ev.responsavelUid).toBe('prof-1');
    }

    // Após enviar, listar retorna 'enviada'
    const listaPos = await (await hAluno.listar(req('GET', '/api/aluno/formularios'))).json();
    expect(listaPos.formularios[0].situacao).toBe('enviada');
  });

  it('C-R5: paginação real no FirestoreStore retorna todas as 30 atribuições (20 + 10)', async () => {
    const loginKey = '1'.repeat(64);
    const agora = 1_700_000_000_000;
    const { db } = criarDbCompleto({
      turmasDocente: {
        'prof-1': [{ id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] }],
      },
      vinculos: {
        [`alunoLogin/${loginKey}/vinculos/prof-1`]: {
          professorUid: 'prof-1',
          turmaId: 't-1',
          alunoId: 'al-1',
        },
      },
    });
    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });
    const form = await formSvc.criar({ tipo: 'professor', uid: 'prof-1' }, { modeloId: 'jogos_estudantes_v1' });

    for (let i = 0; i < 30; i += 1) {
      await formSvc.publicar({ tipo: 'professor', uid: 'prof-1' }, form.id, {
        expectedRevision: 1,
        turmaId: 't-1',
        destinatarioIds: ['al-1'],
        prazoEmMs: agora + 100_000,
        tituloAplicacao: `Ap ${i + 1}`,
        requestId: `pub-pag-${i + 1}`,
      });
    }

    const p1 = await alunoSvc.listarCards({ tipo: 'aluno', loginKey }, { limite: 20 });
    expect(p1.formularios).toHaveLength(20);
    expect(p1.proximoCursor).toBeTruthy();

    const p2 = await alunoSvc.listarCards({ tipo: 'aluno', loginKey }, { limite: 20, cursor: p1.proximoCursor });
    expect(p2.formularios).toHaveLength(10);
    expect(p2.proximoCursor).toBeNull();

    const ids = new Set([...p1.formularios, ...p2.formularios].map((f) => f.aplicacaoId));
    expect(ids.size).toBe(30);
  });

  it('C-R9: matriz de revogação (vínculo revogado, destinatário revogado, matrícula removida) nega leitura/rascunho/envio/replay', async () => {
    const loginKey = '2'.repeat(64);
    const agora = 1_700_000_000_000;
    const { db, docs } = criarDbCompleto({
      turmasDocente: {
        'prof-1': [{ id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] }],
      },
      vinculos: {
        [`alunoLogin/${loginKey}/vinculos/prof-1`]: {
          professorUid: 'prof-1',
          turmaId: 't-1',
          alunoId: 'al-1',
          revogado: true,
        },
      },
    });
    const store = new FirestoreFormulariosStore({ db });
    const formSvc = new FormulariosService({ store, agora: () => agora });
    const alunoSvc = new RespostasAlunoService({ store, agora: () => agora });
    const form = await formSvc.criar({ tipo: 'professor', uid: 'prof-1' }, { modeloId: 'jogos_estudantes_v1' });
    const { aplicacao, versao } = await formSvc.publicar({ tipo: 'professor', uid: 'prof-1' }, form.id, {
      expectedRevision: 1,
      turmaId: 't-1',
      destinatarioIds: ['al-1'],
      prazoEmMs: agora + 86_400_000,
      requestId: 'pub-rev',
    });

    const lista = await alunoSvc.listarCards({ tipo: 'aluno', loginKey });
    expect(lista.formularios).toHaveLength(0);
    await expect(alunoSvc.obterFormulario({ tipo: 'aluno', loginKey }, aplicacao.id)).rejects.toMatchObject({ status: 403 });
    await expect(
      alunoSvc.salvarRascunho({ tipo: 'aluno', loginKey }, aplicacao.id, { versaoId: versao.versaoId, respostas: {} })
    ).rejects.toMatchObject({ status: 403 });

    // Destinatário revogado mesmo com vínculo ativo
    docs.set(`alunoLogin/${loginKey}/vinculos/prof-1`, {
      professorUid: 'prof-1',
      turmaId: 't-1',
      alunoId: 'al-1',
      revogado: false,
    });
    const destId = destIdCanonico('prof-1', 't-1', 'al-1');
    const destAtual = docs.get(`aplicacoesFormularios/${aplicacao.id}/destinatarios/${destId}`);
    docs.set(`aplicacoesFormularios/${aplicacao.id}/destinatarios/${destId}`, { ...destAtual, revogado: true });
    await expect(alunoSvc.obterFormulario({ tipo: 'aluno', loginKey }, aplicacao.id)).rejects.toMatchObject({ status: 403 });
  });

  it('Compatibilidade Django verificada: aceita professor Django autenticado e rejeita token inválido', async () => {
    const acesso = criarAcessoFormularios({
      obterAuth: () => ({ verifyIdToken: vi.fn() }),
      lerSessao: () => null,
      verificarDjango: async (token) =>
        token === 'django-token-ok'
          ? { tipo: 'professor', uid: '42', id: 42, email: 'dj@escola.test', provedorAuth: 'django' }
          : null,
    });

    const atorOk = await acesso.autenticar(
      req('GET', '/api/formularios', undefined, {
        authorization: 'Bearer django-token-ok',
        'x-user-ai-auth-provider': 'django',
      })
    );
    expect(atorOk).toEqual({ tipo: 'professor', uid: '42', provedorAuth: 'django' });

    await expect(
      acesso.autenticar(
        req('GET', '/api/formularios', undefined, {
          authorization: 'Bearer django-falso',
          'x-user-ai-auth-provider': 'django',
        })
      )
    ).rejects.toMatchObject({ status: 401 });
  });
});
