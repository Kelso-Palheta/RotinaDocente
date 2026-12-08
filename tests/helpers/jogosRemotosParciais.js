import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { LoteBStore } from './loteBStore';

export async function cenarioParcial() {
  const store = new LoteBStore();
  let seq = 0;
  const professor = { tipo: 'professor', uid: 'prof_parcial' };
  const service = new AulaGamificadaService({ store, agora: () => 10_000, gerarCodigo: () => 'PAR123', gerarId: () => `id_${++seq}` });
  const diarioPath = 'professores/prof_parcial/turmas/data';
  store.docs.set(diarioPath, { revision: 1, turmas: [{ id: 't1', nome: 'Turma sintética', anoLetivo: 2026,
    alunos: ['a1', 'a2', 'a3'].map((id, i) => ({ id, nome: ['Ana', 'Bruno', 'Carla'][i] })),
    bimestres: { 2: { atividades: [], notas: {} } } }] });
  for (const id of ['q1', 'q2']) store.docs.set(`aulaGamificadaDocentes/prof_parcial/questoes/${id}`, {
    id, professorId: professor.uid, tipo: 'multipla_escolha', status: 'revisada', revision: 1,
    disciplina: 'Matemática', anoEscolar: '1º ano', conteudo: 'Adição', dificuldade: 'medio', enunciado: '2 + 2?',
    alternativas: ['4', '5', '6', '7'].map((texto, i) => ({ id: 'ABCD'[i], texto })), respostaCorreta: 'A', explicacao: 'Soma.',
  });
  const { sala } = await service.criarSala(professor, { titulo: 'Jogo sintético', modalidade: 'quiz', finalidade: 'avaliativa',
    modoAplicacao: 'remota', prazoEmMs: 1_000_000, turmaIds: ['t1'], questaoIds: ['q1', 'q2'], tempoSegundos: 60,
    avaliacao: { tituloAtividade: 'Parcial', disciplina: 'Matemática', bimestre: '2', anoLetivo: '2026', valorMaximo: 10 }, requestId: 'criar_parcial' });
  const alunos = ['a1', 'a2', 'a3'].map(id => ({ tipo: 'aluno', loginKey: id, alunoId: id, turmaId: 't1', professorUid: professor.uid }));
  for (const aluno of alunos) store.docs.set(`alunoLogin/${aluno.loginKey}/vinculos/${professor.uid}`, { ...aluno, revogado: false });
  const responder = (i, rodada, alternativaId = 'A') => service.responder(alunos[i], sala.codigo, { rodada, resposta: { alternativaId }, requestId: `resp_${i}_${rodada}_${++seq}` });
  const avancar = (i, rodada) => service.avancarRemoto(alunos[i], sala.codigo, { rodada, requestId: `av_${i}_${rodada}_${++seq}` });
  const concluir = async (i, correta = true) => { await service.entrar(alunos[i], sala.codigo); for (const rodada of [1, 2]) { await responder(i, rodada, correta ? 'A' : 'B'); await avancar(i, rodada); } };
  const relatorio = () => service.relatorioSala(professor, sala.codigo);
  const previa = async (extra = {}) => service.sincronizarDiario(professor, sala.codigo, { parcial: true, dryRun: true, expectedRevision: (await relatorio()).revision, requestId: `prev_${++seq}`, ...extra });
  const confirmar = async (p, extra = {}) => service.sincronizarDiario(professor, sala.codigo, { parcial: true, expectedRevision: p.salaRevision, diarioRevisionEsperada: p.diarioRevision,
    previaId: p.previaId, participanteIds: p.participanteIds, requestId: `sync_${++seq}`, ...extra });
  return { service, store, professor, sala, alunos, diarioPath, responder, avancar, concluir, relatorio, previa, confirmar };
}
