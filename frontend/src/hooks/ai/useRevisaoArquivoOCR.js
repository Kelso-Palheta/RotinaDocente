'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { obterContaAtualIA } from '@/infraestrutura/ai/sessaoClienteIA';
import {
  adicionarRetanguloPagina,
  definirConfirmacaoPagina,
  definirZoomPagina,
  desfazerUltimoRetanguloPagina,
  limparRetangulosPagina,
  removerRetanguloPagina,
  solicitarRegeneracaoBitmapPagina,
  todasPaginasVisaoConfirmadas,
} from '@/dominio/ai/revisaoArquivoIA';
import {
  liberarRecursosPreparacao,
  prepararArquivoLocalParaRevisao,
} from '@/infraestrutura/documentos/preparacaoLocalArquivo';
import { enviarPaginasRevisadasParaOCR } from '@/aplicacao/ai/orquestradorOCRRevisado';
import { executarEdicaoERegeneracaoBitmap } from '@/aplicacao/ai/revisaoArquivoEdicao';

function normalizarIdentidade(valor) {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return limpo || null;
}

function extrairNamespaceIdentidade(identidade) {
  const norm = normalizarIdentidade(identidade);
  if (!norm) return null;
  const idx = norm.indexOf(':');
  if (idx <= 0) return null;
  const namespace = norm.slice(0, idx);
  if (namespace !== 'firebase' && namespace !== 'django') {
    return null;
  }
  const uid = norm.slice(idx + 1).trim();
  if (!uid) return null;
  return { namespace, uid };
}

function sessaoCompativelComProp(contaSessao, contaProp) {
  const sessaoNorm = normalizarIdentidade(contaSessao);
  const propNorm = normalizarIdentidade(contaProp);
  if (!sessaoNorm) return false;
  if (!propNorm) return true;

  const nsSessao = extrairNamespaceIdentidade(sessaoNorm);
  const nsProp = extrairNamespaceIdentidade(propNorm);

  if (nsSessao && nsProp) {
    return sessaoNorm === propNorm;
  }
  if (nsSessao && !nsProp) {
    return nsSessao.uid === propNorm;
  }
  if (!nsSessao && nsProp) {
    return false;
  }
  return true;
}

function capturarOrigemSessao(contaPropAtual, chaveContextoAtual) {
  return Object.freeze({
    contaSessao: normalizarIdentidade(obterContaAtualIA()),
    contaProp: normalizarIdentidade(contaPropAtual),
    chaveContexto: chaveContextoAtual,
  });
}

function validarIdentidadeContraOrigem(
  origem,
  contaPropAtual,
  chaveContextoAtual,
) {
  if (!origem || !origem.contaSessao) return false;
  const contaSessaoAtual = normalizarIdentidade(obterContaAtualIA());
  const contaPropNorm = normalizarIdentidade(contaPropAtual);
  if (!contaSessaoAtual) return false;
  if (contaSessaoAtual !== origem.contaSessao) return false;
  if (contaPropNorm !== origem.contaProp) return false;
  if (chaveContextoAtual !== origem.chaveContexto) return false;
  return sessaoCompativelComProp(contaSessaoAtual, contaPropNorm);
}

function resolverContaAtual(contaProp) {
  const propNorm = normalizarIdentidade(contaProp);
  const sessaoAtual = normalizarIdentidade(obterContaAtualIA());
  return sessaoAtual || propNorm || null;
}

/**
 * Coordenação reutilizável do fluxo IA-03 B2.2/B3.1:
 * preparo local -> revisão visual com tarjas opacas -> OCR autenticado sob demanda.
 * Vincula sessão visual à conta/contexto de origem e interrompe qualquer sequência ao invalidar.
 */
