// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { FilaPersistenciaDiario } from '@/aplicacao/diario/FilaPersistenciaDiario';
import { normalizarEstadoSala } from '@/components/aula-gamificada/constantes';
import { LoteBStore } from '../helpers/loteBStore';

describe('Revisão bloqueante — os 6 achados corrigidos', () => {
  it('Achado 1: FilaPersistenciaDiario não perde rascunho surgido durante await da carga externa', async () => {
    let resolveLoad;
    let rejectSave;
    let reads = 0;
    const old = [{ id: 't', nome: 'Original', alunos: [] }];
    const edit = [{ id: 't', nome: 'RASCUNHO_IMPORTANTE', alunos: [] }];
    const oldDoc = { turmas: old, revision: 1, _existe: true, _origem: null };
    const storage = { v: null, getItem() { return this.v; }, setItem(_k, v) { this.v = v; } };
    const repo = {
      carregar: async () => (++reads === 1 ? structuredClone(oldDoc) : new Promise((r) => { resolveLoad = r; })),
      salvar: async () => new Promise((_r, j) => { rejectSave = j; }),
    };

    const fila = new FilaPersistenciaDiario({ userId: 'p', repository: repo, storage });
    await fila.carregar();

    const carregar = fila.recarregarSincronizado();
    await new Promise((r) => setImmediate(r));

    const salvar = fila.salvar(edit);
    salvar.catch(() => {});
    await new Promise((r) => setImmediate(r));

    resolveLoad(structuredClone(oldDoc));
    await carregar;
    rejectSave(new Error('offline'));
    await salvar.catch(() => {});

    expect(fila.estado).toBe('falha');
    expect(fila.turmas[0].nome).toBe('RASCUNHO_IMPORTANTE');
    expect(JSON.parse(storage.v).turmas[0].nome).toBe('RASCUNHO_IMPORTANTE');
  });

  it('Achados 2, 3, 4 e 5: DTO real alimenta editor, materializa atividades, remove turma pré-início e rejeita prazo passado', async () => {
    let id = 0;
    const store = new LoteBStore();
    const prof = { tipo: 'professor', uid: 'p' };
    const svc = new AulaGamificadaService({
      store,
      agora: () => 1000,
      gerarCodigo: () => `REV${++id}AAA`,
      gerarId: () => `id${++id}`,
    });

    store.docs.set('professores/p/turmas/data', {
      turmas: ['t1', 't2'].map((t, i) => ({
        id: t,
        anoLetivo: 2026,
        alunos: [{ id: `a${i}`, nome: `Aluno ${i}` }],
        bimestres: { 1: { atividades: [], notas: {} } },
      })),
    });
    for (const q of ['q1', 'q2']) {
      store.docs.set(`aulaGamificadaDocentes/p/questoes/${q}`, {
        id: q,
        status: 'revisada',
        revision: 1,
        disciplina: 'Ciências',
        anoEscolar: '1º ano',
        conteudo: 'Ecologia',
        tipo: 'multipla_escolha',
        dificuldade: 'medio',
        enunciado: 'Questão?',
        alternativas: [{ id: 'A', texto: 'Sim' }, { id: 'B', texto: 'Não' }],
        respostaCorreta: 'A',
        explicacao: 'Ok',
      });
    }

    const cfg = { titulo: 'Sala', modalidade: 'quiz', turmaIds: ['t1', 't2'], questaoIds: ['q1'], tempoSegundos: 60, finalidade: 'revisao' };
    const avaliacao = { tituloAtividade: 'Prova', disciplina: 'Ciências', bimestre: '1', anoLetivo: '2026', valorMaximo: 10 };

    const created = await svc.criarSala(prof, { ...cfg, requestId: 'c1' });
    const codigo = created.sala.codigo;

    // Achado 3: DTO real contém turmaIds e questaoIds para docente
    const dto = normalizarEstadoSala((await svc.estado(prof, codigo)).estado);
    expect(dto.turmaIds).toEqual(['t1', 't2']);
    expect(dto.questaoIds).toEqual(['q1']);

    // Achado 2 e 4: converter revisão -> avaliativa e remover t2 antes de iniciar funciona e materializa atividade só para t1
    const editAv = await svc.editarSala(prof, codigo, {
      ...cfg,
      requestId: 'av',
      expectedRevision: dto.revision,
      turmaIds: ['t1'],
      questaoIds: dto.questaoIds,
      finalidade: 'avaliativa',
      avaliacao,
    });
    expect(editAv.modoEdicao).toBe('in_place');
    expect(await store.get(`atividades/ag_${codigo}_t1`)).toMatchObject({ salaCodigo: codigo, titulo: 'Prova' });
    expect(await store.get(`atividades/ag_${codigo}_t2`)).toBeNull();

    // Achado 5: prazo passado (1 < agora=1000) é rejeitado
    await expect(
      svc.editarSala(prof, codigo, {
        ...cfg,
        requestId: 'passado',
        expectedRevision: editAv.sala.revision,
        turmaIds: ['t1'],
        finalidade: 'avaliativa',
        avaliacao,
        modoAplicacao: 'remota',
        prazoEmMs: 1,
      }),
    ).rejects.toMatchObject({ status: 422 });
  });
});
