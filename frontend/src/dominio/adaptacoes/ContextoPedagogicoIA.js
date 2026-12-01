/**
 * Projeção Pura e Catálogo Fechado de Apoios Pedagógicos Funcionais (IA-03 B1)
 * Camada: src/dominio/adaptacoes/
 *
 * Converte localmente perfis do estudante em apoios funcionais genéricos de DUA,
 * sem repassar identidade direta, códigos clínicos, nomes de diagnósticos,
 * nível clínico de suporte, observações do PEI ou hiperfoco livre ao contexto externo.
 */

import { textoSeguro } from './RespostaGeracaoAdaptada';

const TIPOS_QUESTOES_PERMITIDOS = Object.freeze([
  'multipla_escolha',
  'associacao',
  'verdadeiro_falso',
  'discursiva_curta',
  'discursiva',
]);

function congelarProfundo(valor) {
  if (!valor || typeof valor !== 'object' || Object.isFrozen(valor)) {
    return valor;
  }
  Object.freeze(valor);
  for (const chave of Object.keys(valor)) {
    congelarProfundo(valor[chave]);
  }
  return valor;
}

const DEFINICAO_CATALOGO = {
  tea: {
    codigoFuncional: 'apoio_linguagem_literal_sequencial',
    rotulo: 'Linguagem literal, previsibilidade e instruções sequenciais numeradas',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Usar linguagem direta, objetiva e estritamente literal, evitando metáforas, ironias e ambiguidades.',
      'Estruturar instruções em passos sequenciais curtos e numerados.',
    ],
    apresentacao: [],
    apresentacaoVisual: [
      'Manter organização gráfica limpa, sem poluição visual, blocos extensos de texto ou fundos concorrentes.',
    ],
    acaoExpressao: [
      'Delimitar claramente o que deve ser respondido em cada etapa.',
    ],
    engajamento: [
      'Garantir previsibilidade clara de início, desenvolvimento e conclusão da atividade.',
    ],
    mediacao: [
      'Antecipar a sequência das etapas antes do início da resolução.',
    ],
  },
  di: {
    codigoFuncional: 'apoio_leitura_facil_fracionada',
    rotulo: 'Leitura fácil em períodos curtos, exemplos concretos e etapas fracionadas',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Aplicar leitura acessível com períodos curtos na ordem direta e vocabulário claro.',
      'Ancorar conceitos abstratos em situações práticas e concretas do cotidiano.',
    ],
    apresentacao: [],
    apresentacaoVisual: [
      'Destacar caixas de dicas processuais de apoio gradual ao raciocínio.',
    ],
    acaoExpressao: [
      'Fracionar questões complexas em etapas curtas de execução autônoma e limitar múltipla escolha a até 3 alternativas claras.',
    ],
    engajamento: [
      'Oferecer pistas graduais de mediação (scaffolding) que orientem o raciocínio sem entregar a resposta.',
    ],
    mediacao: [
      'Apoiar a leitura inicial do enunciado com exemplos concretos próximos da vivência escolar.',
    ],
  },
  tdah: {
    codigoFuncional: 'apoio_foco_blocos_delimitados',
    rotulo: 'Destaque de verbos de comando, blocos curtos e verificação por etapa',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Destacar em negrito estratégico os verbos de comando principais de cada enunciado.',
    ],
    apresentacao: [],
    apresentacaoVisual: [
      'Delimitar cada questão em blocos isolados e eliminar elementos decorativos não essenciais.',
    ],
    acaoExpressao: [
      'Incluir breve verificação de conclusão ao final de cada etapa da tarefa.',
    ],
    engajamento: [
      'Organizar a atividade em blocos objetivos com ritmo previsível de execução.',
    ],
    mediacao: [
      'Sugerir intervalos breves entre blocos de questões para manter o foco.',
    ],
  },
  baixa_visao: {
    codigoFuncional: 'apoio_legibilidade_ampliada_contraste',
    rotulo: 'Legibilidade ampliada, espaçamento generoso e descrição textual de imagens',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Formular enunciados autossuficientes que identifiquem claramente cada elemento referenciado.',
    ],
    apresentacao: [
      'Fornecer descrição textual detalhada para imagens, mapas, gráficos e esquemas.',
    ],
    apresentacaoVisual: [
      'Priorizar tipografia ampliada sem serifa, alto contraste e espaçamento entrelinhas amplo.',
    ],
    acaoExpressao: [
      'Evitar itens que exijam leitura de detalhes visuais minúsculos sem descrição textual.',
    ],
    engajamento: [],
    mediacao: [
      'Confirmar conforto de leitura e nitidez dos esquemas antes da resolução.',
    ],
  },
  cegueira: {
    codigoFuncional: 'apoio_leitor_tela_equivalente_textual',
    rotulo: 'Estrutura linear para leitor de tela e equivalente textual integral não visual',
    requerAcessoNaoVisual: true,
    linguagem: [
      'Redigir comandos independentes de percepção visual direta, sem depender de cor, posição espacial vaga ou observação de figura sem texto.',
    ],
    apresentacao: [
      'Formatar todo o conteúdo em estrutura linear e semântica compatível com leitor de tela.',
      'Fornecer equivalente textual descritivo completo (audiodescrição escrita) para esquemas, fórmulas ou representações.',
    ],
    apresentacaoVisual: [],
    acaoExpressao: [
      'Permitir resposta textual linear, oral ou mediada por tecnologia assistiva.',
    ],
    engajamento: [],
    mediacao: [
      'Realizar leitura mediada ou disponibilizar versão compatível com leitor de tela e material tátil.',
    ],
  },
  surdez: {
    codigoFuncional: 'apoio_estrutura_sintatica_direta',
    rotulo: 'Estrutura sintática em ordem direta e explicitação objetiva de vocabulário-chave',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Estruturar orações em ordem direta (sujeito, verbo e complemento), evitando orações intercaladas longas.',
      'Eliminar trocadilhos, rimas, ambiguidades fonéticas ou expressões idiomáticas não explicadas.',
    ],
    apresentacao: [
      'Explicitar o significado dos termos técnicos essenciais diretamente no texto de apoio.',
    ],
    apresentacaoVisual: [
      'Apoiar conceitos centrais com esquemas visuais diretos e definições objetivas dos termos-chave.',
    ],
    acaoExpressao: [
      'Valorizar a coerência conceitual da resposta escrita ou sinalizada.',
    ],
    engajamento: [],
    mediacao: [
      'Apresentar os conceitos-chave com referência visual ou textual clara antes da resolução.',
    ],
  },
  motora: {
    codigoFuncional: 'apoio_resposta_sem_grafia_extensa',
    rotulo: 'Dispensa de escrita manual extensa e alternativas de resposta por assinalação ou oralidade',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Elaborar comandos objetivos que não dependam de cópia manuscrita longa.',
    ],
    apresentacao: [],
    apresentacaoVisual: [
      'Prever áreas amplas de seleção e marcação nas alternativas.',
    ],
    acaoExpressao: [
      'Dispensar escrita manual fina ou desenhos de precisão, permitindo assinalação direta, associação simples ou resposta oral.',
    ],
    engajamento: [],
    mediacao: [
      'Garantir tempo flexível e aceitar registro assistido, digital ou oral.',
    ],
  },
  dislexia: {
    codigoFuncional: 'apoio_segmentacao_textual_leitura_guiada',
    rotulo: 'Segmentação de parágrafos em blocos curtos e apoio de leitura guiada',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Segmentar textos longos em parágrafos curtos e tópicos objetivos de leitura fluida.',
    ],
    apresentacao: [],
    apresentacaoVisual: [
      'Manter alinhamento à esquerda sem justificar, tipografia sem serifa e espaçamento aberto.',
    ],
    acaoExpressao: [
      'Avaliar o domínio conceitual sem penalizar trocas ortográficas superficiais.',
    ],
    engajamento: [],
    mediacao: [
      'Possibilitar leitura compartilhada ou apoio de áudio para os enunciados.',
    ],
  },
  discalculia: {
    codigoFuncional: 'apoio_raciocinio_numerico_passo_a_passo',
    rotulo: 'Operações passo a passo, representação estruturada de quantidades e consulta a fórmulas',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Estruturar problemas quantitativos com uma única operação explícita por etapa, sem pegadinhas numéricas.',
    ],
    apresentacao: [
      'Explicitar relações entre grandezas e unidades de medida de modo organizado.',
    ],
    apresentacaoVisual: [
      'Apoiar grandezas e sequências numéricas com esquemas estruturados de quantidades.',
    ],
    acaoExpressao: [
      'Permitir consulta a tabelas de fórmulas, tabuada e conversões de unidades durante a resolução.',
    ],
    engajamento: [],
    mediacao: [
      'Conferir a compreensão dos dados numéricos antes da execução do cálculo.',
    ],
  },
  ah_sd: {
    codigoFuncional: 'apoio_aprofundamento_investigativo',
    rotulo: 'Aprofundamento conceitual, investigação aberta e conexões interdisciplinares',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Incluir proposições instigantes que convidem à formulação de hipóteses e justificativas.',
    ],
    apresentacao: [],
    apresentacaoVisual: [],
    acaoExpressao: [
      'Incluir possibilidades de justificativa autoral, comparação de estratégias e múltiplos caminhos de solução.',
    ],
    engajamento: [
      'Conectar o conteúdo curricular a problemas contemporâneos reais e desafios interdisciplinares de aprofundamento.',
    ],
    mediacao: [
      'Estimular argumentação crítica e extensão investigativa além do nível introdutório.',
    ],
  },
  epilepsia: {
    codigoFuncional: 'apoio_estabilidade_visual_ritmo_flexivel',
    rotulo: 'Estabilidade visual estática, pausas programadas e ritmo sem pressão de tempo',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Manter instruções serenas e previsíveis, sem comandos de urgência temporal.',
    ],
    apresentacao: [],
    apresentacaoVisual: [
      'Utilizar exclusivamente elementos estáticos e suaves, vedando padrões contrastantes repetitivos ou efeitos luminosos intermitentes.',
    ],
    acaoExpressao: [
      'Organizar a resolução em etapas com pausas breves previstas e tempo flexível.',
    ],
    engajamento: [],
    mediacao: [
      'Assegurar pausas programadas e retomada tranquila da atividade quando necessário.',
    ],
  },
  ansiedade: {
    codigoFuncional: 'apoio_avaliacao_acolhedora_previsivel',
    rotulo: 'Linguagem acolhedora, critérios transparentes e avaliação sem exposição forçada',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Adotar linguagem acolhedora, neutra e encorajadora, explicando com clareza o que se espera em cada item.',
    ],
    apresentacao: [],
    apresentacaoVisual: [],
    acaoExpressao: [
      'Oferecer formatos de resposta sem exposição pública obrigatória e com tempo adicional.',
    ],
    engajamento: [
      'Apresentar etapas previsíveis que transmitam segurança durante a resolução.',
    ],
    mediacao: [
      'Verificar a compreensão inicial do comando em clima tranquilo e sem pressão de velocidade.',
    ],
  },
  toc: {
    codigoFuncional: 'apoio_revisao_flexivel_foco_conceitual',
    rotulo: 'Revisão sem penalização, foco no conteúdo essencial e dispensa de rigidez estética',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Definir objetivamente o critério de conclusão de cada item para evitar ambiguidade sobre o quanto escrever.',
    ],
    apresentacao: [],
    apresentacaoVisual: [],
    acaoExpressao: [
      'Permitir revisões e pausas sem exigir perfeição caligráfica, estética ou reescritas repetitivas.',
    ],
    engajamento: [],
    mediacao: [
      'Avaliar a apropriação conceitual e antecipar qualquer mudança na estrutura da atividade.',
    ],
  },
  conduta: {
    codigoFuncional: 'apoio_instrucao_objetiva_autonomia_guiada',
    rotulo: 'Expectativas objetivas, etapas curtas verificáveis e escolhas estruturadas',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Emitir enunciados diretos, neutros e consistentes, deixando explícito o objetivo de cada etapa.',
    ],
    apresentacao: [],
    apresentacaoVisual: [],
    acaoExpressao: [
      'Fragmentar a atividade em etapas curtas verificáveis com opções estruturadas de registro.',
    ],
    engajamento: [
      'Valorizar avanços concretos em cada bloco concluído e favorecer senso de autonomia.',
    ],
    mediacao: [
      'Alinhar combinados previamente e realizar mediação individual discreta e construtiva.',
    ],
  },
  outras_condicoes: {
    codigoFuncional: 'apoio_graduacao_etapas_acompanhamento_flexivel',
    rotulo: 'Graduação da tarefa em etapas curtas, mediação próxima e flexibilidade de tempo',
    requerAcessoNaoVisual: false,
    linguagem: [
      'Manter enunciados claros, graduais e bem contextualizados.',
    ],
    apresentacao: [],
    apresentacaoVisual: [],
    acaoExpressao: [
      'Graduar as tarefas em etapas curtas com possibilidade de registro parcial, oral ou mediado.',
    ],
    engajamento: [],
    mediacao: [
      'Conceder flexibilidade de tempo, mediação próxima do professor e acompanhamento evolutivo por etapa.',
    ],
  },
};

