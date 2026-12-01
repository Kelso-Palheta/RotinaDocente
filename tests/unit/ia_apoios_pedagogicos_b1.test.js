/**
 * Testes Unitários — IA-03 B1: Catálogo Fechado de Apoios Pedagógicos Funcionais
 * e Projeção Pura sem Diagnósticos ou Dados Pessoais (`ContextoPedagogicoIA` + `AdaptacaoPromptBuilder`).
 */

import { describe, it, expect } from 'vitest';
import { CATEGORIAS_DEFICIENCIA } from '@/dominio/adaptacoes/CategoriasDeficiencia';
import { AdaptacaoPromptBuilder } from '@/dominio/adaptacoes/AdaptacaoPromptBuilder';
import {
  CATALOGO_APOIOS_FUNCIONAIS,
  projetarContextoPedagogicoIA,
  construirAlunoAssociacaoLocal,
} from '@/dominio/adaptacoes/ContextoPedagogicoIA';

const TERMOS_CLINICOS_PROIBIDOS = [
  /\bTEA\b/,
  /autis/i,
  /asperger/i,
  /deficiência intelectual/i,
  /\bTDAH\b/,
  /hiperatividade/i,
  /baixa visão/i,
  /cegueira/i,
  /surdez/i,
  /deficiência auditiva/i,
  /deficiência física/i,
  /deficiência motora/i,
  /dislexia/i,
  /discalculia/i,
  /superdotação/i,
  /\bAH\/SD\b/,
  /epilepsia/i,
  /convuls/i,
  /ansiedade/i,
  /\bTOC\b/,
  /obsessivo/i,
  /\bTOD\b/,
  /transtorno/i,
  /síndrome/i,
  /hidrocefalia/i,
  /DSM-?5/i,
  /CID-?1[01]/i,
  /\bCAPS\b/,
  /\blaudo\b/i,
  /ausências médicas/i,
];

const PERFIL_SENTINELA_COMPLETO = {
  id: 'sentinela-id-pei-7788',
  alunoId: 'sentinela-aluno-id-9900',
  turmaId: 'sentinela-turma-id-1122',
  turma: 'Turma 702 Vespertino Sala 4',
  nome: 'SENTINELA_ESTUDANTE_GABRIEL_ROCHA',
  necessidades: CATEGORIAS_DEFICIENCIA.map((c) => c.id),
  nivelSuporte: 3,
  hiperfoco: 'SENTINELA_HIPERFOCO_TRENS_ELETRICOS_ANTIGOS',
  observacoes: 'SENTINELA_PEI_LAUDO_NEUROLOGICO_CID_F84_G40_CAPS',
  cid: 'F84.0 / G40',
};

