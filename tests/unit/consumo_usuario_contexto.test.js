// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  IDENTIDADE_NAO_ATRIBUIDA,
  derivarIdentidadeAtor,
  executarComContextoConsumo,
  gerarAtorOpacoAluno,
  obterContextoConsumo,
} from '@/infraestrutura/consumo/contextoServidor';

describe('Consumo por usuário — isolamento de contexto por requisição', () => {
  it('isola duas requisições concorrentes, callbacks assíncronos e fallback sem contexto', async () => {
    expect(obterContextoConsumo()).toEqual(IDENTIDADE_NAO_ATRIBUIDA);

    const p1 = executarComContextoConsumo(
      derivarIdentidadeAtor({ tipo: 'professor', uid: 'prof_A' }),
      async () => {
        await new Promise((r) => setTimeout(r, 15));
        return obterContextoConsumo();
      },
    );
    const p2 = executarComContextoConsumo(
      derivarIdentidadeAtor({ tipo: 'professor', uid: 'prof_B' }),
      async () => {
        await new Promise((r) => setTimeout(r, 5));
        return obterContextoConsumo();
      },
    );

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.atorUid).toBe('prof_A');
    expect(r2.atorUid).toBe('prof_B');
    // Requisição seguinte sem identidade não herda a anterior
    expect(obterContextoConsumo()).toEqual(IDENTIDADE_NAO_ATRIBUIDA);
  });

  it('atribui identificador opaco irreversível ao aluno e separa ator de responsável sem expor loginKey/PII', () => {
    const loginKey = 'f'.repeat(64);
    const id = derivarIdentidadeAtor({ tipo: 'aluno', loginKey, professorUid: 'prof_1' });
    expect(id.atorUid).toBe(gerarAtorOpacoAluno(loginKey));
    expect(id.atorUid).toMatch(/^alu_[a-f0-9]{20}$/);
    expect(id.atorUid).not.toContain(loginKey);
    expect(id.tipoAtor).toBe('aluno');
    expect(id.responsavelUid).toBe('prof_1');
    expect(id.origem).toBe('sessao_aluno');
  });
});
