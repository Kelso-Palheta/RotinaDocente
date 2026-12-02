import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/node_modules/vite/dist/node/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../..');

const server = await createServer({
  configFile: path.join(root, 'frontend/vitest.config.js'),
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { RevisaoAutonomaService } = await server.ssrLoadModule('/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js');
  const { LIMITE_BYTES_SESSAO, tamanhoEmBytes } = await server.ssrLoadModule('/src/aplicacao/revisao-autonoma/sessaoV2.js');
  const { LoteBStore } = await server.ssrLoadModule(path.join(root, 'tests/helpers/loteBStore.js'));

  const ALUNO = { tipo: 'aluno', loginKey: 'a'.repeat(64) };

  function questaoExemplo(tipo, i, nivel, perfil = 'curta') {
    const base = {
      id: `${tipo}_${nivel}_${i}`,
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      dificuldade: nivel,
      tipo,
      status: 'revisada',
      revisaoAutonomaLiberada: true,
      turmaIdsRevisaoAutonoma: ['t1'],
      revision: 1,
    };
    const longo = perfil === 'longa';
    const suf = longo ? ` — ${'Texto contextualizado pedagógico. '.repeat(25)}` : '';
    const imagem = longo ? { url: 'https://exemplo.invalid/diagrama-ecologia.png', alt: 'Diagrama ilustrativo do ecossistema estudado' } : undefined;
    const explicacao = `Explicação detalhada da questão ${i}${suf}`;

    if (tipo === 'multipla_escolha') {
      return {
        ...base,
        enunciado: `Questão ${i} de múltipla escolha sobre cadeias alimentares${suf}`,
        ...(imagem ? { imagem } : {}),
        alternativas: ['A', 'B', 'C', 'D'].map((id) => ({
          id,
          texto: `Alternativa ${id} (${longo ? 'descrição estendida de conceito biológico e processo ambiental' : 'curta'})`,
        })),
        respostaCorreta: 'A',
        explicacao,
      };
    }
    if (tipo === 'pares') {
      const pares = Array.from({ length: 4 }, (_, k) => ({
        id: `par_${i}_${k}`,
        esquerda: { id: `e_${i}_${k}`, texto: `Conceito ${k + 1} (${i})${longo ? ' com definição estendida' : ''}` },
        direita: { id: `d_${i}_${k}`, texto: `Definição ${k + 1} (${i})${longo ? ' aplicada ao bioma' : ''}` },
      }));
      return {
        ...base,
        enunciado: `Associe os pares conceituais ${i}${suf}`,
        pares,
        respostaCorreta: pares.map((p) => ({ esquerdaId: p.esquerda.id, direitaId: p.direita.id })),
        explicacao,
      };
    }
    const itens = Array.from({ length: 5 }, (_, k) => ({
      id: `it_${i}_${k}`,
      texto: `Etapa ${k + 1} da sequência ${i}${longo ? ' explicada detalhadamente' : ''}`,
    }));
    return {
      ...base,
      enunciado: `Ordene as etapas do processo ${i}${suf}`,
      itens,
      respostaCorreta: itens.map((it) => it.id),
      explicacao,
    };
  }

  async function medirCaso({ rotulo, formato, perfil = 'curta', modalidade = null, quantidade }) {
    const store = new LoteBStore();
    let seq = 0;
    const service = new RevisaoAutonomaService({ store, agora: () => 5000, gerarId: () => `med_${++seq}` });
    store.docs.set('professores/p1/turmas/data', {
      turmas: [{ id: 't1', nome: 'Turma 1', alunos: [{ id: 'a1', nome: 'Ana' }] }],
    });
    store.docs.set(`alunoLogin/${ALUNO.loginKey}/vinculos/p1`, { professorUid: 'p1', turmaId: 't1', alunoId: 'a1' });

    const niveis = ['facil', 'medio', 'dificil'];
    for (let i = 1; i <= Math.max(quantidade, 6); i++) {
      const nivel = niveis[(i - 1) % 3];
      const q = questaoExemplo(formato, i, nivel, perfil);
      store.docs.set(`aulaGamificadaDocentes/p1/questoes/${q.id}`, q);
    }

    const { sessao } = await service.criarSessao(ALUNO, {
      professorId: 'p1',
      disciplina: 'Ciências',
      anoEscolar: '8º ano',
      conteudo: 'Ecologia',
      ...(modalidade ? { modalidade } : { estrelasPorFase: 3 }),
      estrategia: 'progressiva',
      quantidade,
      requestId: `med_${rotulo}_${quantidade}`,
    });
    const salvo = store.docs.get(`revisaoAutonomaAlunos/${ALUNO.loginKey}/sessoes/${sessao.id}`);
    const bytes = tamanhoEmBytes(salvo);
    console.log(JSON.stringify({
      caso: rotulo,
      formato,
      perfil,
      modalidade: modalidade || 'plataforma_v2',
      quantidade,
      bytes,
      percentualLimite: Number(((100 * bytes) / LIMITE_BYTES_SESSAO).toFixed(2)),
      limiteBytes: LIMITE_BYTES_SESSAO,
    }));
  }

  for (const q of [1, 25, 26, 60]) {
    await medirCaso({ rotulo: `v2_curta_${q}`, formato: 'multipla_escolha', perfil: 'curta', quantidade: q });
  }
  for (const q of [1, 25, 26, 60]) {
    await medirCaso({ rotulo: `v2_longa_${q}`, formato: 'multipla_escolha', perfil: 'longa', quantidade: q });
  }
  for (const q of [6, 25, 60]) {
    await medirCaso({ rotulo: `quiz_curta_${q}`, formato: 'multipla_escolha', perfil: 'curta', modalidade: 'quiz', quantidade: q });
    await medirCaso({ rotulo: `quiz_longa_${q}`, formato: 'multipla_escolha', perfil: 'longa', modalidade: 'quiz', quantidade: q });
    await medirCaso({ rotulo: `pares_curta_${q}`, formato: 'pares', perfil: 'curta', modalidade: 'associacao', quantidade: q });
    await medirCaso({ rotulo: `pares_longa_${q}`, formato: 'pares', perfil: 'longa', modalidade: 'associacao', quantidade: q });
    await medirCaso({ rotulo: `ordenacao_curta_${q}`, formato: 'ordenacao', perfil: 'curta', modalidade: 'ordenacao', quantidade: q });
    await medirCaso({ rotulo: `ordenacao_longa_${q}`, formato: 'ordenacao', perfil: 'longa', modalidade: 'ordenacao', quantidade: q });
  }

  // Caso extremo: 40 questões válidas dentro dos limites de campo (< teto operacional 60) excedendo 900.000 bytes -> HTTP 422 real
  const storeExt = new LoteBStore();
  const serviceExt = new RevisaoAutonomaService({ store: storeExt, agora: () => 5000, gerarId: () => 'ext_1' });
  storeExt.docs.set('professores/p1/turmas/data', {
    turmas: [{ id: 't1', nome: 'Turma 1', alunos: [{ id: 'a1', nome: 'Ana' }] }],
  });
  storeExt.docs.set(`alunoLogin/${ALUNO.loginKey}/vinculos/p1`, { professorUid: 'p1', turmaId: 't1', alunoId: 'a1' });
  for (let i = 1; i <= 40; i++) {
    const q = {
      id: `ext_${i}`, professorId: 'p1', disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia',
      dificuldade: 'facil', tipo: 'multipla_escolha', status: 'revisada', revisaoAutonomaLiberada: true,
      turmaIdsRevisaoAutonoma: ['t1'], revision: 1,
      enunciado: `Enunciado denso válido ${i} ${'A'.repeat(7500)}`,
      alternativas: Array.from({ length: 10 }, (_, idx) => ({
        id: String.fromCharCode(65 + idx),
        texto: `Alternativa ${idx} ${'B'.repeat(950)}`,
      })),
      respostaCorreta: 'A',
      explicacao: `Explicação densa válida ${i} ${'C'.repeat(7500)}`,
    };
    storeExt.docs.set(`aulaGamificadaDocentes/p1/questoes/${q.id}`, q);
  }
  let rejeicao = null;
  try {
    await serviceExt.criarSessao(ALUNO, {
      professorId: 'p1', disciplina: 'Ciências', anoEscolar: '8º ano', conteudo: 'Ecologia',
      estrategia: 'progressiva', quantidade: 40, requestId: 'ext_bytes',
    });
  } catch (e) {
    rejeicao = { status: e.status || 500, erro: e.message };
  }
  console.log(JSON.stringify({ caso: 'extremo_40_validas_acima_bytes', quantidade: 40, rejeicao, limiteBytes: LIMITE_BYTES_SESSAO }));
} finally {
  await server.close();
}
