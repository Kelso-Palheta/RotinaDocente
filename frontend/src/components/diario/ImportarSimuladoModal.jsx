"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { lerArquivosSimuladoLocalmente } from '@/aplicacao/diario/importacaoSimuladoLocalService';
import {
  DELIMITADORES_CSV,
  parseCsvLinhas,
} from '@/infraestrutura/documentos/leitorPlanilhaSimuladoLocal';
import { obterContaAtualIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { notaMaximaSimulado } from '@/dominio/diario/importacaoSimulado';
import {
  adicionarCandidatoManualSimulado,
  alterarDelimitadorCsvSimulado,
  alternarSelecaoCandidatoSimulado,
  atualizarCandidatoSimulado,
  configurarMapeamentoArquivoSimulado,
  confirmarColunaSuspeitaArquivoSimulado,
  confirmarPeriodoArquivoSimulado,
  definirConfirmacaoSimulado,
  extrairPayloadConfirmadoSimulado,
  gerarAssinaturaArquivos,
  reanalisarTextoArquivoSimulado,
  removerCandidatoSimulado,
  selecionarAbaArquivoSimulado,
  sincronizarContextoTurmaRevisao,
} from '@/dominio/diario/importacaoSimuladoLocal';
import { fmt } from '@/utils/diario/calculos';

const ACCEPT_SIMULADO = '.xlsx,.xls,.csv,.pdf,.jpg,.jpeg,.png,.webp';

const SITUACOES = {
  pronto: 'Pronto para importar',
  nota_existente: 'Nota existente — preservada',
  nao_encontrado: 'Aluno não encontrado',
  ambiguo: 'Nome repetido na turma — associação ambígua',
  duplicado: 'Aluno repetido no documento',
  nota_invalida: 'Nota ausente ou inválida',
  fora_da_escala: 'Nota fora da escala do simulado',
  formula_nao_revisada: 'Fórmula não revisada — informe o valor manual',
  tabela_ambigua: 'Coluna ambígua — revise manualmente',
};

const ROTULOS_DELIMITADORES = {
  ',': 'Vírgula (,)',
  ';': 'Ponto e vírgula (;)',
  '\t': 'Tabulação (TAB)',
  '|': 'Barra vertical (|)',
};

function normalizarIdentidade(valor) {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return limpo || null;
}

function extrairColunasDaAba(aba, linhaCabecalho) {
  if (!aba || !Array.isArray(aba.linhas) || aba.linhas.length === 0) return [];
  const totalCols = aba.linhas.reduce((acc, row) => Math.max(acc, row.length), 0);
  const idxCab = Math.max(0, Number(linhaCabecalho || 1) - 1);
  const cabRow = Number(linhaCabecalho || 0) > 0 ? aba.linhas[idxCab] || [] : [];

  return Array.from({ length: totalCols }, (_, colIdx) => {
    const cel = cabRow[colIdx];
    const texto =
      cel && typeof cel === 'object'
        ? String(cel.textoExibicao ?? cel.valorBruto ?? '').trim()
        : String(cel ?? '').trim();
    const letra = String.fromCharCode(65 + (colIdx % 26));
    return {
      indice: colIdx,
      rotulo: texto ? `${texto} (Coluna ${colIdx + 1} / ${letra})` : `Coluna ${colIdx + 1} (${letra})`,
    };
  });
}

export function ImportarSimuladoModal({
  turma,
  bimestre,
  onConfirm,
  onClose,
  contaId = null,
}) {
  const [arquivos, setArquivos] = useState([]);
  const [revisao, setRevisao] = useState(null);
  const [lendo, setLendo] = useState(false);
  const [progressoMsg, setProgressoMsg] = useState('');
  const [aplicando, setAplicando] = useState(false);
  const [erro, setErro] = useState('');
  const [novoNomeManual, setNovoNomeManual] = useState('');
  const [novaNotaManual, setNovaNotaManual] = useState('');

  const montadoRef = useRef(true);
  const operacaoRef = useRef(0);
  const abortRef = useRef(null);
  const aplicandoRef = useRef(false);
  const arquivoInput = useRef(null);

  const turmaRef = useRef(turma);
  const bimestreRef = useRef(String(bimestre ?? ''));
  const contaPropRef = useRef(normalizarIdentidade(contaId));
  const arquivosAssinaturaRef = useRef('');
  const origemAtivaRef = useRef(null);
  const revisaoRef = useRef(null);

  const definirRevisaoSincronizada = useCallback((proximo) => {
    revisaoRef.current = proximo;
    setRevisao(proximo);
  }, []);

  const turmaIdAtual = turma?.id ?? '';
  const bimestreAtualStr = String(bimestre ?? '');
  const contaPropAtual = normalizarIdentidade(contaId);
  const sessaoRenderAtual = normalizarIdentidade(obterContaAtualIA());
  const assinaturaArquivosAtual = gerarAssinaturaArquivos(arquivos);

  const capturarOrigemAtual = useCallback(
    (assinaturaArqs) =>
      Object.freeze({
        contaSessao: normalizarIdentidade(obterContaAtualIA()),
        contaProp: normalizarIdentidade(contaPropRef.current),
        turmaId: turmaRef.current?.id ?? '',
        bimestre: bimestreRef.current,
        assinaturaArquivos: assinaturaArqs ?? arquivosAssinaturaRef.current,
        operacao: operacaoRef.current,
      }),
    [],
  );

  const origemAindaValida = useCallback((origem) => {
    if (!origem || !montadoRef.current) return false;
    const sessaoAtual = normalizarIdentidade(obterContaAtualIA());
    const propAtual = normalizarIdentidade(contaPropRef.current);
    return (
      sessaoAtual === origem.contaSessao &&
      propAtual === origem.contaProp &&
      (turmaRef.current?.id ?? '') === origem.turmaId &&
      bimestreRef.current === origem.bimestre &&
      arquivosAssinaturaRef.current === origem.assinaturaArquivos &&
      operacaoRef.current === origem.operacao
    );
  }, []);

  const invalidarLeituraEmVoo = useCallback((limparEstado = false) => {
    operacaoRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    aplicandoRef.current = false;
    if (limparEstado && montadoRef.current) {
      origemAtivaRef.current = null;
      definirRevisaoSincronizada(null);
      setLendo(false);
      setAplicando(false);
      setProgressoMsg('');
    }
  }, [definirRevisaoSincronizada]);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      operacaoRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      origemAtivaRef.current = null;
      revisaoRef.current = null;
      aplicandoRef.current = false;
    };
  }, []);

  useEffect(() => {
    turmaRef.current = turma;
    bimestreRef.current = bimestreAtualStr;
    contaPropRef.current = contaPropAtual;
    arquivosAssinaturaRef.current = assinaturaArquivosAtual;

    const origemAtiva = origemAtivaRef.current;
    if (origemAtiva) {
      const mudouOrigem =
        origemAtiva.turmaId !== turmaIdAtual ||
        origemAtiva.bimestre !== bimestreAtualStr ||
        origemAtiva.contaProp !== contaPropAtual ||
        origemAtiva.contaSessao !== sessaoRenderAtual ||
        origemAtiva.assinaturaArquivos !== assinaturaArquivosAtual;

      if (mudouOrigem) {
        invalidarLeituraEmVoo(true);
        return;
      }
    }

    const atual = revisaoRef.current;
    if (atual) {
      const sincronizado = sincronizarContextoTurmaRevisao(atual, turma, bimestreAtualStr);
      if (sincronizado !== atual) {
        definirRevisaoSincronizada(sincronizado);
      }
    }
  }, [
    turma,
    turmaIdAtual,
    bimestreAtualStr,
    contaPropAtual,
    sessaoRenderAtual,
    assinaturaArquivosAtual,
    invalidarLeituraEmVoo,
    definirRevisaoSincronizada,
  ]);

  const lerArquivos = async () => {
    if (!arquivos.length || lendo || aplicandoRef.current) return;

    invalidarLeituraEmVoo(false);
    const tokenOp = operacaoRef.current;
    const assinaturaArqs = gerarAssinaturaArquivos(arquivos);
    arquivosAssinaturaRef.current = assinaturaArqs;

    const origem = capturarOrigemAtual(assinaturaArqs);
    origemAtivaRef.current = origem;
    const controller = new AbortController();
    abortRef.current = controller;

    const validarContinuacao = () =>
      montadoRef.current &&
      operacaoRef.current === tokenOp &&
      !controller.signal.aborted &&
      origemAindaValida(origem);

    setLendo(true);
    setErro('');
    definirRevisaoSincronizada(null);
    setProgressoMsg('Lendo arquivos localmente…');

    try {
      const resultado = await lerArquivosSimuladoLocalmente(arquivos, {
        turma: turmaRef.current,
        bimestre: bimestreRef.current,
        origem,
        signal: controller.signal,
        validarContinuacao,
        onProgress: (p) => {
          if (!validarContinuacao()) return;
          if (p?.etapa === 'ocr_local') {
            setProgressoMsg(
              `Executando OCR local impresso (pág. ${p.paginaAtual}/${p.totalPaginas})…`,
            );
          } else if (p?.etapa === 'pdf_pagina') {
            setProgressoMsg(
              `Lendo PDF localmente (pág. ${p.paginaAtual}/${p.totalPaginas})…`,
            );
          } else if (p?.etapa === 'arquivo') {
            setProgressoMsg(
              `Processando arquivo ${p.arquivoAtual} de ${p.totalArquivos} no dispositivo…`,
            );
          }
        },
      });

      if (!validarContinuacao() || resultado?.abortado) {
        if (montadoRef.current && operacaoRef.current === tokenOp) {
          invalidarLeituraEmVoo(true);
        }
        return;
      }

      definirRevisaoSincronizada(resultado.revisao);
    } catch (error) {
      if (!validarContinuacao()) {
        if (montadoRef.current && operacaoRef.current === tokenOp) {
          invalidarLeituraEmVoo(true);
        }
        return;
      }
      setErro(error?.message || 'Não foi possível ler os arquivos localmente.');
    } finally {
      if (operacaoRef.current === tokenOp) {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        if (montadoRef.current) {
          setLendo(false);
          setProgressoMsg('');
        }
      }
    }
  };

  const atualizarRevisaoSegura = (transformar) => {
    const atual = revisaoRef.current;
    if (!atual || !origemAindaValida(atual.origem)) {
      invalidarLeituraEmVoo(true);
      setErro(
        'A conta, turma, bimestre ou arquivos ativos foram alterados. Leia novamente antes de continuar.',
      );
      return;
    }
    try {
      const proximo = transformar(atual);
      if (!origemAindaValida(atual.origem)) {
        invalidarLeituraEmVoo(true);
        setErro(
          'A conta, turma, bimestre ou arquivos ativos foram alterados. Leia novamente antes de continuar.',
        );
        return;
      }
      setErro('');
      definirRevisaoSincronizada(proximo);
    } catch (err) {
      if (atual.confirmado) {
        definirRevisaoSincronizada(definirConfirmacaoSimulado(atual, false));
      }
      setErro(err?.message || 'Não foi possível atualizar o mapeamento.');
    }
  };

  const aplicar = async () => {
    const revAtual = revisaoRef.current;
    if (aplicandoRef.current || aplicando || lendo || !revAtual) return;
    if (!origemAindaValida(revAtual.origem)) {
      setErro(
        'A conta, turma, bimestre ou arquivos de origem foram alterados. Leia e confira novamente antes de aplicar.',
      );
      return;
    }

    let payload = [];
    try {
      payload = extrairPayloadConfirmadoSimulado(
        revAtual,
        turmaRef.current,
        bimestreRef.current,
      );
    } catch (err) {
      setErro(err?.message || 'Confirme a revisão antes de aplicar.');
      return;
    }

    if (!payload.length) return;

    const opAntes = operacaoRef.current;
    const origemAntes = revAtual.origem;
    aplicandoRef.current = true;
    setAplicando(true);
    setErro('');

    try {
      await onConfirm(payload);
      if (
        montadoRef.current &&
        operacaoRef.current === opAntes &&
        origemAindaValida(origemAntes)
      ) {
        onClose();
      }
    } catch (error) {
      if (montadoRef.current && operacaoRef.current === opAntes) {
        setErro(error?.message || 'Não foi possível aplicar as notas.');
      }
    } finally {
      if (operacaoRef.current === opAntes) {
        aplicandoRef.current = false;
        if (montadoRef.current) {
          setAplicando(false);
        }
      }
    }
  };

  const cancelarTudo = () => {
    invalidarLeituraEmVoo(true);
    onClose?.();
  };

  const candidatos = revisao?.candidatos || [];
  const prontasSelecionadas = candidatos.filter(
    (c) => c.situacao === 'pronto' && c.selecionado,
  );
  const max = notaMaximaSimulado(turma, bimestre);

  const podeAplicar =
    Boolean(revisao) &&
    !lendo &&
    !aplicando &&
    !revisao?.temMapeamentoPendente &&
    !revisao?.temPeriodoPendente &&
    !revisao?.temColunaSuspeitaPendente &&
    Boolean(revisao?.confirmado) &&
    prontasSelecionadas.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="importar-simulado-titulo"
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-2xl border border-[#e2d9f7] shadow-xl"
      >
        <header className="p-5 border-b border-[#e2d9f7]">
          <h2 id="importar-simulado-titulo" className="text-lg font-bold text-[#25104a]">
            Importar notas do Simulado
          </h2>
          <p className="text-sm text-[#5b4b86] mt-1">
            Turma {turma.nome} · {bimestre}º bimestre · Escala: 0 a {fmt(max)}
          </p>
          <p className="text-xs text-[#5b4b86] mt-2">
            Somente campos vazios serão preenchidos. Notas existentes, atividades e outros bimestres serão preservados.
          </p>
        </header>

        <div className="p-5 overflow-auto space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#25104a] mb-2">
                Arquivos com notas do simulado
              </p>
              <input
                ref={arquivoInput}
                type="file"
                multiple
                accept={ACCEPT_SIMULADO}
                disabled={lendo || aplicando}
                aria-label="Arquivos com notas do simulado"
                className="hidden"
                onChange={(event) => {
                  const escolhidos = Array.from(event.target.files || []);
                  invalidarLeituraEmVoo(true);
                  setArquivos(escolhidos);
                  setErro('');
                }}
              />
              <button
                type="button"
                className="btn-brand-navy inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"
                disabled={lendo || aplicando}
                onClick={() => arquivoInput.current?.click()}
              >
                <Upload size={16} aria-hidden="true" />
                Selecionar arquivo
              </button>
              <div aria-live="polite" className="mt-2 text-xs text-[#5b4b86]">
                {arquivos.length ? (
                  <ul aria-label="Arquivos selecionados" className="space-y-1">
                    {arquivos.map((arquivo, i) => (
                      <li key={`${arquivo.name}-${i}`} className="break-all">
                        {arquivo.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  'Nenhum arquivo selecionado.'
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {lendo && (
                <button
                  type="button"
                  onClick={() => invalidarLeituraEmVoo(true)}
                  className="px-3 py-2 rounded-lg border border-[#e2d9f7] text-xs font-semibold text-[#5b4b86]"
                >
                  Cancelar leitura
                </button>
              )}
              <button
                type="button"
                className="btn-brand-primary px-4 py-2 text-sm"
                disabled={!arquivos.length || lendo || aplicando}
                onClick={lerArquivos}
              >
                {lendo ? 'Lendo documentos…' : 'Ler arquivos'}
              </button>
            </div>
          </div>

          <p className="text-xs text-[#5b4b86]">
            Planilhas XLSX/XLS/CSV, PDF até 15 MB e imagem até 7 MB (até 10 páginas OCR por PDF). Leitura 100% local no dispositivo, sem envio de nomes ou notas a modelos externos.
          </p>

          {lendo && progressoMsg && (
            <p role="status" className="text-xs font-medium text-[#5411B8] bg-[#FAF7FF] border border-[#e2d9f7] p-2.5 rounded-lg">
              {progressoMsg}
            </p>
          )}

          {erro && (
            <div role="alert" className="text-sm text-[#5411B8] bg-[#F3EDFF] p-3 rounded-lg space-y-2">
              <p>{erro}</p>
              {!lendo && !aplicando && arquivos.length > 0 && !revisao && (
                <button
                  type="button"
                  onClick={lerArquivos}
                  className="text-xs font-semibold underline text-[#5411B8]"
                >
                  Tentar novamente
                </button>
              )}
            </div>
          )}

          {revisao && (
            <div className="space-y-4">
              {revisao.arquivos.map((arq) => {
                const abaObj = arq.ehPlanilha
                  ? (arq.abas || []).find((a) => a.nome === arq.abaSelecionada) || null
                  : null;
                const colunas = abaObj ? extrairColunasDaAba(abaObj, arq.linhaCabecalho) : [];

                return (
                  <div
                    key={arq.id}
                    className="rounded-xl border border-[#e2d9f7] bg-[#FAF7FF] p-3 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#25104a] break-all">
                        Arquivo: {arq.nomeArquivo}
                      </p>
                      <span className="text-[11px] text-[#5b4b86]">
                        {arq.ehPlanilha ? `Planilha (${arq.fonte.toUpperCase()})` : 'Texto / OCR local'}
                      </span>
                    </div>

                    {arq.ehPlanilha && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                        {arq.fonte === 'csv' && (
                          <label className="flex flex-col gap-1">
                            <span className="font-semibold text-[#25104a]">Delimitador CSV</span>
                            <select
                              aria-label={`Delimitador CSV ${arq.nomeArquivo}`}
                              value={arq.delimitador || ','}
                              disabled={aplicando}
                              onChange={(e) => {
                                const novoDelim = e.target.value;
                                const novasAbas = [
                                  { nome: 'CSV', linhas: parseCsvLinhas(arq.textoBruto || '', novoDelim) },
                                ];
                                atualizarRevisaoSegura((atual) =>
                                  alterarDelimitadorCsvSimulado(
                                    atual,
                                    arq.id,
                                    novoDelim,
                                    novasAbas,
                                    turmaRef.current,
                                    bimestreRef.current,
                                  ),
                                );
                              }}
                              className="rounded border border-[#e2d9f7] bg-white p-1.5 text-[#25104a]"
                            >
                              {DELIMITADORES_CSV.map((d) => (
                                <option key={d} value={d}>
                                  {ROTULOS_DELIMITADORES[d] || d}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}

                        <label className="flex flex-col gap-1">
                          <span className="font-semibold text-[#25104a]">Aba da planilha</span>
                          <select
                            aria-label={`Aba da planilha ${arq.nomeArquivo}`}
                            value={arq.abaSelecionada || ''}
                            disabled={aplicando}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) return;
                              atualizarRevisaoSegura((atual) =>
                                selecionarAbaArquivoSimulado(
                                  atual,
                                  arq.id,
                                  val,
                                  turmaRef.current,
                                  bimestreRef.current,
                                ),
                              );
                            }}
                            className="rounded border border-[#e2d9f7] bg-white p-1.5 text-[#25104a]"
                          >
                            <option value="">Selecione a aba…</option>
                            {arq.abas.map((aba) => (
                              <option key={aba.nome} value={aba.nome}>
                                {aba.nome}
                              </option>
                            ))}
                          </select>
                        </label>

                        {arq.abaSelecionada && (
                          <>
                            <label className="flex flex-col gap-1">
                              <span className="font-semibold text-[#25104a]">Linha do cabeçalho</span>
                              <input
                                type="number"
                                min={0}
                                aria-label={`Linha do cabeçalho ${arq.nomeArquivo}`}
                                value={arq.linhaCabecalho}
                                disabled={aplicando}
                                onChange={(e) =>
                                  atualizarRevisaoSegura((atual) =>
                                    configurarMapeamentoArquivoSimulado(
                                      atual,
                                      arq.id,
                                      { linhaCabecalho: Number(e.target.value) },
                                      turmaRef.current,
                                      bimestreRef.current,
                                    ),
                                  )
                                }
                                className="rounded border border-[#e2d9f7] bg-white p-1.5 text-[#25104a]"
                              />
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="font-semibold text-[#25104a]">Linha inicial dos dados</span>
                              <input
                                type="number"
                                min={1}
                                aria-label={`Linha inicial dos dados ${arq.nomeArquivo}`}
                                value={arq.linhaInicioDados}
                                disabled={aplicando}
                                onChange={(e) =>
                                  atualizarRevisaoSegura((atual) =>
                                    configurarMapeamentoArquivoSimulado(
                                      atual,
                                      arq.id,
                                      { linhaInicioDados: Number(e.target.value) },
                                      turmaRef.current,
                                      bimestreRef.current,
                                    ),
                                  )
                                }
                                className="rounded border border-[#e2d9f7] bg-white p-1.5 text-[#25104a]"
                              />
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="font-semibold text-[#25104a]">Coluna de nome</span>
                              <select
                                aria-label={`Coluna de nome ${arq.nomeArquivo}`}
                                value={arq.colunaNome === null ? '' : String(arq.colunaNome)}
                                disabled={aplicando}
                                onChange={(e) =>
                                  atualizarRevisaoSegura((atual) =>
                                    configurarMapeamentoArquivoSimulado(
                                      atual,
                                      arq.id,
                                      {
                                        colunaNome:
                                          e.target.value === '' ? null : Number(e.target.value),
                                      },
                                      turmaRef.current,
                                      bimestreRef.current,
                                    ),
                                  )
                                }
                                className="rounded border border-[#e2d9f7] bg-white p-1.5 text-[#25104a]"
                              >
                                <option value="">Selecione a coluna…</option>
                                {colunas.map((col) => (
                                  <option key={col.indice} value={col.indice}>
                                    {col.rotulo}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="font-semibold text-[#25104a]">Coluna da nota do Simulado</span>
                              <select
                                aria-label={`Coluna de nota ${arq.nomeArquivo}`}
                                value={arq.colunaNota === null ? '' : String(arq.colunaNota)}
                                disabled={aplicando}
                                onChange={(e) =>
                                  atualizarRevisaoSegura((atual) =>
                                    configurarMapeamentoArquivoSimulado(
                                      atual,
                                      arq.id,
                                      {
                                        colunaNota:
                                          e.target.value === '' ? null : Number(e.target.value),
                                      },
                                      turmaRef.current,
                                      bimestreRef.current,
                                    ),
                                  )
                                }
                                className="rounded border border-[#e2d9f7] bg-white p-1.5 text-[#25104a]"
                              >
                                <option value="">Selecione a coluna…</option>
                                {colunas.map((col) => (
                                  <option key={col.indice} value={col.indice}>
                                    {col.rotulo}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </>
                        )}
                      </div>
                    )}

                    {arq.avisoColunaNota && (
                      <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 space-y-1.5">
                        <p>{arq.avisoColunaNota}</p>
                        <label className="inline-flex items-center gap-2 font-semibold">
                          <input
                            type="checkbox"
                            aria-label={`Confirmar coluna ${arq.nomeArquivo}`}
                            checked={Boolean(arq.colunaNotaSuspeitaConfirmada)}
                            disabled={aplicando}
                            onChange={(e) =>
                              atualizarRevisaoSegura((atual) =>
                                confirmarColunaSuspeitaArquivoSimulado(
                                  atual,
                                  arq.id,
                                  e.target.checked,
                                  turmaRef.current,
                                  bimestreRef.current,
                                ),
                              )
                            }
                          />
                          <span>Confirmo que esta coluna corresponde à nota do Simulado</span>
                        </label>
                      </div>
                    )}

                    {arq.alertaPeriodo && (
                      <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 space-y-1.5">
                        <p>{arq.alertaPeriodo.mensagem}</p>
                        <label className="inline-flex items-center gap-2 font-semibold">
                          <input
                            type="checkbox"
                            aria-label={`Conferir período ${arq.nomeArquivo}`}
                            checked={Boolean(arq.periodoConferido)}
                            disabled={aplicando}
                            onChange={(e) =>
                              atualizarRevisaoSegura((atual) =>
                                confirmarPeriodoArquivoSimulado(
                                  atual,
                                  arq.id,
                                  e.target.checked,
                                  turmaRef.current,
                                  bimestreRef.current,
                                ),
                              )
                            }
                          />
                          <span>Conferi que os valores pertencem ao {bimestre}º bimestre</span>
                        </label>
                      </div>
                    )}

                    {!arq.ehPlanilha && typeof arq.textoOriginal === 'string' && arq.textoOriginal !== '' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`texto-${arq.id}`}
                            className="text-xs font-semibold text-[#25104a]"
                          >
                            Texto extraído localmente ({arq.nomeArquivo})
                          </label>
                          <button
                            type="button"
                            disabled={aplicando}
                            onClick={() =>
                              atualizarRevisaoSegura((atual) =>
                                reanalisarTextoArquivoSimulado(
                                  atual,
                                  arq.id,
                                  arq.textoOriginal,
                                  turmaRef.current,
                                  bimestreRef.current,
                                ),
                              )
                            }
                            className="text-xs font-semibold text-[#5411B8] underline"
                          >
                            Reorganizar texto ({arq.nomeArquivo})
                          </button>
                        </div>
                        <textarea
                          id={`texto-${arq.id}`}
                          aria-label={`Texto extraído ${arq.nomeArquivo}`}
                          rows={3}
                          value={arq.textoOriginal}
                          disabled={aplicando}
                          onChange={(e) => {
                            const texto = e.target.value;
                            atualizarRevisaoSegura((atual) => ({
                              ...atual,
                              arquivos: atual.arquivos.map((item) =>
                                item.id === arq.id ? { ...item, textoOriginal: texto } : item,
                              ),
                              confirmado: false,
                              versaoRevisao: atual.versaoRevisao + 1,
                            }));
                          }}
                          className="w-full rounded-lg border border-[#e2d9f7] bg-white p-2 text-xs font-mono text-[#25104a]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {revisao.temMapeamentoPendente && (
                <p className="text-xs font-semibold text-[#5411B8]">
                  Selecione a aba e as colunas de nome e nota em cada planilha para montar a prévia de notas.
                </p>
              )}

              {!!candidatos.length && (
                <>
                  <p className="text-sm font-semibold text-[#25104a]">
                    Confira os nomes e as notas. {prontasSelecionadas.length} de {candidatos.length} registro(s) pronto(s) para importar.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="text-[#5b4b86] border-b border-[#e2d9f7]">
                          <th className="p-2">Usar</th>
                          <th className="p-2">Nome no documento</th>
                          <th className="p-2">Aluno na turma</th>
                          <th className="p-2">Nota</th>
                          <th className="p-2">Situação</th>
                          <th className="p-2">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidatos.map((linha, i) => (
                          <tr key={linha.id} className="border-b border-[#e2d9f7]">
                            <td className="p-2">
                              <input
                                type="checkbox"
                                aria-label={`Selecionar nota ${i + 1}`}
                                checked={Boolean(linha.selecionado)}
                                disabled={aplicando || linha.situacao !== 'pronto'}
                                onChange={(e) =>
                                  atualizarRevisaoSegura((atual) =>
                                    alternarSelecaoCandidatoSimulado(
                                      atual,
                                      linha.id,
                                      e.target.checked,
                                    ),
                                  )
                                }
                                className="h-4 w-4 accent-[#6315D9]"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                aria-label={`Nome extraído ${i + 1}`}
                                value={linha.nome}
                                disabled={aplicando}
                                onChange={(event) =>
                                  atualizarRevisaoSegura((atual) =>
                                    atualizarCandidatoSimulado(
                                      atual,
                                      linha.id,
                                      { nome: event.target.value },
                                      turmaRef.current,
                                      bimestreRef.current,
                                    ),
                                  )
                                }
                                className="w-full min-w-40 p-1 border border-[#e2d9f7] rounded text-[#25104a]"
                              />
                              <span className="block text-[10px] text-[#5b4b86] mt-0.5">
                                {linha.nomeArquivo} · pág. {linha.pagina} · linha {linha.linhaOrigem}
                              </span>
                            </td>
                            <td className="p-2 text-[#25104a]">{linha.alunoNome || '—'}</td>
                            <td className="p-2">
                              <input
                                aria-label={`Nota extraída ${i + 1}`}
                                inputMode="decimal"
                                value={
                                  ['string', 'number'].includes(typeof linha.notaBruta)
                                    ? linha.notaBruta
                                    : ''
                                }
                                disabled={aplicando}
                                onChange={(event) =>
                                  atualizarRevisaoSegura((atual) =>
                                    atualizarCandidatoSimulado(
                                      atual,
                                      linha.id,
                                      { notaBruta: event.target.value },
                                      turmaRef.current,
                                      bimestreRef.current,
                                    ),
                                  )
                                }
                                className="w-20 p-1 border border-[#e2d9f7] rounded font-mono text-[#25104a]"
                              />
                              {linha.formula && !linha.formulaRevisada && (
                                <span className="block text-[10px] text-amber-800 mt-0.5">
                                  Fórmula {linha.formula}
                                  {linha.valorCacheado !== null ? ` (cache: ${linha.valorCacheado})` : ''}
                                </span>
                              )}
                            </td>
                            <td className="p-2 text-xs text-[#5411B8]">
                              {SITUACOES[linha.situacao] || linha.situacao}
                              {linha.situacao === 'nota_existente' && ` (${fmt(linha.notaAtual)})`}
                            </td>
                            <td className="p-2">
                              <button
                                type="button"
                                aria-label={`Remover linha ${i + 1}`}
                                disabled={aplicando}
                                onClick={() =>
                                  atualizarRevisaoSegura((atual) =>
                                    removerCandidatoSimulado(
                                      atual,
                                      linha.id,
                                      turmaRef.current,
                                      bimestreRef.current,
                                    ),
                                  )
                                }
                                className="text-xs text-red-700 hover:underline"
                              >
                                Remover
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  aria-label="Adicionar aluno manual"
                  placeholder="Nome completo manual"
                  value={novoNomeManual}
                  disabled={aplicando}
                  onChange={(e) => setNovoNomeManual(e.target.value)}
                  className="flex-1 min-w-44 rounded-lg border border-[#e2d9f7] px-2.5 py-1.5 text-xs text-[#25104a]"
                />
                <input
                  type="text"
                  aria-label="Adicionar nota manual"
                  inputMode="decimal"
                  placeholder="Nota"
                  value={novaNotaManual}
                  disabled={aplicando}
                  onChange={(e) => setNovaNotaManual(e.target.value)}
                  className="w-24 rounded-lg border border-[#e2d9f7] px-2.5 py-1.5 text-xs font-mono text-[#25104a]"
                />
                <button
                  type="button"
                  disabled={aplicando || !novoNomeManual.trim()}
                  onClick={() => {
                    const nome = novoNomeManual.trim();
                    if (!nome) return;
                    atualizarRevisaoSegura((atual) =>
                      adicionarCandidatoManualSimulado(
                        atual,
                        { nome, notaBruta: novaNotaManual },
                        turmaRef.current,
                        bimestreRef.current,
                      ),
                    );
                    setNovoNomeManual('');
                    setNovaNotaManual('');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#e2d9f7] text-xs font-semibold text-[#5411B8]"
                >
                  Adicionar linha
                </button>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#e2d9f7] bg-[#FAF7FF] p-3 text-xs font-semibold text-[#25104a]">
                <input
                  type="checkbox"
                  aria-label="Confirmo que conferi os nomes e notas do simulado"
                  checked={Boolean(revisao.confirmado)}
                  disabled={aplicando}
                  onChange={(e) =>
                    atualizarRevisaoSegura((atual) =>
                      definirConfirmacaoSimulado(atual, e.target.checked),
                    )
                  }
                  className="mt-0.5 h-4 w-4 accent-[#6315D9]"
                />
                <span>
                  Confirmo que conferi os nomes, a escala (0 a {fmt(max)}) e as {prontasSelecionadas.length} nota
                  {prontasSelecionadas.length === 1 ? '' : 's'} do simulado para aplicar no {bimestre}º bimestre.
                </span>
              </label>

              <p className="text-xs text-[#5b4b86]">
                Nomes incompletos, repetidos ou não encontrados não serão associados automaticamente. Revise apenas o que puder confirmar no documento.
              </p>
            </div>
          )}
        </div>

        <footer className="p-4 border-t border-[#e2d9f7] flex justify-end gap-3">
          <button
            type="button"
            className="btn-brand-ghost px-4 py-2 text-sm"
            disabled={aplicando}
            onClick={cancelarTudo}
          >
            Cancelar
          </button>
          {revisao && (
            <button
              type="button"
              className="btn-brand-primary px-4 py-2 text-sm"
              disabled={!podeAplicar}
              onClick={aplicar}
            >
              {aplicando
                ? 'Aplicando…'
                : `Aplicar ${prontasSelecionadas.length} nota${prontasSelecionadas.length === 1 ? '' : 's'} ao Simulado`}
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
