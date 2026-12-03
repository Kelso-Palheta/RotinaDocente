import { describe, it, expect, vi } from 'vitest';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
import { RevisaoAutonomaService } from '@/aplicacao/revisao-autonoma/RevisaoAutonomaService';

function criarStoreMemoria() {
  const docs = new Map();
  const snap = (p) => (docs.has(p) ? structuredClone(docs.get(p)) : null);
  return {
    docs,
    get: async (p) => snap(p),
    set: async (p, v) => docs.set(p, structuredClone(v)),
    list: async (col, filtros = []) => {
      return [...docs.entries()]
        .filter(([k]) => k.startsWith(`${col}/`) && !k.slice(col.length + 1).includes('/'))
        .map(([, v]) => structuredClone(v))
        .filter((d) =>
          filtros.every(([c, op, val]) => (op === '==' ? d?.[c] === val : true))
        );
    },
    transaction: async (fn) => {
      const staged = [];
      let leuAposEscrita = false;
      const tx = {
        get: async (p) => {
          if (staged.length > 0) leuAposEscrita = true;
          return snap(p);
        },
        set: (p, v) => staged.push(['set', p, v]),
        delete: (p) => staged.push(['delete', p]),
      };
      const res = await fn(tx);
      if (leuAposEscrita) throw new Error('Leitura após escrita em transação!');
      for (const [op, p, v] of staged) {
        if (op === 'set') docs.set(p, structuredClone(v));
        if (op === 'delete') docs.delete(p);
      }
      return res;
    },
  };
}

function questaoBase(overrides = {}) {
  return {
    tipo: 'multipla_escolha',
    dificuldade: 'medio',
    disciplina: 'Ciências',
    anoEscolar: '1º ano EM',
    conteudo: 'Ecologia',
    enunciado: 'Qual nível trófico produz matéria orgânica por fotossíntese?',
    alternativas: [
      { id: 'A', texto: 'Produtores' },
      { id: 'B', texto: 'Consumidores primários' },
      { id: 'C', texto: 'Decompositores' },
      { id: 'D', texto: 'Consumidores terciários' },
    ],
    respostaCorreta: 'A',
    explicacao: 'Produtores sintetizam compostos orgânicos a partir de energia luminosa.',
    ...overrides,
  };
}

