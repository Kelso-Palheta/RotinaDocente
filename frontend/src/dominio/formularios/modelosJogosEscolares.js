/** Factories puras dos dois modelos iniciais — Jogos Escolares (1º ano EM). */
import { falhaFormulario, idEstavelValido } from './estados';
import { normalizarFormulario } from './modelo';

const AJUDA_ESCALA_COMUM =
  'Considere as oportunidades reais de participação e os combinados da turma. Participação esportiva e não esportiva têm o mesmo valor.';

const INSTRUCAO_FINAL_COMUM =
  'Este formulário é de reflexão e avaliação da experiência. Suas respostas orientam a avaliação pedagógica e não geram nota oficial ou lançamento no Diário.';

const escalaObrigatoria = (id, enunciado) => ({
  id,
  tipo: 'escala',
  enunciado,
  ajuda: AJUDA_ESCALA_COMUM,
  obrigatoria: true,
  permiteNaoSeAplica: true,
});

export function criarModeloJogosComissao(id = 'jogos_comissao_v1') {
  return normalizarFormulario({
    id: idEstavelValido(id, 'Identificador do formulário'),
    titulo: 'Jogos Escolares — avaliação da comissão organizadora',
    descricao:
      'Refletir sobre a experiência da turma, organização coletiva e contribuição individual (1º ano EM).',
    instrucoes: INSTRUCAO_FINAL_COMUM,
    disciplina: 'Educação Física',
    anoEscolar: '1º ano EM',
    modeloOrigem: 'jogos_comissao_v1',
    secoes: [
      {
        id: 'sec_a_turma',
        titulo: 'Turma',
        descricao: 'Percepção sobre participação coletiva, cooperação e inclusão.',
        perguntas: [
          escalaObrigatoria(
            'a_turma_participacao',
            'Como você avalia a participação da turma nas diferentes funções dos Jogos Escolares?'
          ),
          escalaObrigatoria('a_turma_cooperacao', 'Como você avalia a cooperação entre colegas?'),
          escalaObrigatoria(
            'a_turma_respeito',
            'Como você avalia o respeito às pessoas, regras e diferenças?'
          ),
          escalaObrigatoria(
            'a_turma_inclusao',
            'Como você avalia as oportunidades de participação esportiva e não esportiva?'
          ),
        ],
      },
      {
        id: 'sec_a_comissao',
        titulo: 'Comissão',
        descricao: 'Organização, comunicação e equidade na distribuição das tarefas.',
        perguntas: [
          escalaObrigatoria('a_com_planejamento', 'Como você avalia o planejamento das tarefas da comissão?'),
          escalaObrigatoria('a_com_comunicacao', 'Como você avalia a comunicação entre integrantes e turma?'),
          escalaObrigatoria(
            'a_com_responsabilidade',
            'Como você avalia o cumprimento dos combinados pela comissão?'
          ),
          escalaObrigatoria('a_com_solucao', 'Como você avalia a cooperação para lidar com imprevistos?'),
          escalaObrigatoria(
            'a_com_equidade',
            'Como você avalia a distribuição das tarefas e oportunidades?'
          ),
        ],
      },
      {
        id: 'sec_a_individual',
        titulo: 'Individual',
        descricao: 'Sua contribuição nas atividades da comissão.',
        perguntas: [
          escalaObrigatoria('a_eu_empenho', 'Como você avalia seu empenho nas tarefas que assumiu?'),
          escalaObrigatoria('a_eu_iniciativa', 'Como você avalia sua iniciativa e organização?'),
          escalaObrigatoria('a_eu_cooperacao', 'Como você avalia sua colaboração com outras pessoas?'),
          escalaObrigatoria('a_eu_responsabilidade', 'Como você avalia o cumprimento dos seus combinados?'),
        ],
      },
      {
        id: 'sec_a_reflexao',
        titulo: 'Reflexão',
        descricao: 'Registros qualitativos opcionais sobre o evento.',
        perguntas: [
          {
            id: 'a_positivo',
            tipo: 'texto_longo',
            enunciado: 'O que funcionou bem na organização e merece ser mantido?',
            ajuda: '',
            obrigatoria: false,
          },
          {
            id: 'a_melhorar',
            tipo: 'texto_longo',
            enunciado: 'O que poderia ser melhorado numa próxima edição?',
            ajuda: '',
            obrigatoria: false,
          },
          {
            id: 'a_aprendizagem',
            tipo: 'texto_longo',
            enunciado: 'O que você aprendeu com sua participação?',
            ajuda: '',
            obrigatoria: false,
          },
        ],
      },
      {
        id: 'sec_a_autoavaliacao',
        titulo: 'Autoavaliação',
        descricao: 'Síntese final de percepção e autoavaliação reflexiva.',
        perguntas: [
          {
            id: 'a_auto_percepcao',
            tipo: 'autoavaliacao',
            enunciado:
              'De 0 a 10, como você avalia sua participação, considerando suas possibilidades e contribuições?',
            ajuda: 'Instrumento opcional de percepção individual; não gera nota oficial.',
            obrigatoria: false,
          },
          {
            id: 'a_auto_reflexao',
            tipo: 'texto_longo',
            enunciado:
              'Como você avalia sua contribuição e o que pretende melhorar em outra oportunidade?',
            ajuda: '',
            obrigatoria: true,
          },
        ],
      },
    ],
  });
}

