/** Validação pura de respostas e cálculo de hash canônico (sem conversão em nota). */
import {
  falhaFormulario,
  LIMITE_TEXTO_CURTO,
  LIMITE_TEXTO_LONGO,
} from './estados';
import { hashCanonicoTexto } from './modelo';

const PADRAO_HTML_JS = /<\s*\/?\s*(script|iframe|object|embed|svg|style)\b|javascript:|on\w+\s*=/i;

function validarTextoResposta(valor, max, obrigatoria, permitirParcial, enunciado) {
  if (typeof valor !== 'string') {
    throw falhaFormulario(422, `Resposta textual inválida em "${enunciado}".`);
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(valor)) {
    throw falhaFormulario(422, `Caracteres inválidos em "${enunciado}".`);
  }
  if (PADRAO_HTML_JS.test(valor)) {
    throw falhaFormulario(422, `Conteúdo não permitido em "${enunciado}".`);
  }
  const limpo = valor.trim();
  if (limpo.length > max) {
    throw falhaFormulario(422, `Resposta excede ${max} caracteres em "${enunciado}".`);
  }
  if (!limpo) {
    if (!permitirParcial && obrigatoria) {
      throw falhaFormulario(422, `Pergunta obrigatória não respondida: ${enunciado}`);
    }
    return undefined;
  }
  return limpo;
}

function validarPerguntaIndividual(pergunta, bruto, permitirParcial) {
  if (bruto === undefined || bruto === null) {
    if (!permitirParcial && pergunta.obrigatoria) {
      throw falhaFormulario(422, `Pergunta obrigatória não respondida: ${pergunta.enunciado}`);
    }
    return undefined;
  }

  switch (pergunta.tipo) {
    case 'texto_curto':
      return validarTextoResposta(bruto, LIMITE_TEXTO_CURTO, pergunta.obrigatoria, permitirParcial, pergunta.enunciado);

    case 'texto_longo':
      return validarTextoResposta(bruto, LIMITE_TEXTO_LONGO, pergunta.obrigatoria, permitirParcial, pergunta.enunciado);

    case 'selecao_unica': {
      if (typeof bruto !== 'string' || !bruto) {
        if (!permitirParcial && pergunta.obrigatoria) {
          throw falhaFormulario(422, `Selecione uma opção em: ${pergunta.enunciado}`);
        }
        if (bruto === '') return undefined;
        throw falhaFormulario(422, `Opção inválida em "${pergunta.enunciado}".`);
      }
      const existe = (pergunta.opcoes || []).some((op) => op.id === bruto);
      if (!existe) {
        throw falhaFormulario(422, `Opção inexistente em "${pergunta.enunciado}".`);
      }
      return bruto;
    }

    case 'selecao_multipla': {
      if (!Array.isArray(bruto)) {
        throw falhaFormulario(422, `Seleção múltipla inválida em "${pergunta.enunciado}".`);
      }
      if (bruto.length === 0) {
        if (!permitirParcial && pergunta.obrigatoria) {
          throw falhaFormulario(422, `Selecione ao menos uma opção em: ${pergunta.enunciado}`);
        }
        return undefined;
      }
      const mapaOpcoes = new Map((pergunta.opcoes || []).map((op) => [op.id, op]));
      const vistos = new Set();
      let temExclusiva = false;
      for (const item of bruto) {
        if (typeof item !== 'string' || !mapaOpcoes.has(item)) {
          throw falhaFormulario(422, `Opção inexistente em "${pergunta.enunciado}".`);
        }
        if (vistos.has(item)) {
          throw falhaFormulario(422, `Opção repetida em "${pergunta.enunciado}".`);
        }
        vistos.add(item);
        if (mapaOpcoes.get(item).exclusiva) temExclusiva = true;
      }
      if (temExclusiva && vistos.size > 1) {
        throw falhaFormulario(422, `Opção exclusiva não pode ser combinada em "${pergunta.enunciado}".`);
      }
      return [...vistos];
    }

    case 'escala': {
      if (typeof bruto === 'object' && !Array.isArray(bruto)) {
        const chaves = Object.keys(bruto);
        if (chaves.length === 1 && bruto.naoSeAplica === true) {
          if (!pergunta.permiteNaoSeAplica) {
            throw falhaFormulario(422, `"Não se aplica" não permitido em "${pergunta.enunciado}".`);
          }
          return { naoSeAplica: true };
        }
        throw falhaFormulario(422, `Valor de escala inválido em "${pergunta.enunciado}".`);
      }
      if (typeof bruto !== 'number' || !Number.isInteger(bruto) || bruto < 1 || bruto > 5) {
        throw falhaFormulario(422, `Escala deve ser inteiro de 1 a 5 em "${pergunta.enunciado}".`);
      }
      return bruto;
    }

    case 'autoavaliacao': {
      if (typeof bruto !== 'number' || !Number.isFinite(bruto)) {
        throw falhaFormulario(422, `Autoavaliação deve ser número finito em "${pergunta.enunciado}".`);
      }
      if (bruto < 0 || bruto > 10) {
        throw falhaFormulario(422, `Autoavaliação deve estar entre 0 e 10 em "${pergunta.enunciado}".`);
      }
      const escalado = bruto * 100;
      if (Math.abs(escalado - Math.round(escalado)) > 1e-7) {
        throw falhaFormulario(422, `Autoavaliação aceita no máximo 2 casas decimais em "${pergunta.enunciado}".`);
      }
      return Math.round(escalado) / 100;
    }

    default:
      throw falhaFormulario(422, 'Tipo de pergunta desconhecido.');
  }
}

export function validarRespostas(formulario, respostasEntrada, { permitirParcial = false } = {}) {
  if (!respostasEntrada || typeof respostasEntrada !== 'object' || Array.isArray(respostasEntrada)) {
    throw falhaFormulario(422, 'Respostas devem ser um objeto.');
  }
  const perguntas = (formulario?.secoes || []).flatMap((s) => s.perguntas || []);
  const idsValidos = new Set(perguntas.map((p) => p.id));

  for (const chave of Object.keys(respostasEntrada)) {
    if (!idsValidos.has(chave)) {
      throw falhaFormulario(422, `Pergunta inexistente no formulário: ${chave}`);
    }
  }

  const normalizadas = {};
  for (const pergunta of perguntas) {
    const valor = validarPerguntaIndividual(pergunta, respostasEntrada[pergunta.id], permitirParcial);
    if (valor !== undefined) {
      normalizadas[pergunta.id] = valor;
    }
  }
  return normalizadas;
}

export function hashRespostasNormalizadas(respostasNormalizadas) {
  return hashCanonicoTexto(respostasNormalizadas || {});
}
