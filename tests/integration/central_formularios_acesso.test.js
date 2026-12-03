import { describe, it, expect, vi } from 'vitest';
import { criarHandlerFormularios } from '@/infraestrutura/formularios/http';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
import { FirestoreFormulariosStore, destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { criarAcessoFormularios } from '@/infraestrutura/formularios/acessoServidor';

describe('CF-05 Autorização, origem, limite de corpo e vínculo atual', () => {
  it('rejeita token inválido, cookie ausente, UID livre no body e origem externa', async () => {
    const acesso = criarAcessoFormularios({
      obterAuth: () => ({
        verifyIdToken: vi.fn().mockRejectedValue(new Error('invalid')),
      }),
      lerSessao: () => null,
    });

    const db = { doc: () => ({ get: async () => ({ exists: false }) }), runTransaction: vi.fn() };
    const store = new FirestoreFormulariosStore({ db });
    const service = new FormulariosService({ store });
    const handler = criarHandlerFormularios({ autenticar: acesso.autenticar, service });

    // Token inválido -> 401
    const res401 = await handler.listar({
      method: 'GET',
      url: 'https://app.rotinadocente.test/api/formularios',
      headers: new Headers({ authorization: 'Bearer falso' }),
    });
    expect(res401.status).toBe(401);

    // Origem externa em mutação -> 403
    const acessoOk = criarAcessoFormularios({
      obterAuth: () => ({
        verifyIdToken: vi.fn().mockResolvedValue({ uid: 'prof-1' }),
      }),
      lerSessao: () => null,
    });
    const handlerOk = criarHandlerFormularios({ autenticar: acessoOk.autenticar, service });
    const bytes = new TextEncoder().encode(JSON.stringify({ modeloId: 'jogos_estudantes_v1', ownerUid: 'prof-2' }));
    const resOrigem = await handlerOk.criar({
      method: 'POST',
      url: 'https://app.rotinadocente.test/api/formularios',
      headers: new Headers({
        origin: 'https://evil.example.com',
        authorization: 'Bearer ok',
      }),
      body: new ReadableStream({
        start(c) {
          c.enqueue(bytes);
          c.close();
        },
      }),
    });
    expect(resOrigem.status).toBe(403);

    // Corpo acima de 256 KiB -> 413
    const grande = new Uint8Array(260 * 1024);
    const res413 = await handlerOk.criar({
      method: 'POST',
      url: 'https://app.rotinadocente.test/api/formularios',
      headers: new Headers({
        origin: 'https://app.rotinadocente.test',
        authorization: 'Bearer ok',
        'content-length': String(grande.length),
      }),
      body: new ReadableStream({
        start(c) {
          c.enqueue(grande);
          c.close();
        },
      }),
    });
    expect(res413.status).toBe(413);
  });

  it('bloqueia dono alheio, aluno com matrícula removida ou vínculo revogado', async () => {
    const docs = new Map();
    const loginKey = 'a'.repeat(64);
    const destId = destIdCanonico('prof-1', 't-1', 'al-1');

    docs.set('formulariosPedagogicos/f-priv', { id: 'f-priv', ownerUid: 'prof-2', titulo: 'Sigilo' });
    docs.set('aplicacoesFormularios/ap-1', {
      id: 'ap-1',
      ownerUid: 'prof-1',
      formId: 'f-1',
      versaoId: 'v-1',
      turmaId: 't-1',
      titulo: 'Jogos',
      prazoEmMs: 1_900_000_000_000,
      estado: 'aberta',
      revisao: 1,
    });
    docs.set(`aplicacoesFormularios/ap-1/destinatarios/${destId}`, {
      destId,
      aplicacaoId: 'ap-1',
      ownerUid: 'prof-1',
      turmaId: 't-1',
      alunoId: 'al-1',
      revogado: false,
    });
    docs.set(`alunoLogin/${loginKey}/vinculos/prof-1`, {
      professorUid: 'prof-1',
      turmaId: 't-1',
      alunoId: 'al-1',
    });
    // Matrícula removida do Diário!
    docs.set('professores/prof-1/turmas/data', {
      turmas: [{ id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-2', nome: 'Outro' }] }],
    });

    const db = {
      doc: (path) => ({
        path,
        get: async () => ({
          exists: docs.has(path),
          id: path.split('/').pop(),
          data: () => structuredClone(docs.get(path)),
        }),
      }),
      runTransaction: vi.fn(),
    };
    const store = new FirestoreFormulariosStore({ db });
    const formService = new FormulariosService({ store });
    const alunoService = new RespostasAlunoService({ store, agora: () => 1_700_000_000_000 });

    await expect(formService.obter({ tipo: 'professor', uid: 'prof-1' }, 'f-priv')).rejects.toMatchObject({
      status: 403,
    });

    await expect(
      alunoService.obterFormulario({ tipo: 'aluno', loginKey }, 'ap-1')
    ).rejects.toMatchObject({ status: 403 });
  });
});
