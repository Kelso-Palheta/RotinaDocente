import { falha } from './comum';
import { obterModalidade } from './modalidades';
import { rejeitarPlaceholders } from './questoes';

export const FORMATOS_VARIANTES = Object.freeze([
  'multipla_escolha',
  'pares',
  'ordenacao',
  'resposta_aberta',
]);

export const FORMATOS_OBJETIVOS_JOGOS = Object.freeze([
  'multipla_escolha',
  'pares',
  'ordenacao',
]);

export const STATUS_VARIANTE = Object.freeze([
  'pronta',
  'aguardando_revisao',
  'pendente',
  'gerando',
  'falha',
  'contexto_insuficiente',
]);

function serializar(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(serializar).join(',')}]`;
  return `{${Object.keys(v)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${serializar(v[k])}`)
    .join(',')}}`;
}

export function hashFonteQuestao(questao) {
  const nucleo = {
    tipo: questao?.tipo || '',
    dificuldade: questao?.dificuldade || '',
    disciplina: questao?.disciplina || '',
    anoEscolar: questao?.anoEscolar || '',
    conteudo: questao?.conteudo || '',
    enunciado: questao?.enunciado || '',
    alternativas: questao?.alternativas || null,
    pares: questao?.pares || null,
    itens: questao?.itens || null,
    criterioOrdenacao: questao?.criterioOrdenacao || null,
    respostaCorreta: questao?.respostaCorreta ?? null,
    imagem: questao?.imagem ?? null,
    explicacao: questao?.explicacao || '',
  };
  const txt = serializar(nucleo);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < txt.length; i += 1) {
    const c = txt.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function validarPadraoQuatroAlternativas(questao, { exigirQuatro = true } = {}) {
  if (!questao || questao.tipo !== 'multipla_escolha') return;
  const alts = questao.alternativas || [];
  if (exigirQuatro && alts.length !== 4) {
    throw falha(422, 'Novas questões de múltipla escolha devem ter exatamente 4 alternativas (A–D).');
  }
  if (alts.length < 2) {
    throw falha(422, 'Múltipla escolha requer ao menos 2 alternativas.');
  }
  const textos = alts.map((a) => String(a?.texto ?? '').trim());
  if (textos.some((t) => !t)) {
    throw falha(422, 'Nenhuma alternativa pode ficar vazia.');
  }
  rejeitarPlaceholders(textos);
  const unicos = new Set(textos.map((t) => t.toLowerCase()));
  if (unicos.size !== textos.length) {
    throw falha(422, 'As alternativas não podem ser repetidas.');
  }
  const ids = new Set(alts.map((a) => String(a?.id ?? '')));
  if (!ids.has(String(questao.respostaCorreta ?? ''))) {
    throw falha(422, 'A alternativa correta deve corresponder a um ID válido.');
  }
}

function textoCartaLado(lado) {
  if (typeof lado === 'string') return lado.trim();
  if (lado && typeof lado === 'object') return String(lado.texto ?? '').trim();
  return '';
}

export function extrairDadosFormato(questao) {
  if (questao.tipo === 'multipla_escolha') {
    return {
      enunciado: questao.enunciado || '',
      alternativas: (questao.alternativas || []).map((a) => ({ id: a.id, texto: a.texto })),
      respostaCorreta: String(questao.respostaCorreta ?? ''),
      explicacao: questao.explicacao || '',
    };
  }
  if (questao.tipo === 'pares') {
    return {
      enunciado: questao.enunciado || '',
      pares: (questao.pares || []).map((p) => ({
        id: p.id,
        esquerda: p.esquerda,
        direita: p.direita,
      })),
      respostaCorreta: questao.respostaCorreta ?? {},
      explicacao: questao.explicacao || '',
    };
  }
  if (questao.tipo === 'ordenacao') {
    return {
      enunciado: questao.enunciado || '',
      ...(questao.criterioOrdenacao ? { criterioOrdenacao: String(questao.criterioOrdenacao) } : {}),
      itens: (questao.itens || []).map((it) => ({
        id: it.id,
        texto: it.texto,
      })),
      respostaCorreta: Array.isArray(questao.respostaCorreta) ? [...questao.respostaCorreta] : [],
      explicacao: questao.explicacao || '',
    };
  }
  return {
    enunciado: questao.enunciado || '',
    respostaCorreta: String(questao.respostaCorreta ?? ''),
    explicacao: questao.explicacao || '',
  };
}

function derivarMultiplaDePares(questao) {
  const pares = questao.pares || [];
  if (pares.length < 4) return null;
  const altsBase = pares.slice(0, 4);
  const textosDireita = altsBase.map((p) => textoCartaLado(p.direita));
  const textosEsquerda = altsBase.map((p) => textoCartaLado(p.esquerda));
  if (textosDireita.some((t) => !t) || textosEsquerda.some((t) => !t)) return null;
  const textosDistintos = new Set(textosDireita.map((t) => t.toLowerCase()));
  if (textosDistintos.size < 4) return null;
  const letras = ['A', 'B', 'C', 'D'];
  return {
    enunciado: `${questao.enunciado} Qual opção corresponde a "${textosEsquerda[0]}"?`,
    alternativas: textosDireita.map((texto, idx) => ({ id: letras[idx], texto })),
    respostaCorreta: 'A',
    explicacao:
      questao.explicacao ||
      `"${textosEsquerda[0]}" corresponde diretamente a "${textosDireita[0]}".`,
  };
}

function derivarMultiplaDeOrdenacao(questao) {
  const itensBrutos = questao.itens || [];
  const criterio = String(questao.criterioOrdenacao || '').trim();
  if (itensBrutos.length < 4 || !criterio) return null;
  const mapaItens = new Map(itensBrutos.map((it) => [String(it.id), it]));
  const ordenados = Array.isArray(questao.respostaCorreta) && questao.respostaCorreta.length >= 4
    ? questao.respostaCorreta.map((id) => mapaItens.get(String(id))).filter(Boolean)
    : itensBrutos;
  if (ordenados.length < 4) return null;
  const altsBase = ordenados.slice(0, 4);
  const textosDistintos = new Set(altsBase.map((it) => String(it.texto || '').trim().toLowerCase()));
  if (textosDistintos.size < 4) return null;
  const letras = ['A', 'B', 'C', 'D'];
  return {
    enunciado: `Considerando "${criterio}", qual item ocupa a primeira posição?`,
    alternativas: altsBase.map((it, idx) => ({ id: letras[idx], texto: String(it.texto).trim() })),
    respostaCorreta: 'A',
    explicacao:
      questao.explicacao ||
      `Segundo o critério (${criterio}), "${altsBase[0].texto}" vem em primeiro lugar.`,
  };
}

export function gerarVariantesDeterministicas(questao) {
  const rev = Number(questao?.revision || 1);
  const hashFonte = hashFonteQuestao(questao);
  const revisada = questao?.status === 'revisada';
  const variantes = {};

  variantes[questao.tipo] = {
    formato: questao.tipo,
    status: revisada ? 'pronta' : 'aguardando_revisao',
    origem: 'original',
    revisaoFonte: rev,
    hashFonte,
    aprovada: revisada,
    motivoPendencia: '',
    dados: extrairDadosFormato(questao),
  };

  if (questao.tipo !== 'multipla_escolha') {
    const mcDados =
      questao.tipo === 'pares'
        ? derivarMultiplaDePares(questao)
        : questao.tipo === 'ordenacao'
        ? derivarMultiplaDeOrdenacao(questao)
        : null;
    if (mcDados) {
      variantes.multipla_escolha = {
        formato: 'multipla_escolha',
        status: 'aguardando_revisao',
        origem: 'deterministica',
        revisaoFonte: rev,
        hashFonte,
        aprovada: false,
        motivoPendencia: '',
        dados: mcDados,
      };
    } else {
      variantes.multipla_escolha = {
        formato: 'multipla_escolha',
        status: 'contexto_insuficiente',
        origem: 'deterministica',
        revisaoFonte: rev,
        hashFonte,
        aprovada: false,
        motivoPendencia:
          'São necessários ao menos 4 itens/distratores distintos ou geração assistida para 4 alternativas (A–D).',
        dados: null,
      };
    }
  }

  if (questao.tipo !== 'pares') {
    variantes.pares = {
      formato: 'pares',
      status: 'pendente',
      origem: 'deterministica',
      revisaoFonte: rev,
      hashFonte,
      aprovada: false,
      motivoPendencia: 'Aguardando preparação de relações conceituais válidas para pares.',
      dados: null,
    };
  }

  if (questao.tipo !== 'ordenacao') {
    variantes.ordenacao = {
      formato: 'ordenacao',
      status: 'contexto_insuficiente',
      origem: 'deterministica',
      revisaoFonte: rev,
      hashFonte,
      aprovada: false,
      motivoPendencia:
        'Ordenação exige critério cronológico, causal ou sequencial explícito; não inferido automaticamente.',
      dados: null,
    };
  }

  return {
    familiaId: questao.familiaId || questao.id,
    origemQuestaoId: questao.origemQuestaoId || questao.id,
    hashFonte,
    variantes,
  };
}

export function resolverQuestaoParaModalidade(
  questao,
  modalidade,
  { exigirAprovada = true } = {}
) {
  if (!questao) return null;
  const mod = obterModalidade(modalidade);
  const originalOk =
    mod.tiposQuestoes.includes(questao.tipo) &&
    (!exigirAprovada || questao.status === 'revisada');
  if (originalOk) {
    return { questao, origemVariante: 'original', formato: questao.tipo };
  }

  const variantes = questao.variantes;
  if (!variantes || typeof variantes !== 'object') return null;
  const hashAtual = hashFonteQuestao(questao);
  const revAtual = Number(questao.revision || 1);

  for (const formatoAceito of mod.tiposQuestoes) {
    const v = variantes[formatoAceito];
    if (!v || !v.dados) continue;
    if (Number(v.revisaoFonte) !== revAtual || v.hashFonte !== hashAtual) continue;
    if (v.status !== 'pronta') continue;
    if (exigirAprovada && !v.aprovada) continue;
    if (formatoAceito === 'multipla_escolha') {
      try {
        validarPadraoQuatroAlternativas(
          { tipo: 'multipla_escolha', ...v.dados },
          { exigirQuatro: false }
        );
      } catch {
        continue;
      }
    }
    const {
      alternativas: _a,
      pares: _p,
      itens: _i,
      criterioOrdenacao: _c,
      ...baseLimpa
    } = questao;
    return {
      questao: {
        ...baseLimpa,
        tipo: formatoAceito,
        ...v.dados,
        imagem: questao.imagem || null,
        familiaId: questao.familiaId || questao.id,
        origemQuestaoId: questao.id,
        varianteOrigem: v.origem,
      },
      origemVariante: v.origem,
      formato: formatoAceito,
    };
  }
  return null;
}

export function prepararPreviaRetroativaAcervo(questoes = []) {
  const resumoPorTipo = { multipla_escolha: 0, pares: 0, ordenacao: 0, resposta_aberta: 0 };
  const itens = (questoes || []).map((q) => {
    if (resumoPorTipo[q.tipo] !== undefined) resumoPorTipo[q.tipo] += 1;
    const gerada = gerarVariantesDeterministicas(q);
    const formatosFaltantes = FORMATOS_OBJETIVOS_JOGOS.filter((fmt) => {
      const v = q.variantes?.[fmt] || gerada.variantes[fmt];
      return !v || v.status !== 'pronta' || !v.aprovada;
    });
    const precisaComplementoQuatroAlternativas =
      q.tipo === 'multipla_escolha' && (q.alternativas?.length || 0) < 4;

    return {
      id: q.id,
      tipoOriginal: q.tipo,
      statusOriginal: q.status,
      formatosFaltantes,
      precisaComplementoQuatroAlternativas,
      statusSugerido: gerada.variantes,
    };
  });

  return {
    totalOriginais: itens.length,
    resumoPorTipo,
    itens,
  };
}
