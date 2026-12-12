import fs from 'node:fs';
import { expect, it, vi, beforeEach } from 'vitest';
const m = vi.hoisted(() => ({
  auth: vi.fn(),
  executar: vi.fn()
}));
vi.mock('@/infraestrutura/formularios/acessoServidor', async original => ({
  ...(await original()),
  autenticarCentralFormularios: m.auth
}));
vi.mock('@/infraestrutura/envios/servidor', () => ({
  criarNovosEnvios: () => ({
    executar: m.executar
  })
}));
import { POST } from '@/app/api/envios/resumo/route';
const req = (origin = 'https://app.test') => new Request('https://app.test/api/envios/resumo', {
  method: 'POST',
  headers: {
    origin,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    acao: 'listar',
    recursos: [{
      tipo: 'atividade',
      id: 'a'
    }]
  })
});
beforeEach(() => {
  vi.clearAllMocks();
  m.auth.mockResolvedValue({
    tipo: 'professor',
    uid: 'p'
  });
  m.executar.mockResolvedValue({
    uid: 'p',
    itens: []
  });
});
it('somente professor autenticado consulta, com origem válida e sem cache compartilhado', async () => {
  m.auth.mockResolvedValueOnce({
    tipo: 'aluno',
    loginKey: 'cookie'
  });
  expect((await POST(req())).status).toBe(403);
  expect(m.executar).not.toHaveBeenCalled();
  expect((await POST(req('https://outro.test'))).status).toBe(403);
  const r = await POST(req());
  expect(r.status).toBe(200);
  expect(r.headers.get('Cache-Control')).toContain('no-store');
  expect(m.executar).toHaveBeenCalledWith('p', expect.any(Object));
});
it('índices incluem contagem temporal por atividade e recorte de turma', () => {
  const cfg = JSON.parse(fs.readFileSync(new URL('../../frontend/firestore.indexes.json', import.meta.url), 'utf8'));
  for (const fields of [['activityId', 'submittedAt'], ['activityId', 'turmaId', 'submittedAt']]) expect(cfg.indexes.some(i => i.collectionGroup === 'entregas' && i.queryScope === 'COLLECTION' && JSON.stringify(i.fields.map(f => f.fieldPath)) === JSON.stringify(fields))).toBe(true);
});