describe('Lote B Integração — Ciclo automático, IA agrupada, aprovação e resolução multijogo', () => {
  it('prepara variantes em 1 chamada agrupada, descarta resposta tardia em edição concorrente e exige aprovação separada', async () => {
    const store = criarStoreMemoria();
    let seqId = 0;
    const gerarId = () => `id_${++seqId}`;
    const aulaSvc = new AulaGamificadaService({ store, agora: () => 1000, gerarId, gerarCodigo: () => 'MEM123' });

    const { questao } = await aulaSvc.salvarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      { requestId: 'req-save-1', questao: questaoBase() }
    );
    expect(questao.familiaId).toBe(questao.id);
    expect(questao.variantes.multipla_escolha.origem).toBe('original');

    // Simula chamada IA agrupada que demora enquanto o professor edita a origem
    let resolverIA;
    const ia = {
      gerarVariantesAgrupadas: vi.fn(
        () =>
          new Promise((resolve) => {
            resolverIA = resolve;
          })
      ),
    };
    const adaptSvc = new AdaptacaoVariantesService({ store, ia, agora: () => 2000, gerarId });

    const promAdapt = adaptSvc.prepararVariantes(
      { tipo: 'professor', uid: 'prof-1' },
      {
        questaoId: questao.id,
        formatos: ['pares', 'ordenacao'],
        configIA: { provider: 'gemini', apiKey: 'SEGREDO', model: 'gemini-3.1-flash-lite' },
        requestId: 'adapt-1',
      }
    );

    // Professor edita a origem antes da IA responder -> revision vai para 2
    await aulaSvc.salvarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      {
        requestId: 'req-save-2',
        expectedRevision: 1,
        questao: { ...questao, enunciado: 'Enunciado atualizado durante espera da IA?' },
      }
    );

    resolverIA({
      pares: {
        enunciado: 'Associe cada nível trófico à sua função.',
        pares: [
          { id: 'p1', esquerda: 'Produtor', direita: 'Fotossíntese' },
          { id: 'p2', esquerda: 'Consumidor', direita: 'Ingere outros seres' },
          { id: 'p3', esquerda: 'Decompositor', direita: 'Recicla matéria' },
        ],
        explicacao: 'Fluxo de energia e matéria.',
      },
    });

    const resTardia = await promAdapt;
    expect(resTardia.descartadaPorEdicao).toBe(true);
    expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);

    // Agora adapta na revisão 2 sem edição concorrente
    ia.gerarVariantesAgrupadas.mockResolvedValueOnce({
      pares: {
        enunciado: 'Associe cada nível trófico à sua função.',
        pares: [
          { id: 'p1', esquerda: 'Produtor', direita: 'Fotossíntese' },
          { id: 'p2', esquerda: 'Consumidor', direita: 'Ingere outros seres' },
          { id: 'p3', esquerda: 'Decompositor', direita: 'Recicla matéria' },
        ],
        explicacao: 'Fluxo de energia e matéria.',
      },
      ordenacao: {
        enunciado: 'Ordene o fluxo de energia na cadeia alimentar.',
        criterioOrdenacao: 'Da base produtora ao topo consumidor',
        itens: [
          { id: 'o1', texto: 'Produtores', ordem: 1 },
          { id: 'o2', texto: 'Consumidor primário', ordem: 2 },
          { id: 'o3', texto: 'Consumidor secundário', ordem: 3 },
        ],
        explicacao: 'A energia flui dos produtores aos consumidores.',
      },
    });

    const resOk = await adaptSvc.prepararVariantes(
      { tipo: 'professor', uid: 'prof-1' },
      {
        questaoId: questao.id,
        formatos: ['pares', 'ordenacao'],
        configIA: { provider: 'gemini', apiKey: 'SEGREDO', model: 'gemini-3.1-flash-lite' },
        requestId: 'adapt-2',
      }
    );
    expect(resOk.questao.variantes.pares.status).toBe('aguardando_revisao');
    expect(resOk.questao.variantes.pares.aprovada).toBe(false);
    // Nenhuma chave salva no documento
    expect(JSON.stringify(resOk.questao)).not.toContain('SEGREDO');

    // Aprovar o original NÃO aprova automaticamente variantes de IA!
    await aulaSvc.revisarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      questao.id,
      { expectedRevision: resOk.questao.revision, requestId: 'rev-orig' }
    );
    const aposOrig = await store.get(`aulaGamificadaDocentes/prof-1/questoes/${questao.id}`);
    expect(aposOrig.status).toBe('revisada');
    expect(aposOrig.variantes.pares.aprovada).toBe(false);

    // Aprovação explícita das variantes
    const aposVar = await adaptSvc.aprovarVariantes(
      { tipo: 'professor', uid: 'prof-1' },
      questao.id,
      {
        formatos: ['pares', 'ordenacao'],
        versoesVariantes: {
          pares: aposOrig.variantes.pares.versaoVariante,
          ordenacao: aposOrig.variantes.ordenacao.versaoVariante,
        },
        expectedRevision: aposOrig.revision,
        requestId: 'aprov-vars-1',
      }
    );
    expect(aposVar.questao.variantes.pares.aprovada).toBe(true);
    expect(aposVar.questao.variantes.pares.status).toBe('pronta');
    expect(aposVar.questao.variantes.ordenacao.aprovada).toBe(true);

    // RevisaoAutonomaService libera e catálogo mostra os 9 jogos sem duplicar contagem!
    await store.set('professores/prof-1/turmas/data', {
      turmas: [{ id: 't-1', nome: '1º A', arquivada: false, alunos: [{ id: 'al-1', nome: 'Ana' }] }],
    });
    const loginKey = 'a'.repeat(64);
    await store.set(`alunoLogin/${loginKey}/vinculos/prof-1`, {
      professorUid: 'prof-1',
      turmaId: 't-1',
      alunoId: 'al-1',
    });

    const revSvc = new RevisaoAutonomaService({ store, agora: () => 3000, gerarId });
    await revSvc.publicar(
      { tipo: 'professor', uid: 'prof-1' },
      { questaoId: questao.id, turmaIds: ['t-1'], expectedRevision: aposVar.questao.revision }
    );

    const cat = await revSvc.catalogo({ tipo: 'aluno', loginKey });
    expect(cat.conteudos).toHaveLength(1);
    expect(cat.conteudos[0].quantidade).toBe(1);
    const modalidadesCatalogo = new Set(cat.jogos.flatMap((j) => j.modalidades));
    for (const m of ['quiz', 'memoria', 'associacao', 'ordenacao', 'equipes', 'herois', 'tabuleiro', 'natacao', 'acerte_perde']) {
      expect(modalidadesCatalogo.has(m)).toBe(true);
    }

    // Sala de Memória criada no AulaGamificadaService usando a variante pares aprovada!
    const salaMem = await aulaSvc.criarSala(
      { tipo: 'professor', uid: 'prof-1' },
      {
        titulo: 'Memória Ecologia',
        modalidade: 'memoria',
        turmaIds: ['t-1'],
        questaoIds: [questao.id],
        tempoSegundos: 60,
        requestId: 'sala-mem-1',
      }
    );
    expect(salaMem.sala.modalidade).toBe('memoria');
  });

  it('falha ou ausência de chave preserva a questão original sem apagar dados', async () => {
    const store = criarStoreMemoria();
    const aulaSvc = new AulaGamificadaService({ store, agora: () => 1000, gerarId: () => 'q_sem_chave' });
    const { questao } = await aulaSvc.salvarQuestao(
      { tipo: 'professor', uid: 'prof-1' },
      { requestId: 'req-1', questao: questaoBase() }
    );

    const adaptSvc = new AdaptacaoVariantesService({ store, ia: null, agora: () => 2000 });
    const res = await adaptSvc.prepararVariantes(
      { tipo: 'professor', uid: 'prof-1' },
      { questaoId: questao.id, formatos: ['pares'], configIA: null, requestId: 'adapt-sem-chave' }
    );
    expect(res.pendentePorChave).toBe(true);
    const salva = await store.get(`aulaGamificadaDocentes/prof-1/questoes/${questao.id}`);
    expect(salva.enunciado).toBe(questao.enunciado);
  });
});
