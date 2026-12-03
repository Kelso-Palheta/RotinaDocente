import { describe, expect, it } from 'vitest';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import {
  derivarIdentidadeAtor,
  executarComContextoConsumo,
  obterContextoConsumo,
} from '@/infraestrutura/consumo/contextoServidor';

describe('Central de Avaliações R2 — Aceites C-R5 e C-R10', () => {
  it('C-R5 + C-R10: pagina múltiplos vínculos com empates e revogados sem duplicar e atribui consumo ao professor canônico', async () => {
    const loginKey = 'b'.repeat(64);
    const responsaveisObservados = [];
    const dest1 = destIdCanonico('prof-1', 't1', 'al1');
    const dest2 = destIdCanonico('prof-2', 't2', 'al1');

    const registros = [
      // 21 revogados do prof-1 com empates de publicadoEmMs
      ...Array.from({ length: 21 }, (_, i) => ({
        ownerUid: 'prof-1',
        aplicacaoId: `ap-rev-${String(21 - i).padStart(2, '0')}`,
        destId: dest1,
        revogado: true,
        enviadoEmMs: null,
        publicadoEmMs: 5000,
        cursor: Buffer.from(
          JSON.stringify({ publicadoEmMs: 5000, aplicacaoId: `ap-rev-${String(21 - i).padStart(2, '0')}` })
        ).toString('base64url'),
      })),
      // Ativa do prof-1
      {
        ownerUid: 'prof-1',
        aplicacaoId: 'ap-ativa-1',
        destId: dest1,
        revogado: false,
        enviadoEmMs: null,
        publicadoEmMs: 4000,
        cursor: Buffer.from(JSON.stringify({ publicadoEmMs: 4000, aplicacaoId: 'ap-ativa-1' })).toString('base64url'),
      },
      // Ativa do prof-2 empatada em 4000
      {
        ownerUid: 'prof-2',
        aplicacaoId: 'ap-ativa-2',
        destId: dest2,
        revogado: false,
        enviadoEmMs: null,
        publicadoEmMs: 4000,
        cursor: Buffer.from(JSON.stringify({ publicadoEmMs: 4000, aplicacaoId: 'ap-ativa-2' })).toString('base64url'),
      },
    ].sort((a, b) => {
      const diff = b.publicadoEmMs - a.publicadoEmMs;
      return diff !== 0 ? diff : b.aplicacaoId.localeCompare(a.aplicacaoId);
    });

    const store = {
      listarVinculosAluno: async () => [
        { professorUid: 'prof-1', turmaId: 't1', alunoId: 'al1' },
        { professorUid: 'prof-2', turmaId: 't2', alunoId: 'al1' },
      ],
      lerTurmasDocente: async (uid) => {
        responsaveisObservados.push(['lerTurmasDocente', uid, obterContextoConsumo().responsavelUid]);
        return [{ id: uid === 'prof-1' ? 't1' : 't2', nome: 'Turma', alunos: [{ id: 'al1', nome: 'Ana' }] }];
      },
      listarDestinatariosPorAluno: async (destIds, { limite, cursor }) => {
        const uidEsperado = destIds[0] === dest1 ? 'prof-1' : 'prof-2';
        responsaveisObservados.push(['listarDestinatariosPorAluno', uidEsperado, obterContextoConsumo().responsavelUid]);
        const doProf = registros.filter((r) => destIds.includes(r.destId));
        const indice = cursor ? doProf.findIndex((r) => r.cursor === cursor) + 1 : 0;
        return doProf.slice(indice, indice + limite);
      },
      doc: (p) => p,
      ler: async (p) => {
        if (p.includes('/rascunhos/')) return null;
        const apId = p.split('/').pop();
        const ownerUid = apId === 'ap-ativa-2' ? 'prof-2' : 'prof-1';
        responsaveisObservados.push(['lerAplicacao', ownerUid, obterContextoConsumo().responsavelUid]);
        return {
          id: apId,
          ownerUid,
          titulo: `Avaliação ${apId}`,
          estado: 'aberta',
          prazoEmMs: Date.now() + 60000,
          versaoId: 'v1',
        };
      },
    };

    const ator = { tipo: 'aluno', loginKey };
    const service = new RespostasAlunoService({ store, agora: () => 1000 });
    const ctx = derivarIdentidadeAtor(ator);
    expect(ctx.responsavelUid).toBeNull(); // Ator aluno opaco sem professor artificial

    const pagina = await executarComContextoConsumo(ctx, () =>
      service.listarCards(ator, { limite: 20, cursor: null })
    );

    const ids = pagina.formularios.map((f) => f.aplicacaoId);
    expect(ids).toEqual(['ap-ativa-2', 'ap-ativa-1']);
    expect(new Set(ids).size).toBe(2);

    // Todas as leituras pós-autorização foram atribuídas ao professor canônico real
    expect(responsaveisObservados.length).toBeGreaterThanOrEqual(4);
    for (const [, uidEsperado, responsavelAtual] of responsaveisObservados) {
      expect(responsavelAtual).toBe(uidEsperado);
    }
  });
});
