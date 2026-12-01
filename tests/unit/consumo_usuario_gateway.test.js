// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { GoogleConsumoGateway } from '@/infraestrutura/consumo/GoogleConsumoGateway';

describe('Consumo por usuário — gateway Logging e validação de filtros', () => {
  it('agrega porUsuario, preserva legadoNaoAtribuido, informa cobertura e rejeita filtro inválido', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        entries: [
          { jsonPayload: { modulo: 'jogos', leituras: 10 } }, // legado sem atorUid
          { jsonPayload: { modulo: 'jogos', atorUid: 'prof1', tipoAtor: 'professor', responsavelUid: 'prof1', origem: 'sessao_firebase', leituras: 5, gravacoes: 1 } },
          { jsonPayload: { modulo: 'jogos', atorUid: 'alu_123', tipoAtor: 'aluno', responsavelUid: 'prof1', origem: 'sessao_aluno', leituras: 6 } },
        ],
      }),
    }));

    const gw = new GoogleConsumoGateway({
      projectId: 'rotinadocente-test',
      getAccessToken: async () => 'tok',
      fetcher,
    });

    const res = await gw.modulos(undefined, { uid: 'prof1', modulo: 'jogos' });
    expect(res.legadoNaoAtribuido).toBe(1);
    expect(res.cobertura.inicioIdentidade).toBe('2026-12-01');
    expect(res.porUsuario).toHaveLength(3);
    expect(res.itens[0].leituras).toBe(21);

    await expect(gw.modulos(undefined, { uid: 'bad"injection' })).rejects.toMatchObject({ status: 422 });
    await expect(gw.modulos(undefined, { dataInicio: '2026-12-01', dataFim: '2026-12-20' })).rejects.toMatchObject({ status: 422 });
  });

  it('gravarEventos aplica whitelist estrita e remove PII', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    const gw = new GoogleConsumoGateway({
      projectId: 'rotinadocente-test',
      getAccessToken: async () => 'tok',
      fetcher,
    });

    await gw.gravarEventos([
      {
        id: 'ev1',
        timestamp: '2026-12-01T12:00:00Z',
        modulo: 'jogos',
        atorUid: 'prof1',
        tipoAtor: 'professor',
        nome: 'Nome Proibido',
        email: 'proibido@teste.com',
        loginKey: 'segredo',
        leituras: 4,
      },
    ]);

    const sent = JSON.parse(fetcher.mock.calls[0][1].body);
    const payload = sent.entries[0].jsonPayload;
    expect(payload).toEqual({ modulo: 'jogos', atorUid: 'prof1', tipoAtor: 'professor', leituras: 4 });
    expect(payload.nome).toBeUndefined();
    expect(payload.email).toBeUndefined();
    expect(payload.loginKey).toBeUndefined();
  });
});
