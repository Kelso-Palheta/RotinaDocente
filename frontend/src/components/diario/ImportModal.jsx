"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { titleCase } from '@/utils/diario/calculos';
import { obterContaAtualIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { importarAlunosLocalmente } from '@/aplicacao/diario/importacaoAlunosLocalService';
import {
  adicionarCandidatoManualRevisao,
  alternarSelecaoCandidato,
  atualizarCandidatoRevisao,
  criarEstadoRevisaoImportacao,
  definirConfirmacaoRevisao,
  extrairPayloadConfirmadoAlunos,
  normalizarNomeAluno,
  reanalisarTextoRevisao,
  removerCandidatoRevisao,
} from '@/dominio/diario/importacaoAlunosLocal';

const ACCEPT_PLANILHA = '.xlsx,.xls,.csv';
const ACCEPT_DOC_OCR = '.pdf,.jpg,.jpeg,.png,.webp';
const ACCEPT_ALL = `${ACCEPT_PLANILHA},${ACCEPT_DOC_OCR}`;

function normalizarIdentidade(valor) {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return limpo || null;
}

const ROTULOS_STATUS = {
  novo: { texto: 'Novo', classe: 'bg-[#F3EDFF] text-[#6315D9] border-[#E2D9F7]' },
  ja_cadastrado: { texto: 'Já cadastrado', classe: 'bg-slate-100 text-slate-600 border-slate-200' },
  duplicado_no_arquivo: { texto: 'Duplicado no arquivo', classe: 'bg-amber-50 text-amber-900 border-amber-200' },
  ambiguo: { texto: 'Ambíguo / revisar', classe: 'bg-red-50 text-red-900 border-red-200' },
};

export const ImportModal = ({ turma, onConfirm, onClose, contaId = null }) => {
  const [stage, setStage] = useState('drop');
  const [revisao, setRevisao] = useState(null);
  const [erro, setErro] = useState('');
  const [dragging, setDragging] = useState(false);
  const [progressoMsg, setProgressoMsg] = useState('');
  const [textoColado, setTextoColado] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [nomeEditado, setNomeEditado] = useState('');
  const [novoNomeManual, setNovoNomeManual] = useState('');
  const [novaDataManual, setNovaDataManual] = useState('');
  const [ultimoArquivo, setUltimoArquivo] = useState(null);

  const inputRef = useRef(null);
  const montadoRef = useRef(true);
  const opSeqRef = useRef(0);
  const abortRef = useRef(null);
  const turmaIdRef = useRef(turma?.id ?? '');
  const contaPropRef = useRef(normalizarIdentidade(contaId));
  const origemAtivaRef = useRef(null);

  const nomesExistentes = (turma?.alunos || []).map((a) => a?.nome).filter(Boolean);

  const capturarOrigemAtual = useCallback(
    () =>
      Object.freeze({
        contaSessao: normalizarIdentidade(obterContaAtualIA()),
        contaProp: normalizarIdentidade(contaPropRef.current),
        turmaId: turmaIdRef.current,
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
      turmaIdRef.current === origem.turmaId
    );
  }, []);

  const cancelarOperacaoEmVoo = useCallback((limparEstado = false) => {
    opSeqRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    if (limparEstado && montadoRef.current) {
      origemAtivaRef.current = null;
      setRevisao(null);
      setProgressoMsg('');
      setErro('');
      setTextoColado('');
      setNovoNomeManual('');
      setNovaDataManual('');
      setUltimoArquivo(null);
      setEditandoId(null);
      setStage('drop');
    }
  }, []);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      opSeqRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      origemAtivaRef.current = null;
    };
  }, []);

  const turmaIdAtual = turma?.id ?? '';
  const contaPropAtual = normalizarIdentidade(contaId);
  const sessaoRenderAtual = normalizarIdentidade(obterContaAtualIA());

  useEffect(() => {
    turmaIdRef.current = turmaIdAtual;
    contaPropRef.current = contaPropAtual;

    const origem = origemAtivaRef.current || null;
    if (!origem) return;

    const mudou =
      origem.turmaId !== turmaIdAtual ||
      origem.contaProp !== contaPropAtual ||
      origem.contaSessao !== sessaoRenderAtual;

    if (mudou) {
      cancelarOperacaoEmVoo(true);
    }
  }, [turmaIdAtual, contaPropAtual, sessaoRenderAtual, cancelarOperacaoEmVoo]);

  const processarArquivo = async (file) => {
    if (!file) return;
    cancelarOperacaoEmVoo(false);

    const tokenOp = opSeqRef.current;
    const origem = capturarOrigemAtual();
    origemAtivaRef.current = origem;
    const controller = new AbortController();
    abortRef.current = controller;

    const validarContinuacao = () =>
      montadoRef.current &&
      opSeqRef.current === tokenOp &&
      !controller.signal.aborted &&
      origemAindaValida(origem);

    setStage('processing');
    setErro('');
    setRevisao(null);
    setEditandoId(null);
    setUltimoArquivo(file);
    setProgressoMsg('Lendo arquivo localmente…');

    try {
      const res = await importarAlunosLocalmente(file, {
        origem,
        nomesExistentes,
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
          }
        },
      });

      if (!validarContinuacao() || res?.abortado) {
        if (montadoRef.current && opSeqRef.current === tokenOp) {
          cancelarOperacaoEmVoo(true);
        }
        return;
      }

      setRevisao(res.revisao);
      setStage('preview');
    } catch (e) {
      if (!validarContinuacao()) {
        if (montadoRef.current && opSeqRef.current === tokenOp) {
          cancelarOperacaoEmVoo(true);
        }
        return;
      }
      setErro(e?.message || 'Não foi possível ler o arquivo localmente.');
      setStage('error');
    } finally {
      if (opSeqRef.current === tokenOp) {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        if (montadoRef.current) {
          setProgressoMsg('');
        }
      }
    }
  };

  const organizarTextoColado = () => {
    if (!textoColado.trim()) {
      setErro('Cole pelo menos uma linha com nome de aluno.');
      return;
    }
    cancelarOperacaoEmVoo(false);
    const origem = capturarOrigemAtual();
    origemAtivaRef.current = origem;
    const estadoNovo = criarEstadoRevisaoImportacao({
      origem,
      textoOriginal: textoColado,
      fonte: 'texto_colado',
      nomeArquivo: 'texto colado',
      nomesExistentes,
    });
    setErro('');
    setUltimoArquivo(null);
    setEditandoId(null);
    setRevisao(estadoNovo);
    setStage('preview');
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processarArquivo(file);
  };

  const onPick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) processarArquivo(file);
  };

  const atualizarRevisaoSegura = (transformar) => {
    if (!revisao || !origemAindaValida(revisao.origem)) {
      cancelarOperacaoEmVoo(true);
      return;
    }
    setRevisao((atual) => {
      if (!atual || !origemAindaValida(atual.origem)) return null;
      return transformar(atual);
    });
  };

  const fecharModal = () => {
    cancelarOperacaoEmVoo(true);
    onClose?.();
  };

  const cancelarLeitura = () => {
    cancelarOperacaoEmVoo(true);
  };

  const candidatos = revisao?.candidatos || [];
  const selecionadosNovos = candidatos.filter(
    (c) => c.selecionado && c.status !== 'ja_cadastrado',
  );
  const totalJaCadastrados = candidatos.filter(
    (c) => c.status === 'ja_cadastrado',
  ).length;
  const totalAmbiguos = candidatos.filter((c) => c.status === 'ambiguo').length;
  const totalDuplicadosArquivo = candidatos.filter(
    (c) => c.status === 'duplicado_no_arquivo',
  ).length;
  const comData = selecionadosNovos.filter((c) => c.dataNascimento).length;

  const confirmar = () => {
    if (!revisao) return;
    if (!origemAindaValida(revisao.origem)) {
      cancelarOperacaoEmVoo(true);
      setErro('A conta ou turma ativa foi alterada. Reabra e confirme novamente.');
      return;
    }

    let payload;
    try {
      payload = extrairPayloadConfirmadoAlunos(revisao);
    } catch (e) {
      setErro(e?.message || 'Confirme a revisão antes de adicionar.');
      return;
    }

    if (payload.length === 0) return;

    // Verificação dupla para evitar duplicatas após edição manual
    const existentesSet = new Set(nomesExistentes.map((n) => normalizarNomeAluno(n)));
    const filtrados = payload.filter(
      (item) => !existentesSet.has(normalizarNomeAluno(item.nome)),
    );
    if (filtrados.length === 0) return;

    cancelarOperacaoEmVoo(true);
    onConfirm?.(filtrados);
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Importar Alunos - Turma ${turma?.nome || ''}`}
        className="w-full max-w-2xl bg-white border border-[#E2D9F7] rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2D9F7]">
          <div>
            <h2 className="font-semibold text-[#25104A]">Importar Alunos</h2>
            <p className="text-xs text-slate-500 mt-0.5">Turma {turma?.nome}</p>
          </div>
          <button
            type="button"
            aria-label="Fechar importação"
            onClick={fecharModal}
            className="text-slate-400 hover:text-[#5B4B86] transition-colors text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {(stage === 'drop' || stage === 'error') && (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => inputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  dragging
                    ? 'border-[#6315D9] bg-[#F3EDFF]'
                    : 'border-[#B9A6EF] hover:border-[#6315D9] hover:bg-[#F3EDFF]'
                }`}
              >
                <div className="text-4xl mb-2">📂</div>
                <p className="text-sm text-[#5B4B86] font-medium">
                  Arraste ou clique para selecionar
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  .xlsx · .xls · .csv · .pdf · .jpg · .png · .webp
                </p>
                <p className="text-[11px] text-[#6E5F94] mt-2">
                  Leitura 100% local no dispositivo (planilhas, PDF digital até 15 MB ou OCR impresso local até 7 MB/10 páginas). Nomes e documentos não são enviados a provedores de IA.
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPT_ALL}
                  className="hidden"
                  onChange={onPick}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setErro('');
                    setStage('paste');
                  }}
                  className="text-xs font-semibold text-[#6315D9] underline"
                >
                  Colar lista localmente
                </button>
              </div>

              {erro && (
                <div
                  role="alert"
                  className="p-3 bg-[#F3EDFF] border border-[#E2D9F7] rounded-lg text-sm text-[#6315D9] space-y-2"
                >
                  <p>⚠ {erro}</p>
                  <p className="text-xs text-[#4A3B7C]">
                    Você pode colar os nomes manualmente ou enviar uma planilha XLSX/CSV sem usar IA externa.
                  </p>
                  {ultimoArquivo && (
                    <button
                      type="button"
                      onClick={() => processarArquivo(ultimoArquivo)}
                      className="text-xs font-semibold text-[#6315D9] underline"
                    >
                      Tentar novamente
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {stage === 'paste' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#25104A]">
                Texto da lista de alunos
                <textarea
                  aria-label="Texto da lista de alunos"
                  rows={8}
                  value={textoColado}
                  onChange={(e) => {
                    setTextoColado(e.target.value);
                    setErro('');
                  }}
                  placeholder={'Ex:\n1. Ana Clara Mendes 15/03/2012\n2. Bruno Oliveira Santos 07/04/2011'}
                  className="mt-1 w-full rounded-xl border border-[#B9A6EF] p-3 text-xs font-mono text-[#25104A] outline-none focus:border-[#6315D9]"
                />
              </label>
              {erro && (
                <p role="alert" className="text-xs text-[#6315D9]">
                  ⚠ {erro}
                </p>
              )}
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setErro('');
                    setStage('drop');
                  }}
                  className="px-4 py-2 rounded-lg border border-[#E2D9F7] text-xs text-[#6E5F94]"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={organizarTextoColado}
                  className="px-4 py-2 rounded-lg bg-[#6315D9] text-white text-xs font-semibold"
                >
                  Organizar linhas localmente
                </button>
              </div>
            </div>
          )}

          {stage === 'processing' && (
            <div className="py-14 flex flex-col items-center gap-4">
              <div className="w-10 h-10 rounded-full border-2 border-[#6315D9] border-t-transparent animate-spin" />
              <p role="status" className="text-sm text-[#4A3B7C]">
                {progressoMsg || 'Lendo arquivo localmente…'}
              </p>
              <button
                type="button"
                onClick={cancelarLeitura}
                className="px-4 py-1.5 rounded-lg border border-[#E2D9F7] text-xs font-semibold text-[#5B4B86] hover:bg-[#F3EDFF]"
              >
                Cancelar leitura
              </button>
            </div>
          )}

          {stage === 'preview' && revisao && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-[#5B4B86]">
                  <strong className="text-[#6315D9]">{selecionadosNovos.length}</strong> selecionado
                  {selecionadosNovos.length !== 1 && 's'}
                  {totalJaCadastrados > 0 && (
                    <>, <strong className="text-[#6315D9]">{totalJaCadastrados}</strong> já cadastrado{totalJaCadastrados !== 1 && 's'}</>
                  )}
                  {totalDuplicadosArquivo > 0 && (
                    <>, <strong className="text-amber-800">{totalDuplicadosArquivo}</strong> duplicado{totalDuplicadosArquivo !== 1 && 's'} no arquivo</>
                  )}
                  {totalAmbiguos > 0 && (
                    <>, <strong className="text-red-800">{totalAmbiguos}</strong> para revisar</>
                  )}
                </span>
                {comData > 0 && (
                  <span className="text-[10px] bg-[#F3EDFF] text-[#6315D9] border border-[#E2D9F7] px-2 py-0.5 rounded-full font-medium">
                    📅 {comData} com data de nascimento
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => cancelarOperacaoEmVoo(true)}
                  className="ml-auto text-xs text-slate-500 hover:text-[#5B4B86]"
                >
                  ← trocar arquivo
                </button>
              </div>

              {erro && (
                <div role="alert" className="p-2.5 bg-[#F3EDFF] border border-[#E2D9F7] rounded-lg text-xs text-[#6315D9]">
                  ⚠ {erro}
                </div>
              )}

              {revisao.fonte !== 'planilha' && (
                <div className="space-y-1.5 rounded-xl border border-[#E2D9F7] bg-[#FAF7FF] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="texto-extraido-local"
                      className="text-xs font-semibold text-[#25104A]"
                    >
                      Texto extraído localmente (separado dos candidatos)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        atualizarRevisaoSegura((atual) =>
                          reanalisarTextoRevisao(
                            atual,
                            atual.textoOriginal,
                            nomesExistentes,
                          ),
                        )
                      }
                      className="text-xs font-semibold text-[#6315D9] underline"
                    >
                      Reorganizar linhas
                    </button>
                  </div>
                  <textarea
                    id="texto-extraido-local"
                    aria-label="Texto extraído localmente"
                    rows={4}
                    value={revisao.textoOriginal}
                    onChange={(e) => {
                      const v = e.target.value;
                      atualizarRevisaoSegura((atual) => ({
                        ...atual,
                        textoOriginal: v,
                        confirmado: false,
                        versaoRevisao: atual.versaoRevisao + 1,
                      }));
                    }}
                    className="w-full rounded-lg border border-[#E2D9F7] bg-white p-2 text-xs font-mono text-[#25104A]"
                  />
                  {revisao.linhasDescartadas.length > 0 && (
                    <details className="text-[11px] text-[#5B4B86]">
                      <summary className="cursor-pointer font-semibold">
                        Linhas descartadas como cabeçalho/metadado ({revisao.linhasDescartadas.length})
                      </summary>
                      <ul className="mt-1 space-y-0.5 pl-3 list-disc">
                        {revisao.linhasDescartadas.map((d, idx) => (
                          <li key={idx}>
                            <span className="font-mono">{d.linha}</span> ({d.motivo})
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}

              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {candidatos.map((aluno) => {
                  const ehExistente = aluno.status === 'ja_cadastrado';
                  const badge = ROTULOS_STATUS[aluno.status] || ROTULOS_STATUS.novo;
                  return (
                    <div
                      key={aluno.id}
                      className={`rounded-lg border px-3 py-2 text-sm ${
                        ehExistente
                          ? 'opacity-50 bg-slate-50 border-slate-200'
                          : 'bg-[#F3EDFF]/60 border-[#E2D9F7]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          aria-label={`Selecionar candidato ${aluno.nome}`}
                          disabled={ehExistente}
                          checked={aluno.selecionado}
                          onChange={(e) =>
                            atualizarRevisaoSegura((atual) =>
                              alternarSelecaoCandidato(
                                atual,
                                aluno.id,
                                e.target.checked,
                              ),
                            )
                          }
                          className="h-4 w-4 accent-[#6315D9]"
                        />

                        {editandoId === aluno.id ? (
                          <input
                            autoFocus
                            aria-label={`Nome do candidato ${aluno.nome}`}
                            className="flex-1 bg-white border border-[#6315D9] rounded px-2 py-0.5 outline-none text-[#25104A] font-mono text-xs"
                            value={nomeEditado}
                            onChange={(e) => setNomeEditado(e.target.value)}
                            onBlur={() => {
                              if (nomeEditado.trim()) {
                                atualizarRevisaoSegura((atual) =>
                                  atualizarCandidatoRevisao(
                                    atual,
                                    aluno.id,
                                    { nome: nomeEditado },
                                    nomesExistentes,
                                  ),
                                );
                              }
                              setEditandoId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                              if (e.key === 'Escape') setEditandoId(null);
                            }}
                          />
                        ) : (
                          <span className="flex-1 font-mono text-xs text-[#25104A]">
                            {titleCase(aluno.nome)}
                          </span>
                        )}

                        {aluno.dataNascimento && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-mono text-[#6315D9] bg-white px-1.5 py-0.5 rounded border border-[#E2D9F7]"
                            title="Data de nascimento (ddMM)"
                          >
                            📅 {aluno.dataNascimento}
                            {!ehExistente && (
                              <button
                                type="button"
                                aria-label={`Remover data de ${aluno.nome}`}
                                onClick={() => {
                                  setErro('');
                                  atualizarRevisaoSegura((atual) =>
                                    atualizarCandidatoRevisao(
                                      atual,
                                      aluno.id,
                                      { dataNascimento: '' },
                                      nomesExistentes,
                                    ),
                                  );
                                }}
                                className="text-slate-400 hover:text-red-700 leading-none"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        )}

                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${badge.classe}`}
                        >
                          {badge.texto}
                        </span>

                        {!ehExistente && (
                          <button
                            type="button"
                            aria-label={`Editar ${aluno.nome}`}
                            onClick={() => {
                              setEditandoId(aluno.id);
                              setNomeEditado(aluno.nome);
                            }}
                            className="text-slate-500 hover:text-[#6315D9] text-xs px-1"
                          >
                            ✎
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remover ${aluno.nome}`}
                          onClick={() =>
                            atualizarRevisaoSegura((atual) =>
                              removerCandidatoRevisao(
                                atual,
                                aluno.id,
                                nomesExistentes,
                              ),
                            )
                          }
                          className="text-slate-500 hover:text-red-700 text-xs px-1"
                        >
                          ×
                        </button>
                      </div>
                      {aluno.motivoAmbiguidade && (
                        <p className="text-[11px] text-red-800 mt-1 pl-6">
                          {aluno.motivoAmbiguidade}
                        </p>
                      )}
                    </div>
                  );
                })}
                {candidatos.length === 0 && (
                  <p className="text-xs text-[#5B4B86] py-3 text-center">
                    Nenhum candidato encontrado. Ajuste o texto acima ou adicione um aluno manualmente abaixo.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 items-center pt-1">
                <input
                  type="text"
                  aria-label="Adicionar aluno manualmente"
                  placeholder="Nome completo manual"
                  value={novoNomeManual}
                  onChange={(e) => setNovoNomeManual(e.target.value)}
                  className="flex-1 min-w-[180px] rounded-lg border border-[#E2D9F7] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  aria-label="Nascimento manual (dd/mm)"
                  placeholder="dd/mm (opcional)"
                  value={novaDataManual}
                  onChange={(e) => setNovaDataManual(e.target.value)}
                  className="w-32 rounded-lg border border-[#E2D9F7] px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!novoNomeManual.trim()) return;
                    if (!revisao || !origemAindaValida(revisao.origem)) {
                      cancelarOperacaoEmVoo(true);
                      return;
                    }
                    try {
                      const proximo = adicionarCandidatoManualRevisao(
                        revisao,
                        { nome: novoNomeManual, dataNascimento: novaDataManual },
                        nomesExistentes,
                      );
                      setRevisao(proximo);
                      setErro('');
                      setNovoNomeManual('');
                      setNovaDataManual('');
                    } catch (err) {
                      setErro(err?.message || 'Data de nascimento inválida.');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#B9A6EF] text-xs font-semibold text-[#6315D9]"
                >
                  Adicionar linha
                </button>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#E2D9F7] bg-[#FAF7FF] p-3 text-xs font-semibold text-[#25104A]">
                <input
                  type="checkbox"
                  checked={revisao.confirmado}
                  onChange={(e) =>
                    atualizarRevisaoSegura((atual) =>
                      definirConfirmacaoRevisao(atual, e.target.checked),
                    )
                  }
                  className="mt-0.5 h-4 w-4 accent-[#6315D9]"
                />
                <span>
                  Confirmo que revisei a lista e desejo incluir os {selecionadosNovos.length} aluno
                  {selecionadosNovos.length !== 1 && 's'} selecionado{selecionadosNovos.length !== 1 && 's'} na turma {turma?.nome}.
                </span>
              </label>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={fecharModal}
                  className="flex-1 py-2 rounded-lg border border-[#E2D9F7] text-[#6E5F94] hover:text-[#4A3B7C] hover:border-[#B9A6EF] text-sm transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmar}
                  disabled={!revisao.confirmado || selecionadosNovos.length === 0}
                  className="flex-1 py-2 rounded-lg bg-[#6315D9] hover:bg-[#5411B8] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium transition-all"
                >
                  Adicionar {selecionadosNovos.length} aluno
                  {selecionadosNovos.length !== 1 && 's'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
