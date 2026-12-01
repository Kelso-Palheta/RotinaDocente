import { describe, expect, it } from 'vitest';
import { criarEstadoRevisaoSimulado, definirConfirmacaoSimulado, extrairPayloadConfirmadoSimulado } from '@/dominio/diario/importacaoSimuladoLocal';

const turma = { id: 't1', alunos: [{ id: 'a1', nome: 'ANA LUCIA' }], bimestres: { '3': { config: { simuladoMaxLanca: 10 }, notas: {} } } };
function revisar(texto) {
  return criarEstadoRevisaoSimulado({ turma, bimestre: 3, arquivos: [{ nomeArquivo: 'ficticio.pdf', fonte: 'pdf_digital_local', textoOriginal: texto }] });
}

describe('Revisão independente B3.2b: estrutura tabular não pode mudar a origem da nota', () => {
  it.each(['ANA LUCIA;;8', 'ANA LUCIA| |8', 'ANA LUCIA\t\t8'])('bloqueia coluna vazia e valor de outra coluna em %s', texto => {
    const estado = definirConfirmacaoSimulado(revisar(texto), true);
    expect(extrairPayloadConfirmadoSimulado(estado, turma, 3)).toEqual([]);
  });
});