export function useRevisaoArquivoOCR({
  finalidade = 'documento',
  contaId = null,
  chaveContexto = '',
  permitirImagens = true,
  extensoesPermitidas = null,
} = {}) {
  const contaEfetiva = resolverContaAtual(contaId);
  const [revisaoArquivo, setRevisaoArquivo] = useState(null);
  const [preparando, setPreparando] = useState(false);
  const [enviandoOCR, setEnviandoOCR] = useState(false);
  const [erroOCR, setErroOCR] = useState('');
  const [progressoOCR, setProgressoOCR] = useState(null);

  const montadoRef = useRef(true);
  const contaPropRef = useRef(contaId);
  const chaveContextoRef = useRef(chaveContexto);
  const prevContaRef = useRef(contaEfetiva);
  const prevPropRef = useRef(normalizarIdentidade(contaId));
  const prevContextoRef = useRef(chaveContexto);
  const seqArquivoRef = useRef(0);
  const ocrEmVooRef = useRef(0);
  const edicaoSeqRef = useRef(0);
  const sessaoRevisaoRef = useRef(null);
  const sessaoOrigemRef = useRef(null);
  const contextoLocalRef = useRef(null);
  const abortRef = useRef(null);

  const limpar = useCallback(() => {
    seqArquivoRef.current += 1;
    edicaoSeqRef.current += 1;
    ocrEmVooRef.current = 0;
    sessaoRevisaoRef.current = null;
    sessaoOrigemRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    liberarRecursosPreparacao(contextoLocalRef.current);
    contextoLocalRef.current = null;
    setPreparando(false);
    setRevisaoArquivo(null);
    setEnviandoOCR(false);
    setErroOCR('');
    setProgressoOCR(null);
  }, []);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      seqArquivoRef.current += 1;
      edicaoSeqRef.current += 1;
      ocrEmVooRef.current = 0;
      sessaoRevisaoRef.current = null;
      sessaoOrigemRef.current = null;
      abortRef.current?.abort();
      abortRef.current = null;
      liberarRecursosPreparacao(contextoLocalRef.current);
      contextoLocalRef.current = null;
    };
  }, []);

  useEffect(() => {
    const propNorm = normalizarIdentidade(contaId);
    const mudouConta = prevContaRef.current !== contaEfetiva;
    const mudouProp = prevPropRef.current !== propNorm;
    const mudouContexto = prevContextoRef.current !== chaveContexto;
    prevContaRef.current = contaEfetiva;
    prevPropRef.current = propNorm;
    prevContextoRef.current = chaveContexto;
    contaPropRef.current = contaId;
    chaveContextoRef.current = chaveContexto;

    const origemAtual = sessaoOrigemRef.current;
    const origemJaBateComAtual =
      origemAtual &&
      origemAtual.contaSessao === normalizarIdentidade(obterContaAtualIA()) &&
      origemAtual.contaProp === propNorm &&
      origemAtual.chaveContexto === chaveContexto;

    if ((mudouConta || mudouProp || mudouContexto) && !origemJaBateComAtual) {
      limpar();
    }
  }, [contaId, contaEfetiva, chaveContexto, limpar]);

  const prepararArquivo = useCallback(
    async (file, { metadadosAlvo = null, onProgresso } = {}) => {
      if (!file) {
        throw new Error('Nenhum arquivo selecionado.');
      }

      limpar();
      const tokenOp = ++seqArquivoRef.current;
      const origem = capturarOrigemSessao(
        contaPropRef.current,
        chaveContextoRef.current,
      );
      prevContaRef.current = resolverContaAtual(contaPropRef.current);
      prevPropRef.current = origem.contaProp;
      prevContextoRef.current = origem.chaveContexto;

      const ehAtual = () =>
        montadoRef.current &&
        seqArquivoRef.current === tokenOp &&
        normalizarIdentidade(obterContaAtualIA()) === origem.contaSessao &&
        normalizarIdentidade(contaPropRef.current) === origem.contaProp &&
        chaveContextoRef.current === origem.chaveContexto;

      setPreparando(true);
      try {
        const prep = await prepararArquivoLocalParaRevisao(file, {
          finalidade,
          permitirImagens,
          extensoesPermitidas,
          onProgress: (p) => {
            if (ehAtual()) onProgresso?.(p);
          },
        });

        if (!ehAtual()) {
          liberarRecursosPreparacao(prep.contextoLocal);
          return { cancelado: true };
        }

        if (prep.tipoResultado === 'texto_local') {
          return {
            cancelado: false,
            tipoResultado: 'texto_local',
            textoLocal: prep.textoLocal,
            fonte: prep.fonte,
          };
        }

        contextoLocalRef.current = prep.contextoLocal;
        sessaoRevisaoRef.current = prep.sessao;
        sessaoOrigemRef.current = origem;
        const estadoRevisao = {
          sessao: prep.sessao,
          contextoLocal: prep.contextoLocal,
          metadadosAlvo,
          origem,
          fonteArquivo: {
            nome: file.name || 'documento',
            tamanhoBytes: file.size || 0,
            tipo: file.name?.split('.').pop()?.toLowerCase() || 'imagem',
          },
        };
        setRevisaoArquivo(estadoRevisao);
        return {
          cancelado: false,
          tipoResultado: 'requer_revisao_visual',
          revisao: estadoRevisao,
        };
      } catch (err) {
        if (!ehAtual()) {
          return { cancelado: true };
        }
        throw err;
      } finally {
        if (montadoRef.current && seqArquivoRef.current === tokenOp) {
          setPreparando(false);
        }
      }
    },
    [extensoesPermitidas, finalidade, limpar, permitirImagens],
  );

  const atualizarEstadoLocalSessao = useCallback(
    (transformar) => {
      const base = sessaoRevisaoRef.current;
      const origem = sessaoOrigemRef.current;
      if (!base || !origem) return;
      if (
        normalizarIdentidade(obterContaAtualIA()) !== origem.contaSessao ||
        normalizarIdentidade(contaPropRef.current) !== origem.contaProp ||
        chaveContextoRef.current !== origem.chaveContexto
      ) {
        limpar();
        return;
      }
      const proxima = transformar(base);
      sessaoRevisaoRef.current = proxima;
      setRevisaoArquivo((atual) =>
        atual && atual.sessao.idSessao === base.idSessao
          ? { ...atual, sessao: proxima }
          : atual,
      );
    },
    [limpar],
  );

  const editarPagina = useCallback(
    async (paginaId, transformar) => {
      const base = sessaoRevisaoRef.current;
      const origem = sessaoOrigemRef.current;
      if (!base || !origem) return;
      if (
        normalizarIdentidade(obterContaAtualIA()) !== origem.contaSessao ||
        normalizarIdentidade(contaPropRef.current) !== origem.contaProp ||
        chaveContextoRef.current !== origem.chaveContexto
      ) {
        limpar();
        return;
      }

      const tokenOpSnapshot = seqArquivoRef.current;

      await executarEdicaoERegeneracaoBitmap({
        baseSessao: base,
        paginaId,
        transformar,
        contextoLocal: contextoLocalRef.current,
        iniciarEdicao: () => ++edicaoSeqRef.current,
        obterSessaoAtual: () => sessaoRevisaoRef.current,
        aplicarSessao: (sessaoNova) => {
          sessaoRevisaoRef.current = sessaoNova;
          setRevisaoArquivo((atual) =>
            atual && atual.sessao.idSessao === sessaoNova.idSessao
              ? { ...atual, sessao: sessaoNova }
              : atual,
          );
        },
        onErro: (msg) => {
          if (montadoRef.current && seqArquivoRef.current === tokenOpSnapshot) {
            setErroOCR(msg);
          }
        },
        ehEdicaoAtual: (tokenEdicao, idSessao) =>
          montadoRef.current &&
          tokenEdicao === edicaoSeqRef.current &&
          seqArquivoRef.current === tokenOpSnapshot &&
          normalizarIdentidade(obterContaAtualIA()) === origem.contaSessao &&
          normalizarIdentidade(contaPropRef.current) === origem.contaProp &&
          chaveContextoRef.current === origem.chaveContexto &&
          sessaoRevisaoRef.current?.idSessao === idSessao,
      });
    },
    [limpar],
  );

  const confirmarOCR = useCallback(
    async ({ onConcluido, validarAlvoAtivo } = {}) => {
      const sessaoParaEnvio = sessaoRevisaoRef.current;
      const snapshotAtual = revisaoArquivo;
      const origemSessao =
        sessaoOrigemRef.current || snapshotAtual?.origem || null;

      if (
        !snapshotAtual ||
        !sessaoParaEnvio ||
        !todasPaginasVisaoConfirmadas(sessaoParaEnvio) ||
        enviandoOCR ||
        ocrEmVooRef.current !== 0
      ) {
        return { cancelado: true };
      }

      if (
        !validarIdentidadeContraOrigem(
          origemSessao,
          contaPropRef.current,
          chaveContextoRef.current,
        ) ||
        (typeof validarAlvoAtivo === 'function' &&
          !validarAlvoAtivo(snapshotAtual.metadadosAlvo))
      ) {
        limpar();
        return { cancelado: true };
      }

      const tokenOp = ++seqArquivoRef.current;
      ocrEmVooRef.current = tokenOp;
      const { metadadosAlvo, fonteArquivo } = snapshotAtual;

      const controller = new AbortController();
      abortRef.current = controller;

      const ehAtual = () =>
        montadoRef.current &&
        ocrEmVooRef.current === tokenOp &&
        seqArquivoRef.current === tokenOp &&
        validarIdentidadeContraOrigem(
          origemSessao,
          contaPropRef.current,
          chaveContextoRef.current,
        ) &&
        (typeof validarAlvoAtivo !== 'function' ||
          validarAlvoAtivo(metadadosAlvo));

      setEnviandoOCR(true);
      setErroOCR('');
      setProgressoOCR(null);

      try {
        const res = await enviarPaginasRevisadasParaOCR(sessaoParaEnvio, {
          signal: controller.signal,
          contaEsperada: origemSessao.contaSessao,
          validarContinuacao: () => {
            if (!ehAtual()) {
              controller.abort();
              return false;
            }
            return true;
          },
          onProgresso: (p) => {
            if (ehAtual()) setProgressoOCR(p);
          },
        });

        if (!ehAtual() || res.abortado) {
          if (
            montadoRef.current &&
            ocrEmVooRef.current === tokenOp &&
            seqArquivoRef.current === tokenOp &&
            !validarIdentidadeContraOrigem(
              origemSessao,
              contaPropRef.current,
              chaveContextoRef.current,
            )
          ) {
            limpar();
          }
          return { cancelado: true };
        }

        if (!res.concluido) {
          sessaoRevisaoRef.current = res.sessaoAtualizada;
          setRevisaoArquivo((atual) =>
            atual && atual.sessao.idSessao === sessaoParaEnvio.idSessao
              ? { ...atual, sessao: res.sessaoAtualizada }
              : atual,
          );
          setErroOCR(
            res.erro ||
              'Falha parcial no OCR. Apenas as páginas pendentes serão reenviadas.',
          );
          return { cancelado: false, concluido: false, erro: res.erro };
        }

        const textoFinal = String(res.textoFinal || '');
        if (!textoFinal.trim()) {
          throw new Error(
            'Nenhum texto legível foi extraído do arquivo. Tente outra imagem.',
          );
        }

        limpar();
        onConcluido?.({
          textoFinal,
          metadadosAlvo,
          fonteArquivo,
        });
        return {
          cancelado: false,
          concluido: true,
          textoFinal,
          metadadosAlvo,
          fonteArquivo,
        };
      } catch (err) {
        if (!ehAtual()) {
          return { cancelado: true };
        }
        const msg =
          err?.message || 'Não foi possível extrair texto do arquivo.';
        setErroOCR(msg);
        return { cancelado: false, concluido: false, erro: msg };
      } finally {
        if (ocrEmVooRef.current === tokenOp) {
          ocrEmVooRef.current = 0;
          if (abortRef.current === controller) {
            abortRef.current = null;
          }
          if (montadoRef.current && seqArquivoRef.current === tokenOp) {
            setEnviandoOCR(false);
            setProgressoOCR(null);
          }
        }
      }
    },
    [enviandoOCR, limpar, revisaoArquivo],
  );

  const propsPainel = revisaoArquivo
    ? {
        revisao: revisaoArquivo.sessao,
        contextoLocal: revisaoArquivo.contextoLocal,
        ocupado: preparando,
        enviandoOCR,
        progressoOCR,
        erroOCR,
        onAdicionarRetangulo: (pagId, rect) =>
          editarPagina(pagId, (s) => adicionarRetanguloPagina(s, pagId, rect)),
        onDesfazerRetangulo: (pagId) =>
          editarPagina(pagId, (s) => desfazerUltimoRetanguloPagina(s, pagId)),
        onRemoverRetangulo: (pagId, rectId) =>
          editarPagina(pagId, (s) => removerRetanguloPagina(s, pagId, rectId)),
        onLimparRetangulos: (pagId) =>
          editarPagina(pagId, (s) => limparRetangulosPagina(s, pagId)),
        onAlterarZoom: (pagId, z) =>
          atualizarEstadoLocalSessao((s) => definirZoomPagina(s, pagId, z)),
        onAlternarConfirmacaoPagina: (pagId, conf) =>
          atualizarEstadoLocalSessao((s) =>
            definirConfirmacaoPagina(s, pagId, conf),
          ),
        onRegerarBitmapPagina: (pagId) =>
          editarPagina(pagId, (s) => solicitarRegeneracaoBitmapPagina(s, pagId)),
        onCancelar: limpar,
      }
    : null;

  return {
    revisaoArquivo,
    preparando,
    enviandoOCR,
    erroOCR,
    progressoOCR,
    prepararArquivo,
    confirmarOCR,
    limpar,
    propsPainel,
  };
}
