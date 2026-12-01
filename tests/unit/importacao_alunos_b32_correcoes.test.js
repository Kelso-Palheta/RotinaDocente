import { describe, it, expect } from 'vitest';
import {
  criarEstadoRevisaoImportacao,
  alternarSelecaoCandidato,
  atualizarCandidatoRevisao,
  removerCandidatoRevisao,
  adicionarCandidatoManualRevisao,
  definirConfirmacaoRevisao,
  extrairPayloadConfirmadoAlunos,
  validarDataNascimentoDDMM,
} from '../../frontend/src/dominio/diario/importacaoAlunosLocal';

describe('IA-03 B3.2a — Correções P2: seleção explícita e validação ddMM', () => {
  it('preserva deseleção explícita ao editar, remover ou adicionar outro candidato e em recálculos consecutivos', () => {
    let estado = criarEstadoRevisaoImportacao({
      textoOriginal: 'ANA SILVA\nBRUNO SANTOS\nCARLA DIAS\nDIEGO FERREIRA',
      nomesExistentes: ['DIEGO FERREIRA'],
    });
    const [ana, bruno, carla, diego] = estado.candidatos;

    // Professor desmarca Bruno
    estado = alternarSelecaoCandidato(estado, bruno.id, false);
    expect(estado.candidatos.find((c) => c.id === bruno.id)?.selecionado).toBe(false);

    // 1. Editar Ana preserva deseleção de Bruno e invalida confirmação geral
    estado = definirConfirmacaoRevisao(estado, true);
    estado = atualizarCandidatoRevisao(estado, ana.id, { nome: 'ANA CLARA SILVA' });
    expect(estado.confirmado).toBe(false);
    expect(estado.candidatos.find((c) => c.id === bruno.id)?.selecionado).toBe(false);

    // 2. Remover Carla preserva deseleção de Bruno
    estado = definirConfirmacaoRevisao(estado, true);
    estado = removerCandidatoRevisao(estado, carla.id);
    expect(estado.confirmado).toBe(false);
    expect(estado.candidatos.find((c) => c.id === bruno.id)?.selecionado).toBe(false);

    // 3. Adicionar aluno manual preserva deseleção de Bruno
    estado = definirConfirmacaoRevisao(estado, true);
    estado = adicionarCandidatoManualRevisao(estado, {
      nome: 'ELENA MARTINS',
      dataNascimento: '1205',
    });
    expect(estado.confirmado).toBe(false);
    expect(estado.candidatos.find((c) => c.id === bruno.id)?.selecionado).toBe(false);

    // 4. Editar o próprio Bruno desmarcado não o reativa silenciosamente
    estado = atualizarCandidatoRevisao(estado, bruno.id, { nome: 'BRUNO LIMA SANTOS' });
    expect(estado.candidatos.find((c) => c.id === bruno.id)?.selecionado).toBe(false);

    // Já cadastrado Diego continua bloqueado
    expect(estado.candidatos.find((c) => c.id === diego.id)?.selecionado).toBe(false);

    estado = definirConfirmacaoRevisao(estado, true);
    const nomesPayload = extrairPayloadConfirmadoAlunos(estado).map((a) => a.nome);
    expect(nomesPayload).toEqual(['ANA CLARA SILVA', 'ELENA MARTINS']);
    expect(nomesPayload).not.toContain('BRUNO LIMA SANTOS');
    expect(nomesPayload).not.toContain('DIEGO FERREIRA');
  });

  it('rechecagem explícita persiste selecionado=true após novas edições e preserva deduplicação', () => {
    let estado = criarEstadoRevisaoImportacao({
      textoOriginal: 'ANA SILVA\nBRUNO SANTOS\nBRUNO SANTOS\nM. SOUZA',
    });
    const [ana, bruno1, bruno2, amb] = estado.candidatos;
    expect(bruno2.status).toBe('duplicado_no_arquivo');
    expect(bruno2.selecionado).toBe(false);
    expect(amb.status).toBe('ambiguo');
    expect(amb.selecionado).toBe(false);

    // Desmarca Bruno1, depois remarca explicitamente e edita Ana
    estado = alternarSelecaoCandidato(estado, bruno1.id, false);
    estado = alternarSelecaoCandidato(estado, bruno1.id, true);
    estado = alternarSelecaoCandidato(estado, amb.id, true);
    estado = atualizarCandidatoRevisao(estado, ana.id, { nome: 'ANA PAULA SILVA' });

    expect(estado.candidatos.find((c) => c.id === bruno1.id)?.selecionado).toBe(true);
    expect(estado.candidatos.find((c) => c.id === bruno2.id)?.selecionado).toBe(false);
    expect(estado.candidatos.find((c) => c.id === amb.id)?.selecionado).toBe(true);

    estado = definirConfirmacaoRevisao(estado, true);
    const nomes = extrairPayloadConfirmadoAlunos(estado).map((a) => a.nome);
    expect(nomes).toEqual(['ANA PAULA SILVA', 'BRUNO SANTOS', 'M. SOUZA']);
  });

  it('valida ddMM de calendário incluindo 2902 e rejeita datas impossíveis sem inventar valores', () => {
    // Válidas (incluindo 29/02 no contrato ddMM)
    expect(validarDataNascimentoDDMM('2902')).toBe('2902');
    expect(validarDataNascimentoDDMM('29/02')).toBe('2902');
    expect(validarDataNascimentoDDMM('0101')).toBe('0101');
    expect(validarDataNascimentoDDMM('3112')).toBe('3112');
    expect(validarDataNascimentoDDMM('15/03/2012')).toBe('1503');
    expect(validarDataNascimentoDDMM('07-04')).toBe('0704');

    // Impossíveis ou texto não-data
    for (const invalida of ['3213', '3002', '3102', '3104', '0005', '1500', '9999', '31/02/2012', '14 anos', '202400123']) {
      expect(validarDataNascimentoDDMM(invalida)).toBeNull();
    }
  });

  it('rejeita nascimento inválido em adicionar, editar e no payload final, permitindo remoção limpa', () => {
    let estado = criarEstadoRevisaoImportacao({ textoOriginal: 'CARLA BEATRIZ ROCHA 15/03/2012' });
    const carlaId = estado.candidatos[0].id;

    expect(() =>
      adicionarCandidatoManualRevisao(estado, {
        nome: 'LUCAS PEREIRA',
        dataNascimento: '3213',
      }),
    ).toThrow(/inválida/i);

    expect(() =>
      adicionarCandidatoManualRevisao(estado, {
        nome: 'LUCAS PEREIRA',
        dataNascimento: '3104',
      }),
    ).toThrow(/inválida/i);

    expect(() =>
      atualizarCandidatoRevisao(estado, carlaId, { dataNascimento: '3002' }),
    ).toThrow(/inválida/i);

    // Aceita 29/02 (2902) e permite limpar data
    estado = adicionarCandidatoManualRevisao(estado, {
      nome: 'LUCAS PEREIRA',
      dataNascimento: '2902',
    });
    estado = atualizarCandidatoRevisao(estado, carlaId, { dataNascimento: '' });
    estado = definirConfirmacaoRevisao(estado, true);
    expect(extrairPayloadConfirmadoAlunos(estado)).toEqual([
      { nome: 'CARLA BEATRIZ ROCHA' },
      { nome: 'LUCAS PEREIRA', dataNascimento: '2902' },
    ]);

    // Defesa em profundidade: payload rejeita se estado corrompido carregar ddMM impossível
    const corrompido = {
      ...estado,
      confirmado: true,
      candidatos: [{ id: 'x', nome: 'ALUNO X', dataNascimento: '3213', status: 'novo', selecionado: true }],
    };
    expect(() => extrairPayloadConfirmadoAlunos(corrompido)).toThrow(/inválida/i);
  });
});
