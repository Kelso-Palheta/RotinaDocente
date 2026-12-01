// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { GoogleConsumoGateway } from '@/infraestrutura/consumo/GoogleConsumoGateway';
import {
  derivarIdentidadeAtor,
  executarComContextoConsumo,
  obterContextoConsumo,
} from '@/infraestrutura/consumo/contextoServidor';
import { LoteBStore } from '../helpers/loteBStore';

describe('Regressão C1 e C2: responsável do aluno real e datas/DST no Pacífico', () => {
  it('C1: aluno real {tipo, loginKey} resolve responsavelUid após autorizarAluno sem vazar para outra requisição', async () => {
    const store = new LoteBStore();
    const service = new AulaGamificadaService({ store, agora: () => 5000, gerarCodigo: () => 'C1TEST', gerarId: () => 'id1' });
    const prof = { tipo: 'professor', uid: 'prof_resp' };
    const ana = { tipo: 'aluno', loginKey: 'b'.repeat(64) };

    store.docs.set('professores/prof_resp/turmas/data', {
      turmas: [{ id: 't1', anoLetivo: 2026, alunos: [{ id: 'a1', nome: 'Ana' }], bimestres: { 1: { atividades: [], notas: {} } } }],
    });
    store.docs.set('aulaGamificadaDocentes/prof_resp/questoes/q1', {
      id: 'q1',
      professorId: 'prof_resp',
      disciplina: 'Arte',
      anoEscolar: '1º ano',
      conteudo: 'Cores',
      tipo: 'multipla_escolha',
      dificuldade: 'facil',
      status: 'revisada',
      revision: 1,
      enunciado: 'Cor?',
      alternativas: [{ id: 'A', texto: 'Azul' }, { id: 'B', texto: 'Verde' }],
      respostaCorreta: 'A',
      explicacao: 'Ok',
    });
    store.docs.set(`alunoLogin/${ana.loginKey}/vinculos/prof_resp`, {
      professorUid: 'prof_resp',
      turmaId: 't1',
      alunoId: 'a1',
      revogado: false,
    });

    const { sala } = await service.criarSala(prof, {
      titulo: 'Sala C1',
      modalidade: 'quiz',
      turmaIds: ['t1'],
      questaoIds: ['q1'],
      tempoSegundos: 60,
      requestId: 'cr_c1',
    });

    const ctxAluno = await executarComContextoConsumo(derivarIdentidadeAtor(ana), async () => {
      await service.autorizarAluno(ana, sala);
      return obterContextoConsumo();
    });

    expect(ctxAluno.tipoAtor).toBe('aluno');
    expect(ctxAluno.atorUid).toMatch(/^alu_[a-f0-9]{20}$/);
    expect(ctxAluno.responsavelUid).toBe('prof_resp');
    expect(obterContextoConsumo().responsavelUid).toBeNull();
  });

  it('C2: rejeita data impossível, extremo isolado >7 dias e converte DST Pacífico corretamente', async () => {
    const filtros = [];
    const gw = new GoogleConsumoGateway({
      projectId: 'rotinadocente-test',
      getAccessToken: async () => 'tok',
      fetcher: async (_url, req) => {
        filtros.push(JSON.parse(req.body).filter);
        return { ok: true, json: async () => ({ entries: [] }) };
      },
      agora: () => new Date('2026-12-01T15:00:00Z'),
    });

    await expect(gw.modulos(undefined, { dataInicio: '2020-01-01' })).rejects.toMatchObject({ status: 422 });
    await expect(gw.modulos(undefined, { dataInicio: '2026-99-99' })).rejects.toMatchObject({ status: 422 });
    await expect(gw.modulos(undefined, { dataInicio: '2026-02-30' })).rejects.toMatchObject({ status: 422 });
    await expect(gw.modulos(undefined, { dataInicio: '2026-12-02', dataFim: '2026-12-01' })).rejects.toMatchObject({ status: 422 });

    // Dia de transição DST no Pacífico (2026-11-01: PDT -> PST, 25h; início 07:00Z, fim 07:59:59.999Z do dia 02)
    await gw.modulos(undefined, { dataInicio: '2026-11-01', dataFim: '2026-11-01' });
    expect(filtros.at(-1)).toContain('2026-11-01T07:00:00.000Z');
    expect(filtros.at(-1)).toContain('2026-11-02T07:59:59.999Z');
  });
});
