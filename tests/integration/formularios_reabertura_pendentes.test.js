import { expect, it } from 'vitest';
import { cenarioReabertura } from '../fixtures/formulariosReabertura';
import { criarHandlerAplicacoes } from '@/infraestrutura/formularios/http';
it('reabre só selecionado, retoma rascunho e mantém respostas, notas e snapshot', async () => {
  const c = cenarioReabertura(),
    before = structuredClone([...c.docs]);
  await c.prof.reabrir(c.ator, 'ap', c.body);
  for (const [p, d] of before) if (!p.includes('/destinatarios/' + c.ids.a) && p !== 'aplicacoesFormularios/ap') expect(c.docs.get(p)).toEqual(d);
  expect(c.docs.get('aplicacoesFormularios/ap')).toMatchObject({
    estado: 'encerrada',
    prazoEmMs: 500,
    revisao: 2,
    calculoNota: {
      valorMaximo: 10
    }
  });
  const a = await c.aluno.obterFormulario({
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  }, 'ap');
  expect(a.aplicacao).toMatchObject({
    estadoEfetivo: 'aberta',
    prazoEmMs: 2000,
    reaberta: true,
    situacao: 'rascunho'
  });
  expect(a.rascunho.revisao).toBe(3);
  expect((await c.aluno.listarCards({
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  })).formularios[0]).toMatchObject({
    estadoEfetivo: 'aberta',
    prazoEmMs: 2000
  });
  await expect(c.aluno.salvarRascunho({
    tipo: 'aluno',
    loginKey: 'b'.repeat(64)
  }, 'ap', {
    versaoId: 'v',
    expectedRevision: 0,
    respostas: {
      p: 'B'
    }
  })).rejects.toMatchObject({
    status: 409
  });
  await c.aluno.salvarRascunho({
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  }, 'ap', {
    versaoId: 'v',
    expectedRevision: 3,
    respostas: {
      p: 'Continuação'
    }
  });
  await c.aluno.enviarResposta({
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  }, 'ap', {
    versaoId: 'v',
    requestId: 'env-a',
    respostas: {
      p: 'Final'
    }
  });
  await expect(c.aluno.enviarResposta({
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  }, 'ap', {
    versaoId: 'v',
    requestId: 'outra',
    respostas: {
      p: 'Outra'
    }
  })).rejects.toMatchObject({
    status: 409
  });
  expect(c.writes.some(p => p.startsWith('professores/'))).toBe(false);
});
it('replay idêntico após vencer não grava e payload alterado conflita', async () => {
  const c = cenarioReabertura();
  await c.prof.reabrir(c.ator, 'ap', c.body);
  const n = c.writes.length;
  c.setAgora(3000);
  expect(await c.prof.reabrir(c.ator, 'ap', c.body)).toMatchObject({
    replay: true
  });
  expect(c.writes.length).toBe(n);
  await expect(c.prof.reabrir(c.ator, 'ap', {
    ...c.body,
    prazoEmMs: 4000
  })).rejects.toMatchObject({
    status: 409
  });
});
it('já enviado e resposta legada sem marcador abortam sem gravação', async () => {
  for (const legado of [false, true]) {
    const c = cenarioReabertura();
    if (legado) c.docs.get('aplicacoesFormularios/ap/destinatarios/' + c.ids.c).enviadoEmMs = null;
    await expect(c.prof.reabrir(c.ator, 'ap', {
      ...c.body,
      destIds: [c.ids.a, c.ids.c]
    })).rejects.toMatchObject({
      status: 409
    });
    expect(c.writes).toEqual([]);
  }
});
it('outro dono é negado antes dos documentos de alunos', async () => {
  const c = cenarioReabertura();
  await expect(c.prof.reabrir({
    tipo: 'professor',
    uid: 'outro'
  }, 'ap', c.body)).rejects.toMatchObject({
    status: 403
  });
  expect(c.reads.every(p => !p.includes('/destinatarios/') && !p.includes('/respostas/'))).toBe(true);
  expect(c.writes).toEqual([]);
});
it.each(['revogado', 'matricula', 'versao', 'arquivada', 'duplicata'])('nega %s sem escrita', async caso => {
  const c = cenarioReabertura();
  if (caso === 'revogado') c.docs.get('aplicacoesFormularios/ap/destinatarios/' + c.ids.a).revogado = true;
  if (caso === 'matricula') c.docs.get('professores/prof/turmas/data').turmas[0].alunos = [];
  if (caso === 'versao') c.docs.get('aplicacoesFormularios/ap/destinatarios/' + c.ids.a).versaoId = 'outra';
  if (caso === 'arquivada') c.docs.get('aplicacoesFormularios/ap').estado = 'arquivada';
  if (caso === 'duplicata') c.docs.set('aplicacoesFormularios/outra', {
    ...c.docs.get('aplicacoesFormularios/ap'),
    id: 'outra',
    estado: 'aberta',
    prazoEmMs: 4000
  });
  await expect(c.prof.reabrir(c.ator, 'ap', c.body)).rejects.toMatchObject({
    status: expect.any(Number)
  });
  expect(c.writes).toEqual([]);
});
it('encerramento invalida exceções e outro grupo reaberto não consome primeiro', async () => {
  const c = cenarioReabertura();
  await c.prof.reabrir(c.ator, 'ap', c.body);
  await c.prof.reabrir(c.ator, 'ap', {
    ...c.body,
    expectedRevision: 2,
    requestId: 'b',
    destIds: [c.ids.b],
    prazoEmMs: 2500
  });
  expect((await c.aluno.obterFormulario({
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  }, 'ap')).aplicacao.estadoEfetivo).toBe('aberta');
  await c.prof.encerrar(c.ator, 'ap', {
    expectedRevision: 3,
    requestId: 'fechar'
  });
  for (const a of ['a', 'b']) expect((await c.aluno.obterFormulario({
    tipo: 'aluno',
    loginKey: a.repeat(64)
  }, 'ap')).aplicacao.estadoEfetivo).toBe('encerrada');
});
it.each([500, 1000, NaN, Infinity])('prazo inválido %s não escreve', async prazoEmMs => {
  const c = cenarioReabertura();
  await expect(c.prof.reabrir(c.ator, 'ap', {
    ...c.body,
    prazoEmMs
  })).rejects.toMatchObject({
    status: 422
  });
  expect(c.writes).toEqual([]);
});
it('HTTP protege origem, papel docente e corpo privado', async () => {
  const c = cenarioReabertura();
  let ator = c.ator;
  const h = criarHandlerAplicacoes({
    autenticar: async () => ator,
    service: c.prof
  });
  const req = origin => new Request('https://app.test/api/reabrir', {
    method: 'POST',
    headers: {
      origin,
      'content-type': 'application/json'
    },
    body: JSON.stringify(c.body)
  });
  expect((await h.reabrir(req('https://evil.test'), 'ap')).status).toBe(403);
  ator = {
    tipo: 'aluno'
  };
  expect((await h.reabrir(req('https://app.test'), 'ap')).status).toBe(403);
  ator = c.ator;
  const r = await h.reabrir(req('https://app.test'), 'ap');
  expect(r.status).toBe(200);
  expect(r.headers.get('cache-control')).toContain('no-store');
});
