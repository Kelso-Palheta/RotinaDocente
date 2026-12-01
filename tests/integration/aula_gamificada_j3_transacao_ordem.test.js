// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { FirestoreRevisaoStore } from '@/infraestrutura/revisao/FirestoreStore';
import { LoteBStore } from '../helpers/loteBStore';

class StoreComOrdemFirestore extends LoteBStore {
  transaction(fn) {
    return super.transaction((tx) => {
      let escreveu = false;
      const wrapper = { ...tx };
      for (const k of ['get', 'list']) {
        wrapper[k] = async (...args) => {
          if (escreveu) {
            throw new Error('Todas as leituras devem preceder as escritas da transação.');
          }
          return tx[k](...args);
        };
      }
      for (const k of ['set', 'create', 'delete']) {
        wrapper[k] = (...args) => {
          escreveu = true;
          return tx[k](...args);
        };
      }
      return fn(wrapper);
    });
  }
}

function criarDbAdminSintetico(initialEntries = [], { falharNaEscritaPath = null } = {}) {
  const docs = new Map(initialEntries);
  const copiar = (v) => (v == null ? null : structuredClone(v));
  const operacoes = [];

  class DocRef {
    constructor(path) { this.path = path; }
    async get() { return snapDoc(docs, this.path); }
  }
  class QueryRef {
    constructor(path, filtros = []) { this.path = path; this.filtros = filtros; }
    where(campo, op, valor) { return new QueryRef(this.path, [...this.filtros, [campo, op, valor]]); }
    async get() { return snapList(docs, this); }
  }
  const snapDoc = (map, path) => {
    const val = map.get(path);
    return val === undefined ? { exists: false, data: () => null } : { exists: true, data: () => copiar(val) };
  };
  const snapList = (map, query) => {
    const p = query.path;
    const itens = [...map.entries()]
      .filter(([k, v]) => k.startsWith(`${p}/`) && !k.slice(p.length + 1).includes('/') && (query.filtros || []).every(([c, , x]) => v?.[c] === x))
      .map(([k, v]) => ({ id: k.slice(p.length + 1), data: () => copiar(v) }));
    return { docs: itens };
  };

  return {
    docs,
    operacoes,
    doc: (p) => new DocRef(p),
    collection: (p) => new QueryRef(p),
    async runTransaction(fn) {
      const snapshot = new Map(docs);
      const writes = [];
      let escreveu = false;
      const tx = {
        async get(refOrQuery) {
          if (escreveu) {
            throw new Error('Todas as leituras devem preceder as escritas da transação.');
          }
          operacoes.push(`read:${refOrQuery.path}`);
          if (refOrQuery instanceof QueryRef) return snapList(snapshot, refOrQuery);
          return snapDoc(snapshot, refOrQuery.path);
        },
        set(ref, dados) {
          escreveu = true;
          operacoes.push(`set:${ref.path}`);
          if (falharNaEscritaPath && ref.path.includes(falharNaEscritaPath)) {
            throw new Error('FALHA_SIMULADA_ESCRITA');
          }
          writes.push(['set', ref.path, copiar(dados)]);
        },
        create(ref, dados) {
          escreveu = true;
          operacoes.push(`create:${ref.path}`);
          if (snapshot.has(ref.path)) throw new Error('Documento já existe');
          writes.push(['set', ref.path, copiar(dados)]);
        },
        delete(ref) {
          escreveu = true;
          operacoes.push(`delete:${ref.path}`);
          writes.push(['delete', ref.path, null]);
        },
      };
      const res = await fn(tx);
      for (const [op, path, data] of writes) {
        if (op === 'delete') docs.delete(path);
        else docs.set(path, data);
      }
      return res;
    },
  };
}

function popularCenario(docsMap) {
  docsMap.set('professores/prof/turmas/data', {
    turmas: [{
      id: 't1',
      anoLetivo: 2026,
      alunos: [{ id: 'a1', nome: 'Ana' }],
      bimestres: { 1: { atividades: [], notas: {} } },
    }],
  });
  docsMap.set(`alunoLogin/${'a'.repeat(64)}/vinculos/prof`, {
    professorUid: 'prof',
    turmaId: 't1',
    alunoId: 'a1',
    revogado: false,
  });
  for (const q of ['q1', 'q2']) {
    docsMap.set(`aulaGamificadaDocentes/prof/questoes/${q}`, {
      id: q,
      professorId: 'prof',
      status: 'revisada',
      revision: 1,
      disciplina: 'Ciências',
      anoEscolar: '1º ano',
      conteudo: 'Ecologia',
      tipo: 'multipla_escolha',
      dificuldade: 'medio',
      enunciado: `Questão ${q}?`,
      alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }],
      respostaCorreta: 'A',
      explicacao: 'Ok',
    });
  }
}

