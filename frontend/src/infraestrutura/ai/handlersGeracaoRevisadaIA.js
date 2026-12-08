import {redigirDadosIA} from '@/infraestrutura/ai/redigirSegredoResposta';
import {respostaErroCofreIA} from '@/infraestrutura/ai/errosCofreHTTP';
import {resolverConfiguracaoCofreIA} from '@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA';
/**
 * Handlers HTTP — IA-03 B2.1: Fronteira de Verificação da Cópia Textual Revisada
 * Camada: src/infraestrutura/ai/
 */

import { callAI, extractUserAIConfigFromHeaders } from '@/lib/ai-provider-central';
import { generateCorrection } from '@/lib/redacao/ai-provider';
import { extractScore } from '@/lib/redacao/scores';
import { AdaptacaoPromptBuilder } from '@/dominio/adaptacoes/AdaptacaoPromptBuilder';
import { construirAlunoAssociacaoLocal } from '@/dominio/adaptacoes/ContextoPedagogicoIA';
import {
  normalizarRespostaGeracao,
  textoSeguro,
} from '@/dominio/adaptacoes/RespostaGeracaoAdaptada';
import {
  validarDeclaracaoRevisaoRedacao,
  validarDeclaracaoRevisaoAdaptacoes,
} from '@/dominio/ai/revisaoConteudoIA';
import { extrairJsonIA } from '@/utils/extrairJsonIA';
import { autenticarDocenteIA, respostaJsonPrivadaIA } from './acessoDocenteIA';

function montarRespostaLocalAdaptacao(
  bruta,
  { disciplina, anoEscolar, alunoLocal, versaoVisual }
) {
  const normalizada = normalizarRespostaGeracao(bruta);
  return {
    sucesso: true,
    titulo: normalizada.titulo ?? `Atividade Adaptada: ${textoSeguro(disciplina) || 'Geral'}`,
    disciplina: normalizada.disciplina ?? (textoSeguro(disciplina) || 'Geral'),
    anoEscolar: normalizada.anoEscolar ?? (textoSeguro(anoEscolar) || 'Ensino Regular'),
    aluno: alunoLocal,
    diretrizesHarmonizadas: normalizada.diretrizesHarmonizadas,
    atividadeAdaptada: normalizada.atividadeAdaptada,
    guiaMediacao: normalizada.guiaMediacao,
    ...(versaoVisual === 2 ? { versaoVisual: 2 } : {}),
  };
}

