import { expect, it } from 'vitest';
import { NovosEnviosService } from '@/aplicacao/envios/NovosEnviosService';
function ambiente() {
  const docs = new Map([['atividades/a', {
    professorId: 'p',
    turmaIds: ['t', 'u']
  }], ['aplicacoesFormularios/f', {
    ownerUid: 'p'
  }], ['aulaGamificadaSalas/J', {
    professorId: 'p',
    modoAplicacao: 'remota'
  }]]);
  const calls = [],
    writes = [];
  const store = {
    get: async p => docs.get(p),
    count: async (f, desde, corte) => {
      calls.push({
        f,
        desde,
        corte
      });
      return desde === null ? 7 : 2;
    },
    marcar: async (p, corte) => {
      const old = docs.get(p)?.corte || 0;
      if (corte > old) {
        docs.set(p, {
          corte
        });
        writes.push(p);
      }
    }
  };
  return {
    docs,
    calls,
    writes,
    s: new NovosEnviosService({
      store,
      agora: () => 1000
    })
  };
}
it('primeira leitura agrega sem escrever e não retorna conteúdo de alunos', async () => {
  const a = ambiente();
  const r = await a.s.executar('p', {
    acao: 'listar',
    recursos: [{
      tipo: 'atividade',
      id: 'a',
      turmaId: 't'
    }]
  });
  expect(r.itens[0]).toMatchObject({
    total: 7,
    novos: 7,
    corte: 1000
  });
  expect(a.writes).toEqual([]);
  expect(a.calls).toHaveLength(1);
  expect(JSON.stringify(r)).not.toContain('professorId');
});
it('visto monotônico com corte observado preserva chegadas posteriores e não regrava repetição', async () => {
  const a = ambiente(),
    recurso = {
      tipo: 'atividade',
      id: 'a',
      turmaId: 't'
    };
  await a.s.executar('p', {
    acao: 'visto',
    recurso,
    corte: 900
  });
  await a.s.executar('p', {
    acao: 'visto',
    recurso,
    corte: 800
  });
  expect(a.writes).toHaveLength(1);
  const r = await a.s.executar('p', {
    acao: 'listar',
    recursos: [recurso]
  });
  expect(r.itens[0].novos).toBe(2);
  expect(a.calls.at(-1)).toMatchObject({
    desde: 900,
    corte: 1000
  });
  const outra = await a.s.executar('p', {
    acao: 'listar',
    recursos: [{
      ...recurso,
      turmaId: 'u'
    }]
  });
  expect(outra.itens[0].novos).toBe(7);
});
it('autoriza cada recurso antes de agregar e representa falha como indisponível', async () => {
  const a = ambiente();
  const r = await a.s.executar('outro', {
    acao: 'listar',
    recursos: [{
      tipo: 'atividade',
      id: 'a'
    }]
  });
  expect(r.itens[0].estado).toBe('indisponivel');
  expect(a.calls).toHaveLength(0);
  await expect(a.s.executar('outro', {
    acao: 'visto',
    recurso: {
      tipo: 'atividade',
      id: 'a'
    },
    corte: 900
  })).rejects.toThrow();
  expect(a.writes).toEqual([]);
});
it('fontes de formulário e jogo remoto usam campo imutável de envio/conclusão', async () => {
  const a = ambiente();
  await a.s.executar('p', {
    acao: 'listar',
    recursos: [{
      tipo: 'formulario',
      id: 'f'
    }, {
      tipo: 'jogo',
      id: 'J'
    }]
  });
  expect(a.calls.map(c => c.f.campo)).toEqual(['enviadoEmMs', 'concluidaEmMs']);
});
it('jogo ao vivo usa último recibo e não data da revisão', async () => {
  const a = ambiente();
  a.docs.get('aulaGamificadaSalas/J').modoAplicacao = 'ao_vivo';
  await a.s.executar('p', {
    acao: 'listar',
    recursos: [{
      tipo: 'jogo',
      id: 'J'
    }]
  });
  expect(a.calls[0].f.campo).toBe('ultimoRecibo.recebidoEmMs');
});
it.each([{
  acao: 'listar',
  recursos: Array.from({
    length: 41
  }, (_, i) => ({
    tipo: 'atividade',
    id: String(i)
  }))
}, {
  acao: 'visto',
  recurso: {
    tipo: 'atividade',
    id: 'a'
  },
  corte: 1001
}, {
  acao: 'listar',
  recursos: [{
    tipo: 'atividade',
    id: '../a'
  }]
}])('pedido inválido não consulta fontes', async body => {
  const a = ambiente();
  await expect(a.s.executar('p', body)).rejects.toThrow();
  expect(a.calls).toHaveLength(0);
});
