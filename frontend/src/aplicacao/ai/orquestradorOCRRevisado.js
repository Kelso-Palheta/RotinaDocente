/**
 * Aplicação — IA-03 B2.2: Orquestrador de OCR após Revisão Visual Local
 * Camada: src/aplicacao/ai/
 *
 * Responsabilidades:
 *  - Exigir confirmação explícita por página visual antes de tocar chaves/auth/rede
 *  - Obter headers autenticados vinculados à conta esperada com AbortSignal
 *  - Enviar SOMENTE páginas visuais ainda não concluídas (retomada parcial sem reenvio)
 *  - Enviar 1 chamada /api/extrair por página pendente (sem retry automático oculto)
 *  - Consolidar texto digital + OCR na ordem exata do documento original
 */

import {
  construirPedidoOCRRevisado,
  listarPaginasPendentesOCR,
  montarTextoFinalSessao,
  registrarResultadoOCRPagina,
  todasPaginasVisaoConfirmadas,
} from '@/dominio/ai/revisaoArquivoIA';
import { comporHeadersOCRSeguro } from '@/infraestrutura/ai/comporHeadersOCR';
import { obterHeadersAutenticadosIA } from '@/utils/aiHeaders';

function comporHeadersComSessaoPadrao(headersExplicitos, opts) {
  return comporHeadersOCRSeguro(headersExplicitos, {
    ...opts,
    obterAutenticados: obterHeadersAutenticadosIA,
  });
}

function ehErroAborto(erro) {
  return (
    erro?.name === 'AbortError' ||
    erro?.code === 'ABORT_ERR' ||
    /abort/i.test(String(erro?.message || ''))
  );
}

/**
 * Executa OCR somente após confirmação explícita de todas as páginas visuais.
 * Nunca dispara novas chamadas se `signal` estiver abortado ou `validarContinuacao` invalidar a operação.
 */
export async function enviarPaginasRevisadasParaOCR(
  sessao,
  {
    headersExplicitos,
    signal,
    contaEsperada,
    validarContinuacao,
    obterHeaders = comporHeadersComSessaoPadrao,
    fetchFn = fetch,
    onProgresso,
    endpoint = '/api/extrair',
  } = {},
) {
  if (!todasPaginasVisaoConfirmadas(sessao)) {
    throw new Error(
      'Confirme todas as páginas na revisão visual local antes de iniciar o OCR.',
    );
  }

  let sessaoAtual = sessao;
  const pendentes = listarPaginasPendentesOCR(sessaoAtual);

  if (pendentes.length === 0) {
    return {
      concluido: true,
      abortado: false,
      sessaoAtualizada: sessaoAtual,
      textoFinal: montarTextoFinalSessao(sessaoAtual),
    };
  }

  const foiInvalidada = () =>
    Boolean(signal?.aborted) ||
    (typeof validarContinuacao === 'function' && validarContinuacao() !== true);

  if (foiInvalidada()) {
    return {
      concluido: false,
      abortado: true,
      sessaoAtualizada: sessaoAtual,
    };
  }

  let headers;
  try {
    headers = await obterHeaders(headersExplicitos, {
      signal,
      contaEsperada,
    });
  } catch (erro) {
    if (ehErroAborto(erro) || foiInvalidada()) {
      return {
        concluido: false,
        abortado: true,
        sessaoAtualizada: sessaoAtual,
      };
    }
    throw erro;
  }

  if (foiInvalidada()) {
    return {
      concluido: false,
      abortado: true,
      sessaoAtualizada: sessaoAtual,
    };
  }

  const totalVisuais = sessaoAtual.paginas.filter((p) => p.tipo === 'visual').length;

  for (let i = 0; i < pendentes.length; i += 1) {
    if (foiInvalidada()) {
      return {
        concluido: false,
        abortado: true,
        sessaoAtualizada: sessaoAtual,
      };
    }

    const pagina = pendentes[i];
    onProgresso?.({
      paginaAtual: i + 1,
      totalPendentes: pendentes.length,
      numeroPagina: pagina.numeroPagina,
    });

    const pedido = construirPedidoOCRRevisado({
      imageBase64: pagina.bitmapAchatadoBase64,
      mediaType: pagina.mediaTypeSaida,
      finalidade: sessaoAtual.finalidade,
      numeroPagina: pagina.numeroPagina,
      totalPaginasVisao: totalVisuais,
      quantidadeCoberturas: pagina.retangulos?.length || 0,
      confirmadoPeloDocente: pagina.confirmada,
    });

    try {
      const response = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(pedido),
        signal,
      });

      if (foiInvalidada()) {
        return {
          concluido: false,
          abortado: true,
          sessaoAtualizada: sessaoAtual,
        };
      }

      const payload = await response.json().catch(() => ({}));
      if (foiInvalidada()) {
        return {
          concluido: false,
          abortado: true,
          sessaoAtualizada: sessaoAtual,
        };
      }

      if (!response.ok) {
        const msgErro =
          payload?.message ||
          payload?.error ||
          `Falha ao extrair texto da página ${pagina.numeroPagina}.`;
        sessaoAtual = registrarResultadoOCRPagina(sessaoAtual, pagina.id, {
          sucesso: false,
          erro: msgErro,
        });
        return {
          concluido: false,
          abortado: false,
          erro: msgErro,
          codigo: payload?.codigo || payload?.error || 'ERRO_OCR_PAGINA',
          paginaComErro: pagina.numeroPagina,
          sessaoAtualizada: sessaoAtual,
        };
      }

      const textoExtraido = String(payload?.text || '');
      if (!textoExtraido.trim()) {
        const msgVazio = `Nenhum texto legível encontrado na página ${pagina.numeroPagina}.`;
        sessaoAtual = registrarResultadoOCRPagina(sessaoAtual, pagina.id, {
          sucesso: false,
          erro: msgVazio,
        });
        return {
          concluido: false,
          abortado: false,
          erro: msgVazio,
          codigo: 'OCR_TEXTO_VAZIO',
          paginaComErro: pagina.numeroPagina,
          sessaoAtualizada: sessaoAtual,
        };
      }

      sessaoAtual = registrarResultadoOCRPagina(sessaoAtual, pagina.id, {
        sucesso: true,
        textoExtraido,
      });
    } catch (erro) {
      if (ehErroAborto(erro) || foiInvalidada()) {
        return {
          concluido: false,
          abortado: true,
          sessaoAtualizada: sessaoAtual,
        };
      }
      const msgRede =
        erro?.message ||
        `Erro de conexão ao extrair texto da página ${pagina.numeroPagina}.`;
      sessaoAtual = registrarResultadoOCRPagina(sessaoAtual, pagina.id, {
        sucesso: false,
        erro: msgRede,
      });
      return {
        concluido: false,
        abortado: false,
        erro: msgRede,
        codigo: 'ERRO_REDE_OCR',
        paginaComErro: pagina.numeroPagina,
        sessaoAtualizada: sessaoAtual,
      };
    }
  }

  return {
    concluido: true,
    abortado: false,
    sessaoAtualizada: sessaoAtual,
    textoFinal: montarTextoFinalSessao(sessaoAtual),
  };
}