export function criarHandlerCorrigir({ exigirRevisaoConteudo = false } = {}) {
  return async function POST(request) {
    let segredoResposta=null;
    const responder=(dados,...opcoes)=>respostaJsonPrivadaIA(redigirDadosIA(dados,segredoResposta),...opcoes);
    const auth = await autenticarDocenteIA(request);
    if (!auth.autenticado) {
      return auth.resposta;
    }

    let providerLog = 'desconhecido';
    try {
      const userConfig = await resolverConfiguracaoCofreIA(request, extractUserAIConfigFromHeaders(request.headers), auth.usuario);
      segredoResposta=userConfig?.apiKey || null;
      providerLog = userConfig?.provider || 'desconhecido';

      if (!userConfig || !userConfig.apiKey) {
        return responder(
          {
            error: 'AI_KEY_REQUIRED',
            message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
          },
          400
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return responder({ error: 'Corpo JSON inválido.' }, 400);
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return responder({ error: 'Dados da redação inválidos.' }, 400);
      }

      const {
        text,
        imageBase64,
        studentName,
        studentClass,
        essayTheme,
        depth,
        competencies,
        loginAluno,
        motivatorText,
      } = body;

      const strings = { text, imageBase64, motivatorText, studentName, studentClass, essayTheme };
      if (
        Object.values(strings).some(
          (value) => value !== undefined && value !== null && typeof value !== 'string'
        )
      ) {
        return responder(
          { error: 'Texto, imagem e identificação devem ser textos.' },
          400
        );
      }
      if ((motivatorText?.length || 0) > 25000) {
        return responder(
          { error: 'Texto motivador excede o limite de 25.000 caracteres.' },
          400
        );
      }
      if (depth !== undefined && !['basic', 'analyzed', 'deep'].includes(depth)) {
        return responder({ error: 'Profundidade de avaliação inválida.' }, 400);
      }
      if (competencies !== undefined) {
        const parts = Array.isArray(competencies)
          ? competencies
          : typeof competencies === 'string'
            ? competencies.split(/[,;\s]+/).filter(Boolean)
            : [];
        if (
          !parts.length ||
          !parts.every(
            (value) => typeof value === 'string' && /^(c[1-5]|[1-5]|todas|completa)$/i.test(value)
          )
        ) {
          return responder(
            { error: 'Selecione competências válidas de C1 a C5.' },
            400
          );
        }
      }

      if (text && typeof text === 'string' && text.length > 25000) {
        return responder(
          { error: 'Texto da redação excede o limite máximo permitido (25.000 caracteres).' },
          400
        );
      }

      if (imageBase64 && typeof imageBase64 === 'string' && imageBase64.length > 10000000) {
        return responder({ error: 'Imagem excede o limite máximo de 8MB.' }, 400);
      }

      let payloadCorrecao;
      let competenciasAvaliadas = competencies;

      if (exigirRevisaoConteudo || body.revisaoConteudo !== undefined) {
        const validacao = validarDeclaracaoRevisaoRedacao(body);
        if (!validacao.ok) {
          const status = validacao.codigo === 'DIRECT_IMAGE_REQUIRES_B2_2' ? 409 : 400;
          return responder(
            { error: validacao.codigo, message: validacao.erro },
            status
          );
        }
        competenciasAvaliadas = validacao.snapshot.opcoes.competencias;
        payloadCorrecao = {
          text: validacao.snapshot.campos.texto,
          essayTheme: validacao.snapshot.campos.tema,
          motivatorText: validacao.snapshot.campos.motivador,
          depth: validacao.snapshot.opcoes.depth,
          competencies: validacao.snapshot.opcoes.competencias,
          userConfig,
        };
      } else {
        if (!text?.trim() && !imageBase64?.trim()) {
          return responder(
            { error: 'Você precisa enviar um texto ou uma imagem da redação.' },
            400
          );
        }
        const cleanTheme = essayTheme ? String(essayTheme).slice(0, 500) : 'Tema Livre';
        payloadCorrecao = {
          text,
          imageBase64,
          essayTheme: cleanTheme,
          depth,
          competencies,
          motivatorText,
          userConfig,
        };
      }

      const result = await generateCorrection(payloadCorrecao);
      const scores = result ? extractScore(result, { competencies: competenciasAvaliadas }) : null;

      if (!scores) {
        return responder(
          {
            error: 'INVALID_ENEM_SCORES',
            message:
              'A IA retornou notas incompletas ou inconsistentes. Revise a avaliação antes de salvar.',
          },
          422
        );
      }
      return responder({ result, scores, login: loginAluno }, 200);
    } catch (error) {
      const erroCofre = respostaErroCofreIA(error);
      if (erroCofre) return erroCofre;
      if (error?.code === 'AI_KEY_REQUIRED') {
        return responder(
          {
            error: 'AI_KEY_REQUIRED',
            message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
          },
          400
        );
      }
      console.error('[/api/corrigir] Falha ao processar correção:', { provider: providerLog });
      return responder(
        {
          error:
            'Não foi possível realizar a correção no momento. Verifique sua chave de IA e tente novamente.',
        },
        500
      );
    }
  };
}

export function criarHandlerAdaptacoesGerar({ exigirRevisaoConteudo = true } = {}) {
  return async function POST(request) {
    let segredoResposta=null;
    const responder=(dados,...opcoes)=>respostaJsonPrivadaIA(redigirDadosIA(dados,segredoResposta),...opcoes);
    const auth = await autenticarDocenteIA(request);
    if (!auth.autenticado) {
      return auth.resposta;
    }

    let providerLog = 'desconhecido';
    let modoLog = 'adaptar';
    try {
      const userConfig = await resolverConfiguracaoCofreIA(request, extractUserAIConfigFromHeaders(request.headers), auth.usuario);
      segredoResposta=userConfig?.apiKey || null;
      providerLog = userConfig?.provider || 'desconhecido';

      if (!userConfig || !userConfig.apiKey) {
        return responder(
          {
            error: 'AI_KEY_REQUIRED',
            message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
          },
          400
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return responder({ error: 'Corpo JSON inválido.' }, 400);
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return responder({ error: 'Corpo JSON inválido.' }, 400);
      }

      const {
        modo = 'adaptar',
        conteudoBase = '',
        tema = '',
        habilidadeBNCC = '',
        disciplina = 'Geral',
        anoEscolar = 'Ensino Regular',
        aluno = {},
        quantidadeQuestoes = modo === 'criar' ? 5 : 'todas',
        tiposQuestoes = [],
      } = body;

      if (!['adaptar', 'criar'].includes(modo)) {
        return responder(
          { error: 'Modo inválido. Deve ser "adaptar" ou "criar".' },
          400
        );
      }
      modoLog = modo;

      const necessidades = aluno?.necessidades || body.necessidades || [];
      if (!Array.isArray(necessidades) || necessidades.length === 0) {
        return responder(
          { error: 'Ao menos uma necessidade/deficiência deve ser selecionada.' },
          400
        );
      }

      if (modo === 'adaptar' && !conteudoBase?.trim()) {
        return responder(
          { error: 'Conteúdo base da atividade é obrigatório para o modo adaptação.' },
          400
        );
      }

      if (modo === 'criar' && !tema?.trim()) {
        return responder(
          { error: 'Tema da atividade é obrigatório para o modo criação.' },
          400
        );
      }

      let dadosPrompt = {
        modo,
        conteudoBase,
        tema,
        habilidadeBNCC,
        disciplina,
        anoEscolar,
        necessidades,
        quantidadeQuestoes,
        tiposQuestoes,
      };
      let disciplinaEfetiva = disciplina;
      let anoEscolarEfetivo = anoEscolar;
      let quantidadeEfetiva = quantidadeQuestoes;

      if (exigirRevisaoConteudo || body.revisaoConteudo !== undefined) {
        const validacao = validarDeclaracaoRevisaoAdaptacoes(body);
        if (!validacao.ok) {
          return responder(
            { error: validacao.codigo, message: validacao.erro },
            400
          );
        }
        const { campos, opcoes } = validacao.snapshot;
        disciplinaEfetiva = campos.disciplina;
        anoEscolarEfetivo = campos.anoEscolar;
        quantidadeEfetiva = opcoes.quantidadeQuestoes;
        dadosPrompt = {
          modo: opcoes.modo,
          conteudoBase: campos.conteudoBase,
          tema: campos.tema,
          habilidadeBNCC: campos.habilidadeBNCC,
          disciplina: campos.disciplina,
          anoEscolar: campos.anoEscolar,
          necessidades,
          quantidadeQuestoes: opcoes.quantidadeQuestoes,
          tiposQuestoes: opcoes.tiposQuestoes,
        };
      }

      const alunoLocal = construirAlunoAssociacaoLocal(aluno, necessidades);
      const prompt = AdaptacaoPromptBuilder.construir(dadosPrompt);

      const aiResponseText = await callAI({
        systemPrompt:
          'Você é um especialista em DUA (Desenho Universal para a Aprendizagem) e Educação Inclusiva. Responda estritamente em formato JSON válido.',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        maxTokens: 8192,
        userConfig,
      });

      let cleanJson = aiResponseText.trim();
      if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
      }

      let parsedResult;
      try {
        parsedResult = extrairJsonIA(cleanJson);
      } catch {
        if (body.versaoVisual === 2) {
          return responder(
            {
              error:
                'A IA retornou uma atividade incompleta ou inválida. O formulário foi preservado; tente novamente.',
            },
            502
          );
        }
        console.warn('[/api/adaptacoes/gerar] Resposta da IA fora do formato JSON esperado.');
        return responder(
          montarRespostaLocalAdaptacao(
            {
              sucesso: true,
              titulo: `Atividade Adaptada: ${disciplinaEfetiva}`,
              disciplina: disciplinaEfetiva,
              anoEscolar: anoEscolarEfetivo,
              atividadeAdaptada: {
                instrucoesAluno: 'Leia com atenção a atividade abaixo:',
                questoes: [
                  {
                    numero: 1,
                    enunciado: cleanJson,
                    tipo: 'discursiva_curta',
                    alternativas: [],
                  },
                ],
              },
              guiaMediacao: {
                objetivoPedagogicoInalterado:
                  'Desenvolver a habilidade proposta com apoio do mediador.',
                tempoEstimado: '30 minutos.',
                passoAPassoProfessor: [
                  'Acompanhe a leitura e auxilie na compreensão dos enunciados.',
                ],
                antecipacaoComportamental: 'Ofereça pausas se necessário.',
                criteriosAvaliacaoFlexibilizada: 'Aceitar respostas orais ou parciais.',
              },
            },
            { disciplina: disciplinaEfetiva, anoEscolar: anoEscolarEfetivo, alunoLocal }
          ),
          200
        );
      }

      const normalizada = montarRespostaLocalAdaptacao(parsedResult, {
        disciplina: disciplinaEfetiva,
        anoEscolar: anoEscolarEfetivo,
        alunoLocal,
        versaoVisual: body.versaoVisual,
      });
      if (body.versaoVisual === 2) {
        const questoes = normalizada.atividadeAdaptada.questoes;
        const guia = normalizada.guiaMediacao;
        const invalida =
          !questoes.length ||
          questoes.length > 50 ||
          (quantidadeEfetiva !== 'todas' && questoes.length !== Number(quantidadeEfetiva)) ||
          questoes.some(
            (q) =>
              !q.enunciado?.trim() ||
              ![
                'multipla_escolha',
                'associacao',
                'verdadeiro_falso',
                'discursiva_curta',
                'discursiva',
              ].includes(q.tipo) ||
              (q.tipo === 'multipla_escolha' &&
                (!q.alternativas?.length ||
                  typeof q.gabarito !== 'string' ||
                  !/^[A-Z]$/.test(q.gabarito) ||
                  !q.alternativas.some((_, i) => String.fromCharCode(65 + i) === q.gabarito)))
          ) ||
          !guia.objetivoPedagogicoInalterado?.trim() ||
          !guia.passoAPassoProfessor?.length;
        if (invalida) {
          return responder(
            {
              error:
                'A atividade retornada precisa de questões completas, gabarito válido e guia de mediação. Tente gerar novamente; seu material foi preservado.',
            },
            502
          );
        }
      }
      return responder(normalizada, 200);
    } catch (error) {
      const erroCofre = respostaErroCofreIA(error);
      if (erroCofre) return erroCofre;
      if (error?.code === 'AI_KEY_REQUIRED') {
        return responder(
          {
            error: 'AI_KEY_REQUIRED',
            message: 'Você precisa conectar sua chave de IA para utilizar este recurso.',
          },
          400
        );
      }
      console.error('[/api/adaptacoes/gerar] Falha ao processar adaptação:', {
        modo: modoLog,
        provider: providerLog,
      });
      return responder(
        {
          error:
            'Não foi possível gerar a atividade adaptada no momento. Verifique sua chave de IA e tente novamente.',
        },
        500
      );
    }
  };
}
