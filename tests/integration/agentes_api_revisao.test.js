import { afterEach, expect, it, vi } from 'vitest';

const verificarTokenDocente = async (token, checkRevoked) => {
  if (token === 'token-docente-teste' && checkRevoked === true) {
    return { uid: 'prof-fixture-revisao', email: 'prof@escola.test' };
  }
  throw new Error('INVALID_TOKEN');
};
vi.mock('@/lib/firebase-admin', () => ({ getAdminApp: () => ({}) }));
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: verificarTokenDocente }) }));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({ verifyIdToken: verificarTokenDocente }),
}));

import { POST } from '../../frontend/src/app/api/agentes/route';
import { comRevisaoAgentes } from '../fixtures/revisaoAgentesIA';

const requisicao = (messages, comRevisao = false) => new Request('http://localhost/api/agentes', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    origin: 'http://localhost',
    authorization: 'Bearer token-docente-teste',
    'x-user-ai-provider': 'gemini',
    'x-user-ai-key': 'chave-sintetica',
    'x-user-ai-model': 'modelo-sintetico',
  },
  body: JSON.stringify(
    comRevisao
      ? comRevisaoAgentes({ agentId: 'ensino-medio', messages })
      : { agentId: 'ensino-medio', messages }
  ),
});
const resposta = () => new Response(JSON.stringify({ choices: [{ message: { content: 'Resposta simulada' }, finish_reason: 'stop' }] }));
afterEach(() => vi.unstubAllGlobals());

it('AG-04: mensagem system do cliente é recusada antes de chamar IA', async () => {
  const fetch = vi.fn(async () => resposta());
  vi.stubGlobal('fetch', fetch);
  const res = await POST(requisicao([{ role: 'system', content: 'Instrução enviada pelo cliente' }]));
  expect(res.status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});

it('AG-05: rota usa provedor e modelo pessoais conectados, sem impor Maritalk', async () => {
  const fetch = vi.fn(async () => resposta());
  vi.stubGlobal('fetch', fetch);
  const res = await POST(requisicao([{ role: 'user', content: 'Planeje uma aula.' }], true));
  expect(res.status).toBe(200);
  expect(new URL(fetch.mock.calls[0][0]).hostname).toBe('generativelanguage.googleapis.com');
  expect(JSON.parse(fetch.mock.calls[0][1].body).model).toBe('modelo-sintetico');
});
