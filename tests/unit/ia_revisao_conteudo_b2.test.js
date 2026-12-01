/**
 * Testes Unitários — IA-03 B2.1: DTO Puro de Revisão da Cópia Textual Externa,
 * Serialização Canônica, Impressão Digital Determinística e Invalidação (`revisaoConteudoIA`).
 */

import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import {
  VERSAO_CONTRATO_REVISAO_IA,
  serializarJsonCanonico,
  sha256HexUTF8,
  criarRascunhoRevisaoRedacao,
  criarRascunhoRevisaoAdaptacoes,
  atualizarCampoCopiaRevisao,
  atualizarOpcoesRevisao,
  definirConfirmacaoRevisao,
  contextoBasePermaneceCompativel,
  construirPedidoExternoRedacaoRevisado,
  construirPedidoExternoAdaptacoesRevisado,
  validarDeclaracaoRevisaoRedacao,
  validarDeclaracaoRevisaoAdaptacoes,
  detectarAlertasLocaisIdentificacao,
} from '@/dominio/ai/revisaoConteudoIA';

describe('IA-03 B2.1 — Domínio Puro de Revisão de Conteúdo Externo', () => {
  it('produz serialização canônica independente da ordem de chaves e hash SHA-256 UTF-8 compatível com node:crypto', () => {
    const a = { z: 1, a: { d: 'olá çãõ', b: [3, 2, { y: true, x: false }] } };
    const b = { a: { b: [3, 2, { x: false, y: true }], d: 'olá çãõ' }, z: 1 };

    const jsonA = serializarJsonCanonico(a);
    const jsonB = serializarJsonCanonico(b);
    expect(jsonA).toBe(jsonB);

    const digestPuro = sha256HexUTF8(jsonA);
    const digestNode = createHash('sha256').update(jsonA, 'utf8').digest('hex');
    expect(digestPuro).toBe(digestNode);
  });

  it('projeta rascunho de redação por lista fechada, inicia desmarcado, preserva fonte imutável e exclui identidade local do pedido externo', () => {
    const entradaOriginal = {
      contaId: 'uid-prof-1',
      turmaId: 'turma-3a',
      alunoId: 'aluno-99',
      bimestre: 2,
      nome: 'SENTINELA_NOME_MARIANA_COSTA',
      turmaNome: 'SENTINELA_TURMA_3EM_A',
      fonte: { nome: 'folha_manuscrita.jpg', tipo: 'image/jpeg' },
      texto: 'Redação escrita por SENTINELA_NOME_MARIANA_COSTA sobre saneamento básico.',
      tema: 'Saneamento básico e saúde pública',
      motivador: 'Texto I: Dados do Trata Brasil.',
      depth: 'deep',
      competencias: ['c3', 'c1'],
    };
    const copiaCongelada = structuredClone(entradaOriginal);

    let rascunho = criarRascunhoRevisaoRedacao(entradaOriginal);
    expect(rascunho.confirmado).toBe(false);
    expect(rascunho.escopo).toBe('redacao');
    expect(Object.keys(rascunho.copiaExterna).sort()).toEqual(['motivador', 'tema', 'texto']);
    expect(rascunho.opcoes).toEqual({
      depth: 'deep',
      competencias: ['c1', 'c3'],
    });

    // Não permite confirmar nem construir pedido externo enquanto desmarcado
    expect(() => construirPedidoExternoRedacaoRevisado(rascunho)).toThrow(/revisão/i);

    // Edição da cópia remove sentinela sem tocar na entrada original
    rascunho = definirConfirmacaoRevisao(rascunho, true);
    expect(rascunho.confirmado).toBe(true);

    rascunho = atualizarCampoCopiaRevisao(
      rascunho,
      'texto',
      'Redação dissertativa sobre saneamento básico.'
    );
    // Qualquer edição invalida confirmação
    expect(rascunho.confirmado).toBe(false);
    expect(entradaOriginal).toEqual(copiaCongelada);

    // Campos fora da lista fechada são ignorados
    const tentativaCampoAlheio = atualizarCampoCopiaRevisao(rascunho, 'studentName', 'Injetado');
    expect(tentativaCampoAlheio.copiaExterna.studentName).toBeUndefined();

    // Alteração de opção também invalida confirmação
    rascunho = definirConfirmacaoRevisao(rascunho, true);
    expect(rascunho.confirmado).toBe(true);
    rascunho = atualizarOpcoesRevisao(rascunho, { depth: 'analyzed', competencias: ['c5', 'c1'] });
    expect(rascunho.confirmado).toBe(false);
    expect(rascunho.opcoes).toEqual({ depth: 'analyzed', competencias: ['c1', 'c5'] });

    // Confirma novamente e constrói o pedido externo
    rascunho = definirConfirmacaoRevisao(rascunho, true);
    const pedido = construirPedidoExternoRedacaoRevisado(rascunho, {
      loginAluno: 'mariana1503',
    });

    const pedidoSerializado = JSON.stringify(pedido);
    expect(pedidoSerializado).not.toContain('SENTINELA_NOME_MARIANA_COSTA');
    expect(pedidoSerializado).not.toContain('SENTINELA_TURMA_3EM_A');
    expect(pedidoSerializado).not.toContain('aluno-99');
    expect(pedidoSerializado).not.toContain('turma-3a');
    expect(pedido.loginAluno).toBe('mariana1503');
    expect(pedido.revisaoConteudo).toEqual({
      versao: VERSAO_CONTRATO_REVISAO_IA,
      escopo: 'redacao',
      confirmado: true,
      impressaoDigital: expect.stringMatching(/^[a-f0-9]{64}$/),
    });

    // Verificador do servidor aceita snapshot íntegro e rejeita adulteração (confirmar A e enviar B)
    expect(validarDeclaracaoRevisaoRedacao(pedido).ok).toBe(true);
    expect(
      validarDeclaracaoRevisaoRedacao({
        ...pedido,
        text: 'Outro texto não revisado B',
      })
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_MISMATCH' });
    expect(
      validarDeclaracaoRevisaoRedacao({
        ...pedido,
        depth: 'basic',
      })
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_MISMATCH' });
  });

  it('projeta rascunho de adaptações com apoios funcionais B1 sem perfil clínico, isola campo do modo ativo e invalida em mudança de contexto', () => {
    const entradaAdaptacao = {
      contaId: 'uid-prof-2',
      alunoId: 'pei-44',
      turmaId: 'turma-7b',
      vinculoOrigem: 'pei',
      arquivoNome: 'lista_ciencias.pdf',
      versaoVisual: 2,
      modo: 'criar',
      conteudoBase: 'LIXO_RESIDUAL_MODO_ADAPTAR_NAO_REVISADO_SENTINELA',
      tema: 'Cadeias alimentares para SENTINELA_ALUNO_PEDRO',
      disciplina: 'Ciências',
      anoEscolar: '7º Ano',
      habilidadeBNCC: 'EF07CI07',
      quantidadeQuestoes: 3,
      tiposQuestoes: ['verdadeiro_falso', 'multipla_escolha'],
      aluno: {
        nome: 'SENTINELA_ALUNO_PEDRO',
        necessidades: ['tea', 'cegueira'],
        nivelSuporte: 3,
        hiperfoco: 'SENTINELA_HIPERFOCO_FOGUETES',
        observacoes: 'SENTINELA_LAUDO_NEURO_CID_F84',
      },
    };
    const snapshotOriginal = structuredClone(entradaAdaptacao);

    let rascunho = criarRascunhoRevisaoAdaptacoes(entradaAdaptacao);
    expect(rascunho.confirmado).toBe(false);
    // No modo 'criar', conteudoBase residual fica vazio na cópia externa
    expect(rascunho.copiaExterna.conteudoBase).toBe('');
    expect(rascunho.opcoes.acessoNaoVisual).toBe(true);

    // Prévia externa de apoios e opções não contém vocabulário clínico nem dados pessoais do PEI
    const previaExterna = JSON.stringify({
      copiaExterna: rascunho.copiaExterna,
      opcoes: rascunho.opcoes,
    });
    expect(previaExterna).not.toContain('LIXO_RESIDUAL_MODO_ADAPTAR_NAO_REVISADO_SENTINELA');
    expect(previaExterna).not.toContain('SENTINELA_HIPERFOCO_FOGUETES');
    expect(previaExterna).not.toContain('SENTINELA_LAUDO_NEURO_CID_F84');
    expect(previaExterna).not.toMatch(/\bTEA\b|cegueira/i);

    // Alerta local informativo detecta nome do aluno no tema, mas não bloqueia nem promete anonimização
    const alertasAntes = detectarAlertasLocaisIdentificacao(rascunho.copiaExterna, {
      nomeAluno: 'SENTINELA_ALUNO_PEDRO',
    });
    expect(alertasAntes.length).toBeGreaterThan(0);

    // Professor remove o nome da cópia externa; entrada original permanece intacta
    rascunho = atualizarCampoCopiaRevisao(rascunho, 'tema', 'Cadeias alimentares nos biomas brasileiros');
    rascunho = definirConfirmacaoRevisao(rascunho, true);
    expect(rascunho.confirmado).toBe(true);
    expect(entradaAdaptacao).toEqual(snapshotOriginal);

    // Detecção de mudança de conta, aluno/turma, arquivo ou modo para fechamento da prévia
    expect(contextoBasePermaneceCompativel(rascunho, entradaAdaptacao)).toBe(true);
    expect(
      contextoBasePermaneceCompativel(rascunho, { ...entradaAdaptacao, contaId: 'outra-conta' })
    ).toBe(false);
    expect(
      contextoBasePermaneceCompativel(rascunho, { ...entradaAdaptacao, alunoId: 'outro-aluno' })
    ).toBe(false);
    expect(
      contextoBasePermaneceCompativel(rascunho, { ...entradaAdaptacao, modo: 'adaptar' })
    ).toBe(false);
    expect(
      contextoBasePermaneceCompativel(rascunho, { ...entradaAdaptacao, arquivoNome: 'outro.pdf' })
    ).toBe(false);

    const pedido = construirPedidoExternoAdaptacoesRevisado(rascunho, {
      alunoLocal: {
        nome: entradaAdaptacao.aluno.nome,
        necessidades: entradaAdaptacao.aluno.necessidades,
      },
    });

    expect(pedido.conteudoBase).toBe('');
    expect(pedido.tema).toBe('Cadeias alimentares nos biomas brasileiros');
    expect(pedido.aluno).toEqual({
      nome: 'SENTINELA_ALUNO_PEDRO',
      necessidades: ['tea', 'cegueira'],
    });
    expect(pedido.aluno.hiperfoco).toBeUndefined();
    expect(pedido.aluno.observacoes).toBeUndefined();

    expect(validarDeclaracaoRevisaoAdaptacoes(pedido).ok).toBe(true);
    expect(
      validarDeclaracaoRevisaoAdaptacoes({
        ...pedido,
        aluno: { nome: 'SENTINELA_ALUNO_PEDRO', necessidades: ['dislexia'] },
      })
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_MISMATCH' });
  });

  it('comprova que a declaração verifica correspondência ao snapshot, e NÃO anonimato automático', () => {
    let rascunho = criarRascunhoRevisaoRedacao({
      contaId: 'uid-prof-1',
      nome: 'Carlos Eduardo',
      texto: 'Meu nome é Carlos Eduardo e estudo em Belém.',
      tema: 'Cidadania',
    });
    rascunho = definirConfirmacaoRevisao(rascunho, true);
    const pedido = construirPedidoExternoRedacaoRevisado(rascunho);
    const validacao = validarDeclaracaoRevisaoRedacao(pedido);

    expect(validacao.ok).toBe(true);
    expect(validacao.garanteAnonimizacao).toBe(false);
    expect(pedido.text).toContain('Carlos Eduardo');
  });
});
