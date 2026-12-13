import { expect, it } from 'vitest';
import { cenarioReabertura } from '../fixtures/formulariosReabertura';
it.each(['vazio', 'duplicado', 'invalido', 'revisao', 'aluno', 'ainda-aberta'])('rejeita %s sem gravação', async caso => {
  const c = cenarioReabertura();
  const body = {
    ...c.body
  };
  let ator = c.ator;
  if (caso === 'vazio') body.destIds = [];
  if (caso === 'duplicado') body.destIds = [c.ids.a, c.ids.a];
  if (caso === 'invalido') body.destIds = ['../fora'];
  if (caso === 'revisao') body.expectedRevision = 2;
  if (caso === 'aluno') ator = {
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  };
  if (caso === 'ainda-aberta') Object.assign(c.docs.get('aplicacoesFormularios/ap'), {
    estado: 'aberta',
    prazoEmMs: 1800
  });
  await expect(c.prof.reabrir(ator, 'ap', body)).rejects.toMatchObject({
    status: expect.any(Number)
  });
  expect(c.writes).toEqual([]);
});
it('prazo individual exato bloqueia rascunho/envio e mantém outro pendente fechado no Portal', async () => {
  const c = cenarioReabertura();
  await c.prof.reabrir(c.ator, 'ap', c.body);
  expect((await c.aluno.listarCards({
    tipo: 'aluno',
    loginKey: 'b'.repeat(64)
  })).formularios[0].estadoEfetivo).toBe('encerrada');
  c.setAgora(2000);
  for (const [method, body] of [['salvarRascunho', {
    versaoId: 'v',
    expectedRevision: 3,
    respostas: {
      p: 'Fora'
    }
  }], ['enviarResposta', {
    versaoId: 'v',
    requestId: 'fora',
    respostas: {
      p: 'Fora'
    }
  }]]) await expect(c.aluno[method]({
    tipo: 'aluno',
    loginKey: 'a'.repeat(64)
  }, 'ap', body)).rejects.toMatchObject({
    status: 409
  });
  expect(c.docs.get('aplicacoesFormularios/ap/rascunhos/' + c.ids.a).revisao).toBe(3);
});
it('resumo de acompanhamento e lista mostram reabertura sem mudar estado original', async () => {
  const c = cenarioReabertura();
  await c.prof.reabrir(c.ator, 'ap', c.body);
  const dto = await c.prof.obterAcompanhamento(c.ator, 'ap');
  expect(dto.aplicacao).toMatchObject({
    estadoEfetivo: 'encerrada',
    reaberturaAtiva: true,
    reaberturaAteEmMs: 2000
  });
  expect(dto.destinatarios.find(d => d.destId === c.ids.a).prazoReaberturaEmMs).toBe(2000);
  expect(dto.destinatarios.find(d => d.destId === c.ids.b).prazoReaberturaEmMs).toBeUndefined();
});
it('prazo que vence durante leituras transacionais aborta sem escrita', async () => {
  const c = cenarioReabertura();
  const ler = c.store.ler;
  c.store.ler = async (...args) => {
    const d = await ler(...args);
    if (String(args[0]).includes('/destinatarios/')) c.setAgora(2000);
    return d;
  };
  await expect(c.prof.reabrir(c.ator, 'ap', c.body)).rejects.toMatchObject({
    status: 422
  });
  expect(c.writes).toEqual([]);
});
