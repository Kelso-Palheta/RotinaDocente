import { describe, it, expect } from 'vitest';
import {
  FORMATOS_VARIANTES,
  STATUS_VARIANTE,
  hashFonteQuestao,
  gerarVariantesDeterministicas,
  resolverQuestaoParaModalidade,
  validarPadraoQuatroAlternativas,
  prepararPreviaRetroativaAcervo,
} from '@/dominio/aula-gamificada/variantes';

function questaoMultipla4(overrides = {}) {
  return {
    id: 'q-mc-4',
    revision: 1,
    status: 'revisada',
    tipo: 'multipla_escolha',
    dificuldade: 'medio',
    disciplina: 'Biologia',
    anoEscolar: '1º ano EM',
    conteudo: 'Citologia',
    enunciado: 'Qual organela realiza a respiração celular aeróbica?',
    alternativas: [
      { id: 'A', texto: 'Mitocôndria' },
      { id: 'B', texto: 'Ribossomo' },
      { id: 'C', texto: 'Lisossomo' },
      { id: 'D', texto: 'Complexo golgiense' },
    ],
    respostaCorreta: 'A',
    explicacao: 'A mitocôndria é responsável pela síntese de ATP via respiração aeróbica.',
    ...overrides,
  };
}

function questaoPares4(overrides = {}) {
  return {
    id: 'q-pares-4',
    revision: 1,
    status: 'revisada',
    tipo: 'pares',
    dificuldade: 'facil',
    disciplina: 'História',
    anoEscolar: '1º ano EM',
    conteudo: 'Antiguidade',
    enunciado: 'Relacione cada civilização ao seu rio principal.',
    pares: [
      { id: 'p1', esquerda: 'Egito', direita: 'Rio Nilo' },
      { id: 'p2', esquerda: 'Mesopotâmia', direita: 'Rios Tigre e Eufrates' },
      { id: 'p3', esquerda: 'Índia Antiga', direita: 'Rio Indo' },
      { id: 'p4', esquerda: 'China Antiga', direita: 'Rio Amarelo' },
    ],
    explicacao: 'As civilizações hidráulicas se desenvolveram em torno de grandes rios.',
    ...overrides,
  };
}

