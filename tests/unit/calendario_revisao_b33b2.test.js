import { describe, expect, it } from 'vitest';
import {
  VERSAO_REVISAO_CALENDARIO,
  ESCOPO_REVISAO_CALENDARIO,
  LIMITE_TEXTO_CALENDARIO,
  LIMITE_DISCIPLINA_CALENDARIO,
  montarSnapshotCanonicoCalendario,
  avaliarLimitesCopiaCalendario,
  criarRascunhoRevisaoCalendario,
  atualizarCampoCopiaCalendario,
  definirConfirmacaoCalendario,
  construirPedidoExternoCalendarioRevisado,
  validarDeclaracaoRevisaoCalendario,
  montarPromptCalendarioRevisado,
} from '@/dominio/calendario/revisaoImportacaoIA';
import { calcularImpressaoDigitalSnapshot } from '@/dominio/ai/revisaoConteudoIA';

describe('IA-03 B3.3b2 — domínio de revisão textual da importação do Calendário', () => {
  it('canoniza texto/disciplina/anoLetivo com defaults iguais e calcula digest compatível com servidor', () => {
    const snapNum = montarSnapshotCanonicoCalendario({
      text: '  Unidade 1: Frações e medidas  ',
      disciplina: '  ',
      anoLetivo: 2027,
    });
    const snapStr = montarSnapshotCanonicoCalendario({
      text: 'Unidade 1: Frações e medidas',
      disciplina: undefined,
      anoLetivo: '2027',
    });

    expect(snapNum).toEqual({
      versao: VERSAO_REVISAO_CALENDARIO,
      escopo: ESCOPO_REVISAO_CALENDARIO,
      campos: {
        text: 'Unidade 1: Frações e medidas',
        disciplina: 'Geral',
        anoLetivo: 2027,
      },
    });
    expect(snapStr).toEqual(snapNum);
    expect(calcularImpressaoDigitalSnapshot(snapStr)).toBe(calcularImpressaoDigitalSnapshot(snapNum));
  });

  it('recusa coerções inválidas de texto, disciplina e anoLetivo sem truncar silenciosamente', () => {
    // Texto inválido / longo
    expect(() => montarSnapshotCanonicoCalendario({ text: { foo: 1 }, disciplina: 'História', anoLetivo: 2026 })).toThrow();
    expect(() => montarSnapshotCanonicoCalendario({ text: ['a'], disciplina: 'História', anoLetivo: 2026 })).toThrow();
    expect(() => montarSnapshotCanonicoCalendario({ text: '   ', disciplina: 'História', anoLetivo: 2026 })).toThrow();
    expect(() =>
      montarSnapshotCanonicoCalendario({
        text: 'a'.repeat(LIMITE_TEXTO_CALENDARIO + 1),
        disciplina: 'História',
        anoLetivo: 2026,
      }),
    ).toThrow(/60\.?000/i);

    // Disciplina inválida / longa
    expect(() => montarSnapshotCanonicoCalendario({ text: 'Plano', disciplina: ['História'], anoLetivo: 2026 })).toThrow();
    expect(() =>
      montarSnapshotCanonicoCalendario({
        text: 'Plano',
        disciplina: 'd'.repeat(LIMITE_DISCIPLINA_CALENDARIO + 1),
        anoLetivo: 2026,
      }),
    ).toThrow(/200/);

    // Ano letivo sem coerção implícita (nem ano diferente)
    for (const anoRuim of [undefined, null, '', 26, '26', 20260, '20260', 2026.5, '2026.5', 'abcd', { a: 1 }, [2026], true]) {
      expect(() =>
        montarSnapshotCanonicoCalendario({ text: 'Plano', disciplina: 'História', anoLetivo: anoRuim }),
      ).toThrow();
    }
  });

  it('mantém rascunho congelado, confirmação desmarcada, edição sem mutar fonte e recorte manual em texto longo', () => {
    const fonteOriginal = {
      text: 'x'.repeat(LIMITE_TEXTO_CALENDARIO + 10),
      disciplina: 'História',
      anoLetivo: 2027,
    };

    const rascunho = criarRascunhoRevisaoCalendario({
      ...fonteOriginal,
      assinaturaContextoBase: 'ctx-t1-v1',
      versaoFonte: 1,
      possuiFonteArquivo: true,
    });

    expect(rascunho.confirmado).toBe(false);
    expect(rascunho.copiaExterna.text.length).toBe(LIMITE_TEXTO_CALENDARIO + 10);
    expect(Object.isFrozen(rascunho)).toBe(true);

    // Não permite confirmar texto acima de 60000
    const tentativaConfirmarLongo = definirConfirmacaoCalendario(rascunho, true);
    expect(tentativaConfirmarLongo.confirmado).toBe(false);
    expect(avaliarLimitesCopiaCalendario(rascunho).ok).toBe(false);
    expect(avaliarLimitesCopiaCalendario(rascunho).textoExcedido).toBe(true);

    // Recorte manual dentro do limite na cópia sem alterar fonteOriginal
    const recortado = atualizarCampoCopiaCalendario(rascunho, 'text', 'Capítulo 1: Egito Antigo');
    expect(fonteOriginal.text.length).toBe(LIMITE_TEXTO_CALENDARIO + 10);
    expect(recortado.confirmado).toBe(false);

    const confirmado = definirConfirmacaoCalendario(recortado, true);
    expect(confirmado.confirmado).toBe(true);

    // Qualquer edição subsequente de campo invalida confirmação e anoLetivo não é editável pelo usuário
    const editadoDisc = atualizarCampoCopiaCalendario(confirmado, 'disciplina', 'História Antiga');
    expect(editadoDisc.confirmado).toBe(false);
    const ignoraAno = atualizarCampoCopiaCalendario(editadoDisc, 'anoLetivo', 2099);
    expect(ignoraAno.copiaExterna.anoLetivo).toBe(2027);
  });

  it('projeta pedido externo excluindo identidade local e valida declaração no servidor', () => {
    const rascunho = definirConfirmacaoCalendario(
      criarRascunhoRevisaoCalendario({
        text: 'Unidade 1: Astronomia básica',
        disciplina: 'Ciências',
        anoLetivo: '2028',
        assinaturaContextoBase: 'ctx-1',
        versaoFonte: 2,
      }),
      true,
    );

    const pedido = construirPedidoExternoCalendarioRevisado(rascunho);
    expect(Object.keys(pedido).sort()).toEqual(['anoLetivo', 'disciplina', 'revisaoConteudo', 'text']);
    expect(pedido).toEqual({
      text: 'Unidade 1: Astronomia básica',
      disciplina: 'Ciências',
      anoLetivo: 2028,
      revisaoConteudo: {
        versao: VERSAO_REVISAO_CALENDARIO,
        escopo: ESCOPO_REVISAO_CALENDARIO,
        confirmado: true,
        impressaoDigital: expect.stringMatching(/^[a-f0-9]{64}$/),
      },
    });

    const ok = validarDeclaracaoRevisaoCalendario(pedido);
    expect(ok).toEqual({
      ok: true,
      garanteAnonimizacao: false,
      snapshot: {
        versao: VERSAO_REVISAO_CALENDARIO,
        escopo: ESCOPO_REVISAO_CALENDARIO,
        campos: {
          text: 'Unidade 1: Astronomia básica',
          disciplina: 'Ciências',
          anoLetivo: 2028,
        },
      },
    });

    const prompt = montarPromptCalendarioRevisado(ok.snapshot);
    expect(prompt).toContain('Disciplina Ciências - Ano 2028');
    expect(prompt).toContain('Unidade 1: Astronomia básica');
  });

  it('rejeita ausência, escopo/versão inválidos, falta de confirmação, digest malformado e adulteração', () => {
    const rascunho = definirConfirmacaoCalendario(
      criarRascunhoRevisaoCalendario({ text: 'Conteúdo revisado', disciplina: 'Artes', anoLetivo: 2027 }),
      true,
    );
    const valido = construirPedidoExternoCalendarioRevisado(rascunho);

    expect(validarDeclaracaoRevisaoCalendario({ text: 'Conteúdo', disciplina: 'Artes', anoLetivo: 2027 })).toMatchObject({
      ok: false,
      codigo: 'CONTENT_REVIEW_REQUIRED',
    });
    expect(
      validarDeclaracaoRevisaoCalendario({
        ...valido,
        revisaoConteudo: { ...valido.revisaoConteudo, versao: 'ia-revisao-b2.1-v1' },
      }),
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_INVALID_VERSION' });
    expect(
      validarDeclaracaoRevisaoCalendario({
        ...valido,
        revisaoConteudo: { ...valido.revisaoConteudo, escopo: 'redacao' },
      }),
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_INVALID_SCOPE' });
    expect(
      validarDeclaracaoRevisaoCalendario({
        ...valido,
        revisaoConteudo: { ...valido.revisaoConteudo, confirmado: false },
      }),
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_UNCONFIRMED' });
    expect(
      validarDeclaracaoRevisaoCalendario({
        ...valido,
        revisaoConteudo: { ...valido.revisaoConteudo, impressaoDigital: 'abc' },
      }),
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_INVALID_DIGEST' });
    expect(
      validarDeclaracaoRevisaoCalendario({
        ...valido,
        text: 'Conteúdo alterado sem confirmação',
      }),
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_MISMATCH' });
    expect(
      validarDeclaracaoRevisaoCalendario({
        ...valido,
        anoLetivo: 2028,
      }),
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_MISMATCH' });
  });
});