export function criarModeloJogosEstudantes(id = 'jogos_estudantes_v1') {
  return normalizarFormulario({
    id: idEstavelValido(id, 'Identificador do formulário'),
    titulo: 'Jogos Escolares — participação e autoavaliação',
    descricao:
      'Reconhecer diferentes contribuições e refletir sobre convivência e aprendizagem (1º ano EM).',
    instrucoes: INSTRUCAO_FINAL_COMUM,
    disciplina: 'Educação Física',
    anoEscolar: '1º ano EM',
    modeloOrigem: 'jogos_estudantes_v1',
    secoes: [
      {
        id: 'sec_b_participacao',
        titulo: 'Participação',
        descricao: 'Formas de envolvimento nos Jogos Escolares.',
        perguntas: [
          {
            id: 'b_formas',
            tipo: 'selecao_multipla',
            enunciado: 'De que formas você participou dos Jogos Escolares?',
            ajuda: 'Você pode marcar todas as formas aplicáveis ou apenas "Não participei".',
            obrigatoria: true,
            opcoes: [
              { id: 'esporte', texto: 'Participação esportiva', exclusiva: false },
              { id: 'organizacao', texto: 'Organização / logística', exclusiva: false },
              { id: 'arbitragem', texto: 'Arbitragem / apoio às regras', exclusiva: false },
              { id: 'comunicacao', texto: 'Comunicação / registro', exclusiva: false },
              { id: 'apoio', texto: 'Apoio / acessibilidade / acolhimento', exclusiva: false },
              { id: 'torcida', texto: 'Torcida respeitosa', exclusiva: false },
              { id: 'outra', texto: 'Outra contribuição', exclusiva: false },
              { id: 'nao_participei', texto: 'Não participei', exclusiva: true },
            ],
          },
          {
            id: 'b_outra',
            tipo: 'texto_curto',
            enunciado: 'Se marcou Outra, descreva sua participação.',
            ajuda: '',
            obrigatoria: false,
          },
          escalaObrigatoria(
            'b_engajamento',
            'Como você avalia seu envolvimento nas atividades que estavam ao seu alcance?'
          ),
        ],
      },
      {
        id: 'sec_b_responsabilidade',
        titulo: 'Responsabilidade e Iniciativa',
        descricao: '',
        perguntas: [
          escalaObrigatoria(
            'b_empenho',
            'Como você avalia seu empenho nas tarefas ou atividades escolhidas?'
          ),
          escalaObrigatoria('b_combinados', 'Como você avalia o cumprimento dos combinados?'),
          escalaObrigatoria('b_organizacao', 'Como você avalia sua organização e iniciativa?'),
        ],
      },
      {
        id: 'sec_b_convivencia',
        titulo: 'Cooperação, Convivência e Turma',
        descricao: '',
        perguntas: [
          escalaObrigatoria('b_equipe', 'Como você avalia sua colaboração com colegas?'),
          escalaObrigatoria(
            'b_respeito',
            'Como você avalia seu respeito às regras, pessoas e diferenças?'
          ),
          escalaObrigatoria(
            'b_esportivo',
            'Como você avalia sua atitude de respeito nas vitórias, dificuldades e resultados?'
          ),
          escalaObrigatoria(
            'b_turma',
            'Como você avalia a experiência da turma nos Jogos Escolares?'
          ),
        ],
      },
      {
        id: 'sec_b_reflexao',
        titulo: 'Reflexão',
        descricao: '',
        perguntas: [
          {
            id: 'b_turma_texto',
            tipo: 'texto_longo',
            enunciado: 'O que sua turma fez bem e o que poderia melhorar?',
            ajuda: '',
            obrigatoria: false,
          },
          {
            id: 'b_aprendi',
            tipo: 'texto_longo',
            enunciado: 'O que você aprendeu ou faria diferente em outra oportunidade?',
            ajuda: '',
            obrigatoria: false,
          },
        ],
      },
      {
        id: 'sec_b_autoavaliacao',
        titulo: 'Autoavaliação',
        descricao: '',
        perguntas: [
          {
            id: 'b_auto_percepcao',
            tipo: 'autoavaliacao',
            enunciado:
              'De 0 a 10, como você avalia sua participação, considerando suas possibilidades e contribuições?',
            ajuda: 'Instrumento opcional de percepção individual; não gera nota oficial.',
            obrigatoria: false,
          },
          {
            id: 'b_auto_reflexao',
            tipo: 'texto_longo',
            enunciado:
              'Como você avalia sua participação, considerando suas possibilidades, e o que gostaria de melhorar?',
            ajuda: '',
            obrigatoria: true,
          },
        ],
      },
    ],
  });
}

export const MODELOS_CENTRAL_DISPONIVEIS = Object.freeze([
  {
    id: 'jogos_comissao_v1',
    titulo: 'Jogos Escolares — avaliação da comissão organizadora',
    publico: 'Comissão organizadora selecionada da turma (1º ano EM)',
    perguntas: 18,
  },
  {
    id: 'jogos_estudantes_v1',
    titulo: 'Jogos Escolares — participação e autoavaliação',
    publico: 'Turma inteira ou seleção explícita (1º ano EM)',
    perguntas: 14,
  },
]);

export function instanciarModelo(modeloId, novoId) {
  if (modeloId === 'jogos_comissao_v1') return structuredClone(criarModeloJogosComissao(novoId));
  if (modeloId === 'jogos_estudantes_v1') return structuredClone(criarModeloJogosEstudantes(novoId));
  throw falhaFormulario(422, 'Modelo de formulário não encontrado.');
}
