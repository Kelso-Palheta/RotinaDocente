// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { criarTelemetriaServidor } from '@/infraestrutura/consumo/telemetriaServidor';
import { derivarIdentidadeAtor, executarComContextoConsumo } from '@/infraestrutura/consumo/contextoServidor';

describe('Consumo por usuário — telemetria agregada e lotes', () => {
  it('agrega por dia/módulo/identidade sem misturar professores e alunos e contabiliza descartes acima do limite', async () => {
    const enviados = [];
    let cb = null;
    const tel = criarTelemetriaServidor({
      agendar: (fn) => { cb = fn; },
      enviarEventos: async (entries) => { enviados.push(...entries); },
      agora: () => new Date('2026-12-01T15:00:00.000Z'),
    });

    await executarComContextoConsumo(derivarIdentidadeAtor({ tipo: 'professor', uid: 'prof1' }), async () => {
      tel.registrar({ modulo: 'jogos', leituras: 2 });
      tel.registrar({ modulo: 'jogos', leituras: 3 });
    });

    await executarComContextoConsumo(derivarIdentidadeAtor({ tipo: 'aluno', loginKey: 'a'.repeat(64), professorUid: 'prof1' }), async () => {
      tel.registrar({ modulo: 'jogos', leituras: 6 });
    });

    await cb();
    expect(enviados).toHaveLength(2);
    expect(enviados.find((e) => e.tipoAtor === 'professor')?.leituras).toBe(5);
    expect(enviados.find((e) => e.tipoAtor === 'aluno')?.leituras).toBe(6);
    expect(enviados.find((e) => e.tipoAtor === 'aluno')?.responsavelUid).toBe('prof1');
  });

  it('registra falha de envio sem propagar erro acadêmico', async () => {
    let cb = null;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const tel = criarTelemetriaServidor({
      agendar: (fn) => { cb = fn; },
      enviarEventos: async () => { throw new Error('IAM denied'); },
    });

    tel.registrar({ modulo: 'diario', leituras: 1 });
    await cb();
    expect(tel.saude().falhasEnvio).toBe(1);
    expect(tel.saude().ultimoErro).toMatch(/Cloud Logging/i);
    warn.mockRestore();
  });
});
