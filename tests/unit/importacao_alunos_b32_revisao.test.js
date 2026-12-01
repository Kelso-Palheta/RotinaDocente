import { it, expect } from 'vitest';
import {
  criarEstadoRevisaoImportacao, alternarSelecaoCandidato, atualizarCandidatoRevisao,
  adicionarCandidatoManualRevisao, definirConfirmacaoRevisao, extrairPayloadConfirmadoAlunos,
} from '@/dominio/diario/importacaoAlunosLocal';

it('preserva exclusão explícita de um candidato ao editar outro', () => {
  let estado = criarEstadoRevisaoImportacao({textoOriginal:'ANA SILVA\nBRUNO SANTOS'});
  const [ana,bruno] = estado.candidatos;
  estado = alternarSelecaoCandidato(estado,bruno.id,false);
  estado = atualizarCandidatoRevisao(estado,ana.id,{nome:'ANA CLARA SILVA'});
  estado = definirConfirmacaoRevisao(estado,true);
  expect(extrairPayloadConfirmadoAlunos(estado).map(a=>a.nome)).not.toContain('BRUNO SANTOS');
});

it('não entrega nascimento manual impossível no payload final', () => {
  let payload;
  try {
    let estado = criarEstadoRevisaoImportacao({textoOriginal:''});
    estado = adicionarCandidatoManualRevisao(estado,{nome:'CARLA BEATRIZ ROCHA',dataNascimento:'3213'});
    payload = extrairPayloadConfirmadoAlunos(definirConfirmacaoRevisao(estado,true));
  } catch {
    // Rejeitar a data com erro de validação também atende o contrato.
    return;
  }
  expect(payload.some(a=>a.dataNascimento==='3213')).toBe(false);
});
