/**
 * Aplicação — IA-03 B2.2: Coordenação síncrona de edição e re-achatamento de tarjas
 * Camada: src/aplicacao/ai/
 *
 * Garante invalidação imediata antes da exportação assíncrona, preservação dos
 * retângulos desenhados em caso de erro e descarte determinístico de conclusões
 * obsoletas por edição sucessiva, troca de sessão, operação ou conta.
 */

import { marcarErroAchatamentoPagina } from '@/dominio/ai/revisaoArquivoIA';
import { regerarBitmapAchatadoPagina } from '@/infraestrutura/documentos/preparacaoLocalArquivo';

export async function executarEdicaoERegeneracaoBitmap({
  baseSessao,
  paginaId,
  transformar,
  contextoLocal,
  iniciarEdicao,
  obterSessaoAtual,
  aplicarSessao,
  onErro,
  ehEdicaoAtual,
  regerarFn = regerarBitmapAchatadoPagina,
}) {
  if (!baseSessao) return false;

  const sessaoEditada = transformar(baseSessao);
  if (!sessaoEditada || sessaoEditada === baseSessao) {
    return false;
  }

  const paginaEditada = sessaoEditada.paginas?.find((p) => p.id === paginaId);
  if (!paginaEditada) return false;

  const idSessao = sessaoEditada.idSessao;
  const revAlvo = paginaEditada.revisaoPagina;
  const tokenEdicao = iniciarEdicao();

  aplicarSessao(sessaoEditada);
  onErro('');

  try {
    const sessaoReachatada = await regerarFn(
      sessaoEditada,
      paginaId,
      contextoLocal,
    );
    const sessaoAtual = obterSessaoAtual();
    const paginaAtual = sessaoAtual?.paginas?.find((p) => p.id === paginaId);
    if (
      !ehEdicaoAtual(tokenEdicao, idSessao) ||
      !paginaAtual ||
      paginaAtual.revisaoPagina !== revAlvo
    ) {
      return false;
    }

    aplicarSessao(sessaoReachatada);
    return true;
  } catch (error) {
    const sessaoAtual = obterSessaoAtual();
    const paginaAtual = sessaoAtual?.paginas?.find((p) => p.id === paginaId);
    if (
      !ehEdicaoAtual(tokenEdicao, idSessao) ||
      !paginaAtual ||
      paginaAtual.revisaoPagina !== revAlvo
    ) {
      return false;
    }

    const msg =
      error?.message || 'Falha ao atualizar bitmap achatado da página.';
    const sessaoComErro = marcarErroAchatamentoPagina(sessaoAtual, paginaId, {
      erro: msg,
      revisaoEsperada: revAlvo,
    });
    aplicarSessao(sessaoComErro);
    onErro(msg);
    return false;
  }
}
