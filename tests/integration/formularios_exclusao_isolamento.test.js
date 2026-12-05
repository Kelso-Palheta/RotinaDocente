import { it, expect, vi } from 'vitest';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
it('exclusão rejeita outra conta antes de consultar respostas e destinatários', async () => {
  const store = {
    doc: (p) => p,
    ler: async () => ({ ownerUid: 'dono', revisao: 1 }),
    listarDestinatariosAplicacao: vi.fn(),
    listarRespostasAplicacao: vi.fn(async () => ({ itens: [{}] })),
  };
  const s = new AplicacoesService({ store });
  await expect(
    s.excluir({ tipo: 'professor', uid: 'intruso' }, 'ap', {
      expectedRevision: 1,
    }),
  ).rejects.toMatchObject({ status: 403 });
  expect(store.listarDestinatariosAplicacao).not.toHaveBeenCalled();
  expect(store.listarRespostasAplicacao).not.toHaveBeenCalled();
});
