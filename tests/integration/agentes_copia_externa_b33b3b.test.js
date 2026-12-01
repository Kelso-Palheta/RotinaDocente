import { afterEach, describe, expect, it, vi } from 'vitest';

const verificarTokenDocente = async (token, checkRevoked) => {
  if (token === 'token-docente-teste' && checkRevoked === true) {
    return { uid: 'prof-agentes-b33b3b', email: 'prof@escola.test' };
  }
  throw new Error('INVALID_TOKEN');
};
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: verificarTokenDocente }) }));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({ verifyIdToken: verificarTokenDocente }),
}));

import { POST } from '../../frontend/src/app/api/agentes/route';
import {
  atualizarMensagemCopiaAgentes,
  construirPedidoExternoAgentesRevisado,
  criarRascunhoRevisaoAgentes,
  definirConfirmacaoAgentes,
} from '@/dominio/agentes/RevisaoConversaIA';

function montarPayloadValido(agentId = 'ensino-medio') {
  let rascunho = criarRascunhoRevisaoAgentes({
    agentId,
    historicoBase: [
      { role: 'user', content: 'Aluno Pedro Henrique fez a prova' },
      { role: 'assistant', content: 'Considere revisar frações com Pedro.' },
    ],
    novaMensagem: 'Monte plano curto',
  });
  rascunho = atualizarMensagemCopiaAgentes(rascunho, 0, 'Estudante A fez a prova');
  rascunho = atualizarMensagemCopiaAgentes(rascunho, 1, 'Considere revisar frações.');
  rascunho = definirConfirmacaoAgentes(rascunho, true);
  return construirPedidoExternoAgentesRevisado(rascunho);
}

function requisicao(body, overridesHeaders = {}) {
  return new Request('http://localhost/api/agentes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      origin: 'http://localhost',
      authorization: 'Bearer token-docente-teste',
      'x-user-ai-provider': 'openai',
      'x-user-ai-key': 'sk-sentinela-agentes-123',
      'x-user-ai-model': 'gpt-4o-mini',
      ...overridesHeaders,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('IA-03 B3.3b3b — Integração HTTP POST /api/agentes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('recusa ausência, invalidade ou adulteração de revisão antes de chamar provedor, com headers privados', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const base = montarPayloadValido();

    // 1) Ausência de revisão => CONTENT_REVIEW_REQUIRED
    const resAusente = await POST(
      requisicao({ agentId: base.agentId, messages: base.messages }),
    );
    expect(resAusente.status).toBe(400);
    expect(resAusente.headers.get('cache-control')).toContain('no-store');
    expect(resAusente.headers.get('x-content-type-options')).toBe('nosniff');
    expect((await resAusente.json()).error).toBe('CONTENT_REVIEW_REQUIRED');

    // 2) Declaração inválida => CONTENT_REVIEW_INVALID
    const invalidos = [
      { ...base, revisaoConteudo: 'nao-objeto' },
      { ...base, revisaoConteudo: { ...base.revisaoConteudo, versao: 'v0' } },
      { ...base, revisaoConteudo: { ...base.revisaoConteudo, escopo: 'outro' } },
      { ...base, revisaoConteudo: { ...base.revisaoConteudo, confirmado: false } },
      { ...base, revisaoConteudo: { ...base.revisaoConteudo, impressaoDigital: 'invalido' } },
    ];
    for (const inv of invalidos) {
      const resInv = await POST(requisicao(inv));
      expect(resInv.status).toBe(400);
      expect((await resInv.json()).error).toBe('CONTENT_REVIEW_INVALID');
    }

    // 3) Digest divergente => CONTENT_REVIEW_MISMATCH
    const adulterados = [
      { ...base, agentId: 'fundamental-2' },
      {
        ...base,
        messages: [
          base.messages[0],
          { role: 'assistant', content: 'Resposta adulterada após confirmação' },
          base.messages[2],
        ],
      },
      {
        ...base,
        messages: [base.messages[1], base.messages[0], base.messages[2]],
      },
      {
        ...base,
        messages: [
          { role: 'assistant', content: base.messages[0].content },
          base.messages[1],
          base.messages[2],
        ],
      },
    ];
    for (const adv of adulterados) {
      const resAdv = await POST(requisicao(adv));
      expect(resAdv.status).toBe(400);
      expect((await resAdv.json()).error).toBe('CONTENT_REVIEW_MISMATCH');
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('preserva erros anteriores (401, AI_KEY_REQUIRED, 413, JSON, INVALID_AGENT, INVALID_MESSAGES)', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const semAuth = await POST(
      requisicao(montarPayloadValido(), { authorization: '' }),
    );
    expect(semAuth.status).toBe(401);

    const semChave = await POST(
      requisicao(montarPayloadValido(), { 'x-user-ai-key': '' }),
    );
    expect(semChave.status).toBe(400);
    expect((await semChave.json()).error).toBe('AI_KEY_REQUIRED');

    const grande = await POST(requisicao('x'.repeat(262_145)));
    expect(grande.status).toBe(413);
    expect((await grande.json()).error).toBe('PAYLOAD_TOO_LARGE');

    const jsonRuim = await POST(requisicao('{'));
    expect(jsonRuim.status).toBe(400);
    expect((await jsonRuim.json()).error).toBe('INVALID_JSON');

    const agenteRuim = await POST(requisicao({ agentId: 'inexistente', messages: [] }));
    expect(agenteRuim.status).toBe(400);
    expect((await agenteRuim.json()).error).toBe('INVALID_AGENT');

    const msgRuim = await POST(
      requisicao({
        agentId: 'ensino-medio',
        messages: [{ role: 'user', content: 'Oi', extra: 'nao-permitido' }],
      }),
    );
    expect(msgRuim.status).toBe(400);
    expect((await msgRuim.json()).error).toBe('INVALID_MESSAGES');

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('com declaração válida encaminha ao provedor somente SYSTEM_PROMPT e mensagens revisadas projetadas', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ choices: [{ message: { content: 'Proposta EM13LP01' }, finish_reason: 'stop' }] }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const payload = {
      ...montarPayloadValido('ensino-medio'),
      conta: 'firebase:nao-deve-ir',
      storageKey: 'agente_history_v2:nao-deve-ir',
    };

    const res = await POST(requisicao(payload));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect((await res.json()).choices[0].message.content).toBe('Proposta EM13LP01');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const corpoProvedor = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(corpoProvedor.temperature).toBe(0.7);
    expect(corpoProvedor.max_tokens).toBe(4000);
    expect(corpoProvedor.messages[0]).toMatchObject({ role: 'system' });
    expect(corpoProvedor.messages[0].content).toContain('Agente EM');
    expect(corpoProvedor.messages.slice(1)).toEqual([
      { role: 'user', content: 'Estudante A fez a prova' },
      { role: 'assistant', content: 'Considere revisar frações.' },
      { role: 'user', content: 'Monte plano curto' },
    ]);

    const textoProvedor = JSON.stringify(corpoProvedor);
    expect(textoProvedor).not.toContain('Pedro Henrique');
    expect(textoProvedor).not.toContain('revisaoConteudo');
    expect(textoProvedor).not.toContain('impressaoDigital');
    expect(textoProvedor).not.toContain('nao-deve-ir');
    expect(textoProvedor).not.toContain('sk-sentinela-agentes-123');
  });
});
