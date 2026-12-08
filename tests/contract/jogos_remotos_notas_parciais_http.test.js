import { expect, it } from 'vitest';
import { criarHandlerAulaGamificada } from '@/infraestrutura/aula-gamificada/httpServidor';
import { cenarioParcial } from '../helpers/jogosRemotosParciais';

it('HTTP real permite prévia e confirmação parcial docente; nega aluno e seleção adulterada', async () => {
  const c = await cenarioParcial(); await c.concluir(0);
  const handler = criarHandlerAulaGamificada({ service: c.service, autenticar: async req => req.headers.get('authorization') === 'Bearer docente' ? c.professor : c.alunos[1] });
  const enviar = (body, token = 'docente') => handler(new Request(`http://localhost/api/aula-gamificada/salas/${c.sala.codigo}/avaliacao/sincronizar`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, origin: 'http://localhost', 'content-type': 'application/json' }, body: JSON.stringify(body),
  }), { params: Promise.resolve({ partes: ['salas', c.sala.codigo, 'avaliacao', 'sincronizar'] }) });
  const body = { parcial: true, dryRun: true, expectedRevision: (await c.relatorio()).revision, requestId: 'http_previa' };
  expect((await enviar(body, 'aluno')).status).toBe(403);
  const p = await enviar(body); expect(p.status).toBe(200); expect(p.headers.get('cache-control')).toBe('private, no-store');
  const { previa } = await p.json();
  const confirmacao = { parcial: true, expectedRevision: previa.salaRevision, previaId: previa.previaId, participanteIds: previa.participanteIds, diarioRevisionEsperada: previa.diarioRevision, requestId: 'http_confirmar' };
  expect((await enviar({ ...confirmacao, participanteIds: [] })).status).toBe(409);
  const resposta = await enviar(confirmacao); expect(resposta.status).toBe(200); expect((await resposta.json()).sincronizadas).toBe(1);
});