describe('IA-03 B1 — Projeção Pura e Catálogo Fechado de Apoios Pedagógicos', () => {
  it('mapeia todas as 15 categorias locais para apoios funcionais neutros sem vocabulário clínico', () => {
    expect(Object.isFrozen(CATALOGO_APOIOS_FUNCIONAIS)).toBe(true);

    for (const categoria of CATEGORIAS_DEFICIENCIA) {
      const projecao = projetarContextoPedagogicoIA({
        modo: 'adaptar',
        conteudoBase: 'Exercício sobre ciclo hidrológico.',
        disciplina: 'Ciências',
        anoEscolar: '6º Ano',
        aluno: {
          nome: 'SENTINELA_NOME',
          necessidades: [categoria.id],
          nivelSuporte: 2,
          hiperfoco: 'SENTINELA_HIPERFOCO',
          observacoes: 'SENTINELA_OBS_CLINICA',
        },
      });

      expect(projecao.apoiosSelecionados.length).toBeGreaterThan(0);
      const serializado = JSON.stringify(projecao);
      expect(serializado).not.toContain('SENTINELA_NOME');
      expect(serializado).not.toContain('SENTINELA_HIPERFOCO');
      expect(serializado).not.toContain('SENTINELA_OBS_CLINICA');
      expect(serializado).not.toContain(`"${categoria.id}"`);

      for (const padrao of TERMOS_CLINICOS_PROIBIDOS) {
        expect(serializado).not.toMatch(padrao);
      }
    }
  });

  it('preserva linguagem clara, fracionamento, alternativas de resposta e resolve conflito de leitor de tela sem empobrecer objetivo curricular', () => {
    const combinado = projetarContextoPedagogicoIA({
      modo: 'criar',
      tema: 'Equações de 1º grau',
      disciplina: 'Matemática',
      anoEscolar: '7º Ano',
      habilidadeBNCC: 'EF07MA18',
      quantidadeQuestoes: 4,
      tiposQuestoes: ['multipla_escolha', 'discursiva_curta', 'tipo_invalido_ignorado'],
      aluno: {
        ...PERFIL_SENTINELA_COMPLETO,
        necessidades: ['tea', 'di', 'cegueira', 'surdez', 'motora'],
      },
    });

    expect(combinado.acessoNaoVisual).toBe(true);
    expect(combinado.tiposQuestoes).toEqual(['multipla_escolha', 'discursiva_curta']);
    expect(combinado.diretrizes.linguagem.some((d) => /literal|ordem direta|curtos/i.test(d))).toBe(true);
    expect(combinado.diretrizes.acaoExpressao.some((d) => /etapas|assinalação|oral/i.test(d))).toBe(true);
    expect(
      combinado.diretrizes.resolucaoConflitos.some((r) => /leitor de tela|não visual|equivalente textual/i.test(r))
    ).toBe(true);
    // Com acesso não visual ativo, nenhuma diretriz exige pista exclusivamente visual/cor
    const todasDiretrizes = Object.values(combinado.diretrizes).flat().join('\n');
    expect(todasDiretrizes).not.toMatch(/glossário imagético/i);

    const prompt = AdaptacaoPromptBuilder.construir({
      modo: 'criar',
      tema: 'Equações de 1º grau',
      disciplina: 'Matemática',
      anoEscolar: '7º Ano',
      habilidadeBNCC: 'EF07MA18',
      quantidadeQuestoes: 4,
      tiposQuestoes: ['multipla_escolha', 'discursiva_curta'],
      aluno: PERFIL_SENTINELA_COMPLETO,
    });

    expect(prompt).toContain('NÃO EMPOBRECIMENTO CURRICULAR');
    expect(prompt).toContain('EF07MA18');
    expect(prompt).toContain('QUANTIDADE DE QUESTÕES: 4 questões');
    expect(prompt).toContain('EXATAMENTE 4 questões completas');
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.nome);
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.turma);
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.id);
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.alunoId);
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.turmaId);
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.hiperfoco);
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.observacoes);
    expect(prompt).not.toContain(PERFIL_SENTINELA_COMPLETO.cid);
    expect(prompt).not.toMatch(/"aluno"\s*:/);

    for (const padrao of TERMOS_CLINICOS_PROIBIDOS) {
      expect(prompt).not.toMatch(padrao);
    }
  });

  it('não muta o objeto de entrada e reconstrói associação local apenas com campos permitidos da requisição', () => {
    const entrada = {
      modo: 'adaptar',
      conteudoBase: 'Texto base sobre Revolução Industrial.',
      aluno: {
        nome: 'Helena Costa',
        necessidades: ['tdah', 'dislexia'],
        nivelSuporte: 2,
        hiperfoco: 'Astronomia',
        observacoes: 'Acompanhamento semanal AEE',
      },
    };
    const snapshot = structuredClone(entrada);

    const prompt = AdaptacaoPromptBuilder.construir(entrada);
    expect(entrada).toEqual(snapshot);
    expect(prompt).not.toContain('Helena Costa');
    expect(prompt).not.toContain('Astronomia');
    expect(prompt).not.toContain('Acompanhamento semanal AEE');

    const alunoLocal = construirAlunoAssociacaoLocal(entrada.aluno, entrada.aluno.necessidades);
    expect(alunoLocal).toEqual({
      nome: 'Helena Costa',
      necessidades: ['tdah', 'dislexia'],
    });
  });
});
