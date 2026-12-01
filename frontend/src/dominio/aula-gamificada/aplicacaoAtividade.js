import { falha } from './comum';

/** Regras puras: aplicação individual por prazo e projeção da fase pessoal. */
export function validarAplicacao(config, agora) {
  const modoAplicacao = config.modoAplicacao ?? 'ao_vivo';
  if (!['ao_vivo', 'remota'].includes(modoAplicacao)) throw falha(422, 'Modo de aplicação inválido.');
  if (modoAplicacao === 'ao_vivo') return {
    modoAplicacao
  };
  if (config.finalidade !== 'avaliativa' || (config.formatoParticipacao ?? 'individual') !== 'individual' || ['equipes', 'tabuleiro'].includes(config.modalidade)) {
    throw falha(422, 'A aplicação remota exige avaliação individual. Equipes e Tabuleiro são conduzidos ao vivo.');
  }
  const prazoEmMs = config.prazoEmMs;
  if (!Number.isSafeInteger(prazoEmMs) || prazoEmMs <= agora || prazoEmMs > agora + 366 * 86400000) throw falha(422, 'Informe um prazo futuro de até um ano para a atividade remota.');
  return {
    modoAplicacao,
    prazoEmMs
  };
}
export function salaIndividual(sala, participante, agora) {
  const encerrada = sala.arquivada || sala.fase === 'encerrada' || agora >= sala.prazoEmMs || participante.concluidaEmMs != null;
  return {
    ...sala,
    fase: encerrada ? 'encerrada' : 'pergunta',
    rodada: participante.rodadaRemota || 1,
    revision: (sala.revision || 1) + (participante.revisionRemota || 0),
    encerraEmMs: sala.prazoEmMs,
    iniciadaEmMs: participante.entrouEmMs ?? agora,
    revelado: false,
    rodadasAbertas: sala.totalRodadas
  };
}
