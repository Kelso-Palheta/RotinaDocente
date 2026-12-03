/** Adaptador de IA agrupada para variantes multijogo (respeita gateway/configuração da conta). */
import { falha } from '@/dominio/aula-gamificada/comum';
import { extrairJsonIA } from '@/utils/extrairJsonIA';

export class GeminiVariantesGateway {
  constructor({ chamarIA }) {
    this.chamarIA = chamarIA;
  }

  async gerarVariantesAgrupadas(questao, formatos, configIA, { signal } = {}) {
    if (!configIA?.apiKey) {
      throw falha(422, 'Conecte sua chave de IA para gerar variantes.');
    }
    const prompt = [
      'Gere em JSON apenas os formatos solicitados preservando exatamente o objetivo pedagógico e a verdade da questão original.',
      'Regras por formato:',
      '- multipla_escolha: {"enunciado":"...","alternativas":[{"id":"A","texto":"..."},{"id":"B","texto":"..."},{"id":"C","texto":"..."},{"id":"D","texto":"..."}],"respostaCorreta":"A","explicacao":"..."} (exatamente 4 alternativas A-D, 1 correta e 3 distratores plausíveis);',
      '- pares: {"enunciado":"...","pares":[{"esquerda":"...","direita":"..."}],"explicacao":"..."} (3 a 5 relações conceituais distintas);',
      '- ordenacao: {"enunciado":"...","criterioOrdenacao":"...","itens":["..."],"respostaCorreta":["..."],"explicacao":"..."} (exige critério cronológico, causal ou sequencial explícito; nunca usar ordem alfabética arbitrária);',
      '- resposta_aberta: {"enunciado":"...","respostaCorreta":"...","explicacao":"..."}.',
      'Se não houver contexto suficiente para algum formato sem inventar fatos ou ordem, omita o formato ou retorne null.',
      `Formatos solicitados: ${formatos.join(', ')}.`,
      `Questão original: ${JSON.stringify({
        tipo: questao.tipo,
        disciplina: questao.disciplina,
        anoEscolar: questao.anoEscolar,
        conteudo: questao.conteudo,
        enunciado: questao.enunciado,
        alternativas: questao.alternativas ?? null,
        pares: questao.pares ?? null,
        itens: questao.itens ?? null,
        criterioOrdenacao: questao.criterioOrdenacao ?? null,
        respostaCorreta: questao.respostaCorreta ?? null,
        explicacao: questao.explicacao || '',
      })}`,
    ].join('\n');

    const texto = await this.chamarIA({ prompt, config: configIA, signal });
    try {
      return typeof texto === 'string' ? extrairJsonIA(texto) : texto;
    } catch {
      throw falha(422, 'Resposta de IA inválida ao preparar variantes.');
    }
  }
}