describe('CF/Lote-B: Variantes multijogo, padrão 4 alternativas e prévia retroativa', () => {
  it('exige 4 alternativas válidas no padrão novo e rejeita vazias, duplicadas ou placeholders', () => {
    const ok = questaoMultipla4();
    expect(() => validarPadraoQuatroAlternativas(ok, { exigirQuatro: true })).not.toThrow();

    const com2 = questaoMultipla4({
      alternativas: [
        { id: 'A', texto: 'Mitocôndria' },
        { id: 'B', texto: 'Ribossomo' },
      ],
    });
    expect(() => validarPadraoQuatroAlternativas(com2, { exigirQuatro: true })).toThrow();

    const duplicada = questaoMultipla4({
      alternativas: [
        { id: 'A', texto: 'Mitocôndria' },
        { id: 'B', texto: 'Mitocôndria' },
        { id: 'C', texto: 'Lisossomo' },
        { id: 'D', texto: 'Ribossomo' },
      ],
    });
    expect(() => validarPadraoQuatroAlternativas(duplicada, { exigirQuatro: true })).toThrow();

    const placeholder = questaoMultipla4({
      alternativas: [
        { id: 'A', texto: 'Mitocôndria' },
        { id: 'B', texto: 'Resposta incorreta' },
        { id: 'C', texto: 'Lisossomo' },
        { id: 'D', texto: 'Ribossomo' },
      ],
    });
    expect(() => validarPadraoQuatroAlternativas(placeholder, { exigirQuatro: true })).toThrow();
  });

  it('converte pares (4+ itens) em múltipla escolha de 4 alternativas determinística para revisão docente e marca ordenação sem critério como contexto_insuficiente', () => {
    const pares = questaoPares4();
    const { variantes } = gerarVariantesDeterministicas(pares);

    expect(variantes.pares.status).toBe('pronta');
    expect(variantes.multipla_escolha.origem).toBe('deterministica');
    expect(variantes.multipla_escolha.status).toBe('aguardando_revisao');
    expect(variantes.multipla_escolha.aprovada).toBe(false);
    expect(variantes.multipla_escolha.dados.alternativas).toHaveLength(4);
    expect(variantes.ordenacao.status).toBe('contexto_insuficiente');
    expect(variantes.ordenacao.motivoPendencia).toMatch(/critério|ordem/i);
  });

  it('reutiliza múltipla escolha nos 6 jogos compatíveis e bloqueia variante não aprovada ou de revisão obsoleta', () => {
    const pares = questaoPares4();
    const { variantes, hashFonte } = gerarVariantesDeterministicas(pares);
    const comVariantes = {
      ...pares,
      familiaId: pares.id,
      hashFonte,
      variantes,
    };

    // Antes de aprovar a variante derivada, não pode servir Quiz
    expect(resolverQuestaoParaModalidade(comVariantes, 'quiz', { exigirAprovada: true })).toBeNull();
    // Mas serve Memória e Associação (formato original 'pares' já revisado)
    expect(resolverQuestaoParaModalidade(comVariantes, 'memoria', { exigirAprovada: true })).not.toBeNull();
    expect(resolverQuestaoParaModalidade(comVariantes, 'associacao', { exigirAprovada: true })).not.toBeNull();

    // Após aprovação docente explícita da variante multipla_escolha, serve todos os 6 jogos!
    comVariantes.variantes.multipla_escolha.aprovada = true;
    comVariantes.variantes.multipla_escolha.status = 'pronta';
    for (const mod of ['quiz', 'equipes', 'herois', 'tabuleiro', 'natacao', 'acerte_perde']) {
      const resolvida = resolverQuestaoParaModalidade(comVariantes, mod, { exigirAprovada: true });
      expect(resolvida).not.toBeNull();
      expect(resolvida.questao.tipo).toBe('multipla_escolha');
      expect(resolvida.questao.alternativas).toHaveLength(4);
    }

    // Editar o enunciado da origem (novo revision) invalida a variante derivada!
    const editada = {
      ...comVariantes,
      revision: 2,
      enunciado: 'Enunciado alterado da origem',
    };
    expect(resolverQuestaoParaModalidade(editada, 'quiz', { exigirAprovada: true })).toBeNull();
  });

  it('gera prévia retroativa das 54 originais (51 múltipla escolha / 3 pares) sem mutar originais', () => {
    const acervo = [
      ...Array.from({ length: 51 }, (_, i) => questaoMultipla4({ id: `orig-mc-${i + 1}` })),
      ...Array.from({ length: 3 }, (_, i) =>
        questaoPares4({
          id: `orig-p-${i + 1}`,
          pares: [
            { id: 'p1', esquerda: 'A', direita: '1' },
            { id: 'p2', esquerda: 'B', direita: '2' },
            { id: 'p3', esquerda: 'C', direita: '3' },
          ],
        })
      ),
    ];

    const previa = prepararPreviaRetroativaAcervo(acervo);
    expect(previa.totalOriginais).toBe(54);
    expect(previa.resumoPorTipo.multipla_escolha).toBe(51);
    expect(previa.resumoPorTipo.pares).toBe(3);
    expect(previa.itens).toHaveLength(54);
    expect(previa.itens.filter((x) => x.formatosFaltantes.includes('ordenacao'))).toHaveLength(54);
    // 3 pares com apenas 3 pares precisam de adaptação/complementação para gerar múltipla escolha de 4 alternativas
    expect(
      previa.itens.filter(
        (x) => x.tipoOriginal === 'pares' && x.formatosFaltantes.includes('multipla_escolha')
      )
    ).toHaveLength(3);
    expect(FORMATOS_VARIANTES).toContain('ordenacao');
    expect(STATUS_VARIANTE).toContain('contexto_insuficiente');
    expect(hashFonteQuestao(acervo[0])).toBeTruthy();
  });
});