export const CATALOGO_APOIOS_FUNCIONAIS = congelarProfundo(DEFINICAO_CATALOGO);

const APOIO_PADRAO_DUA = congelarProfundo({
  codigoFuncional: 'apoio_dua_clareza_acessibilidade',
  rotulo: 'Clareza de enunciados, etapas estruturadas e múltiplos meios de expressão',
  linguagem: ['Redigir enunciados claros, objetivos e sem ambiguidades.'],
  apresentacao: ['Organizar as informações de modo progressivo e legível.'],
  acaoExpressao: ['Permitir demonstração da aprendizagem por diferentes formatos de resposta.'],
  engajamento: ['Contextualizar as questões de forma significativa para o ano escolar.'],
  mediacao: ['Acompanhar a compreensão do comando e oferecer pausas breves se necessário.'],
});

function limparTextoCurto(valor, padrao = '') {
  if (typeof valor !== 'string') return padrao;
  const limpo = valor.trim();
  return limpo || padrao;
}

/**
 * Projeta estritamente os campos pedagógicos permitidos para envio externo à IA.
 * Nunca inclui nome, turma identificável, IDs, diagnósticos, códigos clínicos,
 * nível clínico de suporte, observações do PEI ou hiperfoco livre.
 */
export function projetarContextoPedagogicoIA(params = {}) {
  const origem = params && typeof params === 'object' ? params : {};
  const modo = origem.modo === 'criar' ? 'criar' : 'adaptar';
  const disciplina = limparTextoCurto(origem.disciplina, 'Geral');
  const anoEscolar = limparTextoCurto(origem.anoEscolar, 'Ensino Regular');
  const habilidadeBNCC = limparTextoCurto(origem.habilidadeBNCC, '');
  const conteudoBase = typeof origem.conteudoBase === 'string' ? origem.conteudoBase : '';
  const tema = typeof origem.tema === 'string' ? origem.tema : '';

  const quantidadeBruta =
    origem.quantidadeQuestoes !== undefined
      ? origem.quantidadeQuestoes
      : modo === 'criar'
        ? 5
        : 'todas';
  const quantidadeQuestoes =
    quantidadeBruta === 'todas'
      ? 'todas'
      : Math.max(1, Math.min(50, Number.parseInt(quantidadeBruta, 10) || 5));

  const tiposQuestoes = Array.isArray(origem.tiposQuestoes)
    ? Array.from(
        new Set(
          origem.tiposQuestoes
            .filter((t) => typeof t === 'string')
            .map((t) => t.trim())
            .filter((t) => TIPOS_QUESTOES_PERMITIDOS.includes(t))
        )
      )
    : [];

  const listaNecessidadesBruta = Array.isArray(origem.aluno?.necessidades)
    ? origem.aluno.necessidades
    : Array.isArray(origem.necessidades)
      ? origem.necessidades
      : [];

  const chavesReconhecidas = Array.from(
    new Set(
      listaNecessidadesBruta
        .filter((item) => typeof item === 'string')
        .map((item) => item.toLowerCase().trim())
        .filter((chave) => Object.prototype.hasOwnProperty.call(CATALOGO_APOIOS_FUNCIONAIS, chave))
    )
  );

  const acessoNaoVisual = chavesReconhecidas.some(
    (chave) => CATALOGO_APOIOS_FUNCIONAIS[chave].requerAcessoNaoVisual
  );

  const apoios =
    chavesReconhecidas.length > 0
      ? chavesReconhecidas.map((chave) => CATALOGO_APOIOS_FUNCIONAIS[chave])
      : [APOIO_PADRAO_DUA];

  const linguagem = new Set();
  const apresentacao = new Set();
  const acaoExpressao = new Set();
  const engajamento = new Set();
  const mediacao = new Set();
  const sinergias = [];
  const resolucaoConflitos = [];

  for (const apoio of apoios) {
    for (const item of apoio.linguagem || []) linguagem.add(item);
    for (const item of apoio.apresentacao || []) apresentacao.add(item);
    if (!acessoNaoVisual) {
      for (const item of apoio.apresentacaoVisual || []) apresentacao.add(item);
    }
    for (const item of apoio.acaoExpressao || []) acaoExpressao.add(item);
    for (const item of apoio.engajamento || []) engajamento.add(item);
    for (const item of apoio.mediacao || []) mediacao.add(item);
  }

  if (chavesReconhecidas.includes('tea') && chavesReconhecidas.includes('di')) {
    sinergias.push(
      'Combinar instruções literais numeradas com períodos curtos na ordem direta e exemplos concretos.'
    );
  }

  if (
    !acessoNaoVisual &&
    chavesReconhecidas.includes('baixa_visao') &&
    chavesReconhecidas.includes('motora')
  ) {
    sinergias.push(
      'Associar legibilidade ampliada de alto contraste a áreas expandidas de assinalação sem escrita manual extensa.'
    );
  }

  if (acessoNaoVisual) {
    resolucaoConflitos.push(
      'Prioridade de acesso não visual: estruturar todo o conteúdo de forma linear para leitor de tela, converter apoios visuais em equivalente textual completo e eliminar comandos que dependam apenas de imagem ou cor.'
    );
  }

  return {
    modo,
    disciplina,
    anoEscolar,
    habilidadeBNCC,
    conteudoBase,
    tema,
    quantidadeQuestoes,
    tiposQuestoes,
    acessoNaoVisual,
    apoiosSelecionados: apoios.map((apoio) => apoio.rotulo),
    diretrizes: {
      linguagem: Array.from(linguagem),
      apresentacao: Array.from(apresentacao),
      acaoExpressao: Array.from(acaoExpressao),
      engajamento: Array.from(engajamento),
      mediacao: Array.from(mediacao),
      sinergias,
      resolucaoConflitos,
    },
  };
}

/**
 * Reconstrói localmente os dados mínimos de associação do aluno para retorno à interface,
 * exclusivamente a partir do contexto local da requisição autenticada (nunca da resposta da IA).
 */
export function construirAlunoAssociacaoLocal(alunoBruto, necessidadesFallback = []) {
  const origem = alunoBruto && typeof alunoBruto === 'object' && !Array.isArray(alunoBruto) ? alunoBruto : {};
  const fonteNecessidades = Array.isArray(origem.necessidades)
    ? origem.necessidades
    : Array.isArray(necessidadesFallback)
      ? necessidadesFallback
      : [];

  const necessidades = fonteNecessidades
    .map((item) => textoSeguro(item))
    .filter((item) => typeof item === 'string' && item.trim() !== '');

  const nomeSeguro = origem.nome !== undefined ? textoSeguro(origem.nome) : undefined;

  return {
    ...(nomeSeguro !== undefined ? { nome: nomeSeguro } : {}),
    necessidades,
  };
}