describe('R2-J3: ordem de leituras/escritas em transação remota e nova versão', () => {
  const prof = { tipo: 'professor', uid: 'prof' };
  const aluno = { tipo: 'aluno', loginKey: 'a'.repeat(64) };
  const cfgBase = {
    titulo: 'Sala R2-J3',
    modalidade: 'quiz',
    turmaIds: ['t1'],
    questaoIds: ['q1'],
    tempoSegundos: 60,
    finalidade: 'avaliativa',
    avaliacao: { tituloAtividade: 'Prova', disciplina: 'Ciências', bimestre: 1, anoLetivo: '2026', valorMaximo: 10 },
  };

  it('ao_vivo -> remota -> encerrar sem entrada -> nova_versao ao_vivo preserva ordem, projeções, idempotência e GET 200', async () => {
    const db = criarDbAdminSintetico();
    popularCenario(db.docs);
    const store = new FirestoreRevisaoStore(db);
    let seq = 0;
    const svc = new AulaGamificadaService({ store, agora: () => 1000, gerarCodigo: () => `R2J${++seq}AAA`, gerarId: () => `id${++seq}` });

    const { sala } = await svc.criarSala(prof, { ...cfgBase, modoAplicacao: 'ao_vivo', requestId: 'criar' });
    const g1Prof = await svc.estado(prof, sala.codigo);
    const g1Aluno = await svc.estado(aluno, sala.codigo);
    expect(g1Prof.estado.sala.modoAplicacao).toBe('ao_vivo');
    expect(g1Aluno.estado.sala.modoAplicacao).toBe('ao_vivo');
    expect((await store.get(`aulaGamificadaSalas/${sala.codigo}`)).versaoLeitura).toBe(1);
    expect(await store.get(`aulaGamificadaSalas/${sala.codigo}/projecoes/agregados`)).toBeTruthy();

    // 1. Converte ao_vivo -> remota in_place
    const rem = await svc.editarSala(prof, sala.codigo, {
      ...cfgBase,
      modoAplicacao: 'remota',
      prazoEmMs: 5000,
      expectedRevision: 1,
      requestId: 'to_rem',
    });
    expect(rem.modoEdicao).toBe('in_place');
    expect(rem.sala.versaoLeitura).toBeUndefined();
    const origemPosRemota = await store.get(`aulaGamificadaSalas/${sala.codigo}`);
    const espelhoPosRemoto = await store.get(`aulaGamificadaDocentes/prof/salas/${sala.codigo}`);
    expect(origemPosRemota.versaoLeitura).toBeUndefined();
    expect(espelhoPosRemoto.versaoLeitura).toBeUndefined();
    for (const p of ['agregados', 'publica', 'docente']) {
      expect(await store.get(`aulaGamificadaSalas/${sala.codigo}/projecoes/${p}`)).toBeNull();
    }
    expect((await svc.estado(prof, sala.codigo)).estado.sala.modoAplicacao).toBe('remota');
    expect((await svc.estado(aluno, sala.codigo)).estado.sala.modoAplicacao).toBe('remota');

    // 2. Encerra sem entrada de aluno
    await svc.comandar(prof, sala.codigo, { acao: 'encerrar_sala', rodada: 1, expectedRevision: rem.sala.revision, requestId: 'enc' });
    expect((await svc.estado(prof, sala.codigo)).estado.sala.fase).toBe('encerrada');

    // 3. Cria nova versão ao_vivo após encerrar sala remota
    const bodyNovaVersao = {
      ...cfgBase,
      questaoIds: ['q2'],
      modoAplicacao: 'ao_vivo',
      expectedRevision: rem.sala.revision + 1,
      confirmarNovaVersao: true,
      requestId: 'nova_vivo',
    };
    const nv = await svc.editarSala(prof, sala.codigo, bodyNovaVersao);
    expect(nv.modoEdicao).toBe('nova_versao');
    expect(nv.origemCodigo).toBe(sala.codigo);
    expect(nv.sala.modoAplicacao).toBe('ao_vivo');
    expect(nv.sala.codigo).not.toBe(sala.codigo);

    // Verifica estado persistido da origem e da nova versão + GET 200
    const origemFinal = await store.get(`aulaGamificadaSalas/${sala.codigo}`);
    const novaFinal = await store.get(`aulaGamificadaSalas/${nv.sala.codigo}`);
    expect(origemFinal.arquivada).toBe(true);
    expect(origemFinal.novaVersaoCodigo).toBe(nv.sala.codigo);
    expect(origemFinal.versaoLeitura).toBeUndefined();
    expect(novaFinal.versaoLeitura).toBe(1);
    expect(await store.get(`aulaGamificadaSalas/${nv.sala.codigo}/projecoes/agregados`)).toBeTruthy();
    expect((await svc.estado(prof, nv.sala.codigo)).estado.sala.modoAplicacao).toBe('ao_vivo');
    expect((await svc.estado(aluno, nv.sala.codigo)).estado.sala.modoAplicacao).toBe('ao_vivo');

    // 4. Idempotência de editarSala (replay não altera documentos)
    const antesReplay = JSON.stringify([...db.docs.entries()]);
    const replay = await svc.editarSala(prof, sala.codigo, bodyNovaVersao);
    expect(replay.sala.codigo).toBe(nv.sala.codigo);
    expect(JSON.stringify([...db.docs.entries()])).toBe(antesReplay);
  });

  it('garante rollback íntegro se a escrita falhar no meio da transação de nova versão', async () => {
    const db = criarDbAdminSintetico([], { falharNaEscritaPath: 'projecoes/docente' });
    popularCenario(db.docs);
    const store = new FirestoreRevisaoStore(db);
    let seq = 0;
    const svc = new AulaGamificadaService({ store, agora: () => 1000, gerarCodigo: () => `RLB${++seq}AAA`, gerarId: () => `id${++seq}` });

    const { sala } = await svc.criarSala(prof, { ...cfgBase, modoAplicacao: 'remota', prazoEmMs: 5000, requestId: 'c_rb' });
    await svc.comandar(prof, sala.codigo, { acao: 'encerrar_sala', rodada: 1, expectedRevision: 1, requestId: 'enc_rb' });
    const snapshotAntes = JSON.stringify([...db.docs.entries()]);

    await expect(
      svc.editarSala(prof, sala.codigo, {
        ...cfgBase,
        questaoIds: ['q2'],
        modoAplicacao: 'ao_vivo',
        expectedRevision: 2,
        confirmarNovaVersao: true,
        requestId: 'nv_rb',
      }),
    ).rejects.toThrow('FALHA_SIMULADA_ESCRITA');

    expect(JSON.stringify([...db.docs.entries()])).toBe(snapshotAntes);
  });

  it('troca simples ao_vivo -> remota -> ao_vivo antes de início respeita guard estrito de leituras antes de escritas', async () => {
    const store = new StoreComOrdemFirestore();
    popularCenario(store.docs);
    let seq = 0;
    const svc = new AulaGamificadaService({ store, agora: () => 1000, gerarCodigo: () => `ORD${++seq}AAA`, gerarId: () => `id${++seq}` });

    const { sala } = await svc.criarSala(prof, { ...cfgBase, modoAplicacao: 'ao_vivo', requestId: 's1' });
    await svc.estado(prof, sala.codigo);

    const rem = await svc.editarSala(prof, sala.codigo, {
      ...cfgBase,
      modoAplicacao: 'remota',
      prazoEmMs: 5000,
      expectedRevision: 1,
      requestId: 's2',
    });
    expect(rem.sala.versaoLeitura).toBeUndefined();
    expect(await store.get(`aulaGamificadaSalas/${sala.codigo}/projecoes/publica`)).toBeNull();

    const volta = await svc.editarSala(prof, sala.codigo, {
      ...cfgBase,
      modoAplicacao: 'ao_vivo',
      expectedRevision: rem.sala.revision,
      requestId: 's3',
    });
    expect(volta.sala.modoAplicacao).toBe('ao_vivo');
    expect((await svc.estado(prof, sala.codigo)).estado.sala.modoAplicacao).toBe('ao_vivo');
    expect((await svc.estado(aluno, sala.codigo)).estado.sala.modoAplicacao).toBe('ao_vivo');
  });
});
