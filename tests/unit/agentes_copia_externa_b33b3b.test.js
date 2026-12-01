import { describe, expect, it } from 'vitest';
import { calcularImpressaoDigitalSnapshot } from '@/dominio/ai/revisaoConteudoIA';
import { LIMITE_BYTES_CORPO_API, LIMITE_CARACTERES_MENSAGEM_API, LIMITE_MENSAGENS_API } from '@/dominio/agentes/ConversaAgente';
import {
  ESCOPO_REVISAO_AGENTES,
  VERSAO_REVISAO_AGENTES,
  atualizarMensagemCopiaAgentes,
  avaliarLimitesCopiaAgentes,
  construirPedidoExternoAgentesRevisado,
  criarRascunhoRevisaoAgentes,
  definirConfirmacaoAgentes,
  detectarAlertasCopiaAgentes,
  montarSnapshotCanonicoAgentes,
  validarDeclaracaoRevisaoAgentes,
} from '@/dominio/agentes/RevisaoConversaIA';

describe('IA-03 B3.3b3b — Domínio puro RevisaoConversaIA', () => {
  it('gera snapshot exato e digest sensível a agentId, role, content e ordem sem normalização silenciosa', () => {
    const msgs = [
      { role: 'user', content: '  Pergunta com espaços preservados  ' },
      { role: 'assistant', content: 'Resposta sobre Aluno João' },
    ];
    const snap = montarSnapshotCanonicoAgentes({ agentId: 'ensino-medio', messages: msgs });

    expect(snap).toEqual({
      versao: VERSAO_REVISAO_AGENTES,
      escopo: ESCOPO_REVISAO_AGENTES,
      agentId: 'ensino-medio',
      messages: msgs,
    });
    expect(VERSAO_REVISAO_AGENTES).toBe('ia-revisao-agentes-b3.3b3b-v1');
    expect(ESCOPO_REVISAO_AGENTES).toBe('agentes-conversa');

    const dBase = calcularImpressaoDigitalSnapshot(snap);
    const dOutroAgente = calcularImpressaoDigitalSnapshot({ ...snap, agentId: 'fundamental-2' });
    const dOutroRole = calcularImpressaoDigitalSnapshot({
      ...snap,
      messages: [
        { role: 'assistant', content: msgs[0].content },
        { role: 'user', content: msgs[1].content },
      ],
    });
    const dOutroTexto = calcularImpressaoDigitalSnapshot({
      ...snap,
      messages: [
        { role: 'user', content: 'Pergunta com espaços preservados' },
        msgs[1],
      ],
    });
    const dOutraOrdem = calcularImpressaoDigitalSnapshot({
      ...snap,
      messages: [msgs[1], msgs[0]],
    });

    expect(dBase).toMatch(/^[a-f0-9]{64}$/);
    expect(new Set([dBase, dOutroAgente, dOutroRole, dOutroTexto, dOutraOrdem]).size).toBe(5);
  });

  it('seleciona até 50 últimas mensagens antes da prévia, conta omitidas e mede envelope JSON em bytes UTF-8', () => {
    const historico = Array.from({ length: 55 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `Mensagem antiga ${i + 1}`,
    }));

    const rascunho = criarRascunhoRevisaoAgentes({
      agentId: 'ensino-medio',
      historicoBase: historico,
      novaMensagem: 'Pergunta atual 56 🚀',
      assinaturaOrigem: 'sig-1',
      nomeProvedor: 'Gemini',
    });

    expect(rascunho.mensagensOmitidas).toBe(6);
    expect(rascunho.copiaExterna).toHaveLength(LIMITE_MENSAGENS_API);
    expect(rascunho.copiaExterna[0].content).toBe('Mensagem antiga 7');
    expect(rascunho.copiaExterna[49]).toEqual({ role: 'user', content: 'Pergunta atual 56 🚀' });
    expect(rascunho.confirmado).toBe(false);
    expect(Object.isFrozen(rascunho)).toBe(true);

    // Originais permanecem intactos quando cópia é editada
    const editado = atualizarMensagemCopiaAgentes(rascunho, 0, 'Mensagem 7 desidentificada');
    expect(editado.copiaExterna[0].content).toBe('Mensagem 7 desidentificada');
    expect(rascunho.copiaExterna[0].content).toBe('Mensagem antiga 7');
    expect(historico[6].content).toBe('Mensagem antiga 7');

    // A edição sempre invalida confirmação prévia
    const confirmado = definirConfirmacaoAgentes(editado, true);
    expect(confirmado.confirmado).toBe(true);
    const reeditado = atualizarMensagemCopiaAgentes(confirmado, 49, 'Pergunta 56 limpa 🚀');
    expect(reeditado.confirmado).toBe(false);

    // Envelope JSON multibyte próximo a 256 KiB contabiliza bytes exatos da declaração + texto
    const blocoMultibyte = '😀'.repeat(7000); // 4 bytes UTF-8 por emoji -> 28000 bytes / 14000 code units
    const lote = Array.from({ length: 9 }, () => ({ role: 'user', content: blocoMultibyte }));
    const grande = criarRascunhoRevisaoAgentes({
      agentId: 'ensino-medio',
      historicoBase: lote,
      novaMensagem: 'Complemento final 😀😀😀😀',
    });
    const limites = avaliarLimitesCopiaAgentes(grande);
    expect(limites.bytesEnvelope).toBeGreaterThan(9 * 28000);
    // Com mais conteúdo excede 256 KiB sem truncamento silencioso
    const excedido = atualizarMensagemCopiaAgentes(grande, 0, `${blocoMultibyte}${'a'.repeat(12000)}`);
    const statusExcedido = avaliarLimitesCopiaAgentes(excedido);
    expect(statusExcedido.bytesEnvelope).toBeGreaterThan(LIMITE_BYTES_CORPO_API);
    expect(statusExcedido.ok).toBe(false);
    expect(() => definirConfirmacaoAgentes(excedido, true)).not.toThrow();
    expect(definirConfirmacaoAgentes(excedido, true).confirmado).toBe(false);
  });

  it('bloqueia confirmação para mensagem vazia, acima de 32000 chars ou sem marcação', () => {
    const rascunho = criarRascunhoRevisaoAgentes({
      agentId: 'fundamental-2',
      historicoBase: [{ role: 'assistant', content: 'Resposta assistente' }],
      novaMensagem: 'Pergunta original',
    });

    const vazio = atualizarMensagemCopiaAgentes(rascunho, 1, '   ');
    expect(avaliarLimitesCopiaAgentes(vazio).ok).toBe(false);
    expect(definirConfirmacaoAgentes(vazio, true).confirmado).toBe(false);

    const longa = atualizarMensagemCopiaAgentes(
      rascunho,
      0,
      'x'.repeat(LIMITE_CARACTERES_MENSAGEM_API + 1),
    );
    expect(avaliarLimitesCopiaAgentes(longa).ok).toBe(false);
    expect(definirConfirmacaoAgentes(longa, true).confirmado).toBe(false);

    expect(() => construirPedidoExternoAgentesRevisado(rascunho)).toThrow(/confirm/i);
  });

  it('valida declaração estrita no servidor (REQUIRED / INVALID / MISMATCH) e retorna projeção fechada', () => {
    let rascunho = criarRascunhoRevisaoAgentes({
      agentId: 'ensino-medio',
      historicoBase: [
        { role: 'user', content: 'Oi' },
        { role: 'assistant', content: 'Resposta com Aluno' },
      ],
      novaMensagem: 'Detalhe',
    });
    rascunho = atualizarMensagemCopiaAgentes(rascunho, 1, 'Resposta sem dados');
    rascunho = definirConfirmacaoAgentes(rascunho, true);
    const pedido = construirPedidoExternoAgentesRevisado(rascunho);

    expect(
      validarDeclaracaoRevisaoAgentes({ agentId: pedido.agentId, messages: pedido.messages }),
    ).toMatchObject({ ok: false, codigo: 'CONTENT_REVIEW_REQUIRED' });

    const invalidos = [
      { ...pedido, revisaoConteudo: 'texto' },
      { ...pedido, revisaoConteudo: { ...pedido.revisaoConteudo, versao: 'outra' } },
      { ...pedido, revisaoConteudo: { ...pedido.revisaoConteudo, escopo: 'redacao' } },
      { ...pedido, revisaoConteudo: { ...pedido.revisaoConteudo, confirmado: false } },
      { ...pedido, revisaoConteudo: { ...pedido.revisaoConteudo, impressaoDigital: 'abc' } },
    ];
    for (const caso of invalidos) {
      expect(validarDeclaracaoRevisaoAgentes(caso)).toMatchObject({
        ok: false,
        codigo: 'CONTENT_REVIEW_INVALID',
      });
    }

    const adulterados = [
      { ...pedido, agentId: 'fundamental-2' },
      { ...pedido, messages: [pedido.messages[0], { role: 'assistant', content: 'Adulterado' }, pedido.messages[2]] },
      { ...pedido, messages: [pedido.messages[1], pedido.messages[0], pedido.messages[2]] },
      { ...pedido, messages: [{ role: 'assistant', content: pedido.messages[0].content }, pedido.messages[1], pedido.messages[2]] },
    ];
    for (const caso of adulterados) {
      expect(validarDeclaracaoRevisaoAgentes(caso)).toMatchObject({
        ok: false,
        codigo: 'CONTENT_REVIEW_MISMATCH',
      });
    }

    // Rejeita campos extras nas mensagens
    expect(
      validarDeclaracaoRevisaoAgentes({
        ...pedido,
        messages: [{ role: 'user', content: 'Oi', extra: 'injecao' }],
      }).ok,
    ).toBe(false);

    const valido = validarDeclaracaoRevisaoAgentes({
      ...pedido,
      extraIgnorado: 'nao entra na projecao',
    });
    expect(valido.ok).toBe(true);
    expect(valido.garanteAnonimizacao).toBe(false);
    expect(valido.mensagensProjetadas).toEqual([
      { role: 'user', content: 'Oi' },
      { role: 'assistant', content: 'Resposta sem dados' },
      { role: 'user', content: 'Detalhe' },
    ]);
    expect(Object.keys(valido.mensagensProjetadas[0])).toEqual(['role', 'content']);
  });

  it('detecta alertas locais em O(n) sem backtracking exponencial em textos longos', () => {
    const inicio = performance.now();
    const alerts = detectarAlertasCopiaAgentes([
      { role: 'user', content: `${'A'.repeat(30000)} email teste@escola.test CPF 123.456.789-00` },
      { role: 'assistant', content: 'Aluno: Maria Silva' },
    ]);
    const duracao = performance.now() - inicio;
    expect(duracao).toBeLessThan(200);
    expect(alerts.length).toBeGreaterThanOrEqual(3);
  });
});
