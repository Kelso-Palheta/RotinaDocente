'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, FileText, Loader2, Upload } from 'lucide-react';
import { useCalendarioPedagogico } from '@/hooks/calendario/useCalendarioPedagogico';
import { obterHeadersAutenticadosIA } from '@/utils/aiHeaders';
import { obterContaAtualIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { validarConteudosImportados } from '@/dominio/calendario/importacao';
import {
  atualizarCampoCopiaCalendario,
  construirPedidoExternoCalendarioRevisado,
  criarRascunhoRevisaoCalendario,
  definirConfirmacaoCalendario,
  detectarAlertasCalendario,
  serializarAssinaturaContextoCalendario,
} from '@/dominio/calendario/revisaoImportacaoIA';
import PainelRevisaoArquivoIA from '@/components/ai/PainelRevisaoArquivoIA';
import { useRevisaoArquivoOCR } from '@/hooks/ai/useRevisaoArquivoOCR';
import { RevisaoImportacaoCalendario } from './RevisaoImportacaoCalendario';

const EXTENSOES_CALENDARIO = [
  'pdf',
  'docx',
  'txt',
  'md',
  'jpg',
  'jpeg',
  'png',
  'webp',
];

export function ImportPlanejamentoModal(props) {
  if (!props.isOpen || !props.turmaSelecionada) return null;
  const contaAtual = obterContaAtualIA() || '';
  return (
    <ImportPlanejamentoEditor
      key={`${contaAtual}:${props.turmaSelecionada.id}:${props.anoLetivo || new Date().getFullYear()}`}
      {...props}
    />
  );
}

function ImportPlanejamentoEditor({
  onClose,
  turmaSelecionada,
  onImportSuccess,
  onSalvar,
  anoLetivo = new Date().getFullYear(),
}) {
  const [texto, setTexto] = useState('');
  const [topicos, setTopicos] = useState(null);
  const [revisaoTextual, setRevisaoTextual] = useState(null);
  const [modo, setModo] = useState('mesclar');
  const [loading, setLoading] = useState('');
  const [organizandoIA, setOrganizandoIA] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState('');
  const [nomeArquivo, setNomeArquivo] = useState('');
  const [sessaoInvalidada, setSessaoInvalidada] = useState(false);

  const inputRef = useRef(null);
  const ativo = useRef(true);
  const versaoFonteRef = useRef(0);
  const extraindoRef = useRef(false);
  const opExtracaoIdRef = useRef(0);
  const abortExtracaoRef = useRef(null);
  const salvandoRef = useRef(false);
  const opSalvarIdRef = useRef(0);
  const contaMontagemRef = useRef(null);
  const origemTopicosRef = useRef(null);
  const sessaoInvalidadaRef = useRef(false);

  const { salvarPlanejamento } = useCalendarioPedagogico(anoLetivo);

  const revisaoOCR = useRevisaoArquivoOCR({
    finalidade: 'documento',
    chaveContexto: `${turmaSelecionada.id}:${anoLetivo}`,
    permitirImagens: true,
    extensoesPermitidas: EXTENSOES_CALENDARIO,
  });

  useEffect(() => {
    ativo.current = true;
    contaMontagemRef.current = obterContaAtualIA();
    origemTopicosRef.current = null;
    sessaoInvalidadaRef.current = false;
    return () => {
      ativo.current = false;
      opExtracaoIdRef.current += 1;
      opSalvarIdRef.current += 1;
      extraindoRef.current = false;
      salvandoRef.current = false;
      origemTopicosRef.current = null;
      abortExtracaoRef.current?.abort();
      abortExtracaoRef.current = null;
    };
  }, []);

  const ocupado = Boolean(
    loading ||
      organizandoIA ||
      salvando ||
      revisaoOCR.preparando ||
      revisaoOCR.enviandoOCR,
  );

  const alertasLocais = useMemo(() => {
    if (!revisaoTextual) return [];
    return detectarAlertasCalendario(revisaoTextual.copiaExterna, {
      nomeAluno: turmaSelecionada?.nome || '',
    });
  }, [revisaoTextual, turmaSelecionada]);

  function invalidarFluxoOrganizacao({ limparTopicos = false, manterErro = false } = {}) {
    versaoFonteRef.current += 1;
    opExtracaoIdRef.current += 1;
    extraindoRef.current = false;
    abortExtracaoRef.current?.abort();
    abortExtracaoRef.current = null;
    setOrganizandoIA(false);
    setLoading('');
    setRevisaoTextual(null);
    if (limparTopicos) {
      origemTopicosRef.current = null;
      setTopicos(null);
    }
    if (!manterErro) setError('');
  }

  function atualizarFonteManual(novoTexto) {
    setTexto(novoTexto);
    invalidarFluxoOrganizacao();
  }

  async function lerArquivo(event) {
    const arquivo = event.target.files?.[0];
    event.target.value = '';
    if (!arquivo) return;
    invalidarFluxoOrganizacao({ limparTopicos: true });
    setLoading('Preparando arquivo localmente…');
    try {
      const resultado = await revisaoOCR.prepararArquivo(arquivo);
      if (!ativo.current || resultado.cancelado) return;
      versaoFonteRef.current += 1;
      if (resultado.tipoResultado === 'texto_local') {
        if (!resultado.textoLocal?.trim()) {
          throw new Error(
            'Não foi encontrado texto no arquivo. Tente outra imagem ou cole o texto.',
          );
        }
        setTexto(resultado.textoLocal);
        setNomeArquivo(arquivo.name);
        setRevisaoTextual(null);
        origemTopicosRef.current = null;
        setTopicos(null);
      } else {
        setNomeArquivo(arquivo.name);
        setRevisaoTextual(null);
        origemTopicosRef.current = null;
        setTopicos(null);
      }
    } catch (err) {
      if (ativo.current) setError(err.message);
    } finally {
      if (ativo.current) setLoading('');
    }
  }

  function abrirRevisaoTextual() {
    if (revisaoOCR.revisaoArquivo) {
      setError('Conclua ou cancele a revisão visual do arquivo antes de estruturar.');
      return;
    }
    if (!texto.trim()) {
      setError('Envie um arquivo ou cole o texto do planejamento.');
      return;
    }
    if (sessaoInvalidadaRef.current) {
      setError('A sessão docente mudou. Feche e reabra a importação para continuar.');
      return;
    }

    setError('');
    const versaoAtual = versaoFonteRef.current;
    const conta = obterContaAtualIA();
    const assinatura = serializarAssinaturaContextoCalendario({
      conta: conta || '',
      turmaId: turmaSelecionada.id,
      anoLetivo,
      versaoFonte: versaoAtual,
    });

    try {
      const rascunho = criarRascunhoRevisaoCalendario({
        text: texto,
        disciplina: turmaSelecionada.disciplina || 'Geral',
        anoLetivo,
        assinaturaContextoBase: assinatura,
        versaoFonte: versaoAtual,
        possuiFonteArquivo: Boolean(nomeArquivo),
      });
      setRevisaoTextual(rascunho);
    } catch (err) {
      setError(err?.message || 'Não foi possível preparar a revisão textual.');
    }
  }

  function verificarOrigemExtracao(origem, signal) {
    if (
      !ativo.current ||
      signal.aborted ||
      opExtracaoIdRef.current !== origem.operacaoId
    ) {
      return 'abortada';
    }
    const contaAtual = obterContaAtualIA();
    if (contaAtual !== origem.conta || contaAtual !== contaMontagemRef.current) {
      sessaoInvalidadaRef.current = true;
      setSessaoInvalidada(true);
      setError(
        'A sessão docente mudou durante a operação. A resposta foi descartada; reabra para tentar novamente.',
      );
      return 'sessao';
    }
    if (
      versaoFonteRef.current !== origem.versaoFonte ||
      turmaSelecionada.id !== origem.turmaId ||
      String(anoLetivo) !== origem.anoLetivo
    ) {
      setError('O texto ou contexto original mudou durante a operação. Revise novamente.');
      return 'fonte';
    }
    return 'ok';
  }

  async function confirmarEOrganizar() {
    if (extraindoRef.current || organizandoIA || salvandoRef.current || sessaoInvalidadaRef.current) {
      return;
    }
    const contaInicio = obterContaAtualIA();
    if (!contaInicio || !contaMontagemRef.current || contaInicio !== contaMontagemRef.current) {
      sessaoInvalidadaRef.current = true;
      setSessaoInvalidada(true);
      setError('A sessão docente mudou. Feche e reabra a importação para continuar.');
      return;
    }
    if (!revisaoTextual || revisaoTextual.confirmado !== true) {
      setError('Marque a confirmação da cópia textual antes de enviar para a IA.');
      return;
    }

    let payload;
    try {
      payload = construirPedidoExternoCalendarioRevisado(revisaoTextual);
    } catch (err) {
      setError(err.message);
      return;
    }

    const operacaoId = ++opExtracaoIdRef.current;
    const controller = new AbortController();
    abortExtracaoRef.current = controller;
    extraindoRef.current = true;

    const origem = Object.freeze({
      operacaoId,
      conta: obterContaAtualIA(),
      turmaId: turmaSelecionada.id,
      anoLetivo: String(anoLetivo),
      versaoFonte: versaoFonteRef.current,
    });

    setOrganizandoIA(true);
    setLoading('Organizando conteúdos com IA…');
    setError('');

    try {
      const authHeaders = await obterHeadersAutenticadosIA({
        signal: controller.signal,
        contaEsperada: origem.conta || undefined,
      });
      if (verificarOrigemExtracao(origem, controller.signal) !== 'ok') return;

      const response = await fetch('/api/calendario/importar', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(payload),
      });
      if (verificarOrigemExtracao(origem, controller.signal) !== 'ok') return;

      const data = await response.json();
      if (verificarOrigemExtracao(origem, controller.signal) !== 'ok') return;

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            data.erro ||
            'Não foi possível extrair os conteúdos.',
        );
      }

      const validados = validarConteudosImportados(data.topicos).map((item) => ({
        ...item,
        id: crypto.randomUUID(),
      }));
      origemTopicosRef.current = Object.freeze({
        conta: origem.conta,
        turmaId: origem.turmaId,
        anoLetivo: origem.anoLetivo,
        versaoFonte: origem.versaoFonte,
      });
      setTopicos(validados);
      setRevisaoTextual(null);
    } catch (err) {
      if (err?.code === 'AI_ACCOUNT_CHANGED' && ativo.current) {
        sessaoInvalidadaRef.current = true;
        setSessaoInvalidada(true);
      }
      if (
        ativo.current &&
        opExtracaoIdRef.current === operacaoId &&
        !controller.signal.aborted
      ) {
        setError(err?.message || 'Não foi possível extrair os conteúdos.');
      }
    } finally {
      if (opExtracaoIdRef.current === operacaoId) {
        extraindoRef.current = false;
        if (abortExtracaoRef.current === controller) {
          abortExtracaoRef.current = null;
        }
        if (ativo.current) {
          setOrganizandoIA(false);
          setLoading('');
        }
      }
    }
  }

  function cancelarRevisao() {
    opExtracaoIdRef.current += 1;
    extraindoRef.current = false;
    abortExtracaoRef.current?.abort();
    abortExtracaoRef.current = null;
    setOrganizandoIA(false);
    setLoading('');
    setRevisaoTextual(null);
    setError('');
  }

  function editar(index, campo, valor) {
    setTopicos((items) =>
      items.map((item, i) => (i === index ? { ...item, [campo]: valor } : item)),
    );
  }

  async function salvar() {
    if (salvandoRef.current || sessaoInvalidadaRef.current || organizandoIA) return;
    setError('');

    const origemTopicos = origemTopicosRef.current;
    const contaAtual = obterContaAtualIA();
    const turmaAtual = turmaSelecionada.id;
    const anoAtual = String(anoLetivo);

    if (
      !origemTopicos ||
      !contaAtual ||
      !origemTopicos.conta ||
      !contaMontagemRef.current ||
      contaAtual !== origemTopicos.conta ||
      contaAtual !== contaMontagemRef.current ||
      turmaAtual !== origemTopicos.turmaId ||
      anoAtual !== origemTopicos.anoLetivo
    ) {
      sessaoInvalidadaRef.current = true;
      setSessaoInvalidada(true);
      setError(
        'A sessão docente ou o contexto do planejamento mudou. Os conteúdos anteriores não foram salvos; feche e reabra no contexto atual.',
      );
      return;
    }

    let revisados;
    try {
      revisados = validarConteudosImportados(topicos).map((item, index) => ({
        ...item,
        id: topicos[index].id,
        associado: false,
      }));
    } catch (err) {
      setError(err?.message || 'Não foi possível validar os conteúdos.');
      return;
    }

    const opSaveId = ++opSalvarIdRef.current;

    salvandoRef.current = true;
    setSalvando(true);
    setLoading('Salvando conteúdos…');

    try {
      if (onSalvar) await onSalvar(revisados, { modo });
      else await salvarPlanejamento(origemTopicos.turmaId, revisados, { modo });

      if (!ativo.current || opSalvarIdRef.current !== opSaveId) return;
      const contaPosSave = obterContaAtualIA();
      if (
        !contaPosSave ||
        contaPosSave !== origemTopicos.conta ||
        contaPosSave !== contaMontagemRef.current ||
        turmaSelecionada.id !== origemTopicos.turmaId ||
        String(anoLetivo) !== origemTopicos.anoLetivo
      ) {
        sessaoInvalidadaRef.current = true;
        setSessaoInvalidada(true);
        setError('A sessão ou turma mudou durante o salvamento. Confirme no contexto atual.');
        return;
      }

      await onImportSuccess?.(revisados);
      if (
        ativo.current &&
        opSalvarIdRef.current === opSaveId &&
        obterContaAtualIA() === origemTopicos.conta &&
        obterContaAtualIA() === contaMontagemRef.current
      ) {
        revisaoOCR.limpar();
        onClose();
      }
    } catch (err) {
      if (ativo.current && opSalvarIdRef.current === opSaveId) {
        setError(err?.message || 'Não foi possível salvar os conteúdos.');
      }
    } finally {
      if (opSalvarIdRef.current === opSaveId) {
        salvandoRef.current = false;
        if (ativo.current) {
          setSalvando(false);
          setLoading('');
        }
      }
    }
  }

  function fecharModal() {
    ativo.current = false;
    opExtracaoIdRef.current += 1;
    opSalvarIdRef.current += 1;
    extraindoRef.current = false;
    salvandoRef.current = false;
    origemTopicosRef.current = null;
    abortExtracaoRef.current?.abort();
    abortExtracaoRef.current = null;
    revisaoOCR.limpar();
    onClose();
  }

  const bloqueadoFechar = salvando || revisaoOCR.preparando;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="importar-conteudos-titulo"
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]"
      >
        <header className="flex items-center justify-between px-6 py-4 border-b">
          <h2
            id="importar-conteudos-titulo"
            className="text-lg font-bold text-[#25104a] flex items-center gap-2"
          >
            <FileText className="w-5 h-5 text-[#6315d9]" />
            Importar conteúdos
          </h2>
          <button
            aria-label="Fechar importação"
            onClick={fecharModal}
            disabled={bloqueadoFechar}
          >
            <X className="w-5 h-5" />
          </button>
        </header>
        <div className="p-6 overflow-y-auto space-y-4 text-[#25104a]">
          <p className="text-sm">
            {turmaSelecionada.nome} · Ano letivo {anoLetivo}. Envie um arquivo ou cole texto; revise antes de enviar e salvar.
          </p>
          {error && (
            <div
              role="alert"
              className="p-3 rounded bg-[#F3EDFF] border border-[#E2D9F7] text-[#5411B8] text-sm"
            >
              {error}
            </div>
          )}
          {!topicos ? (
            <>
              <input
                ref={inputRef}
                aria-label="Arquivo do planejamento"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md"
                className="hidden"
                disabled={ocupado}
                onChange={lerArquivo}
              />
              <button
                type="button"
                className="btn-brand-navy flex items-center gap-2"
                disabled={ocupado}
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                Enviar PDF, imagem ou documento
              </button>
              {nomeArquivo && (
                <p className="text-sm break-all">Arquivo: {nomeArquivo}</p>
              )}
              <p className="text-xs text-[#5B4B86]">
                PDF/DOCX/TXT/MD até 15 MB; imagens JPG/PNG/WebP até 7 MB. PDF escaneado: até 10 páginas. Imagens passam por revisão visual local antes do OCR; organização dos conteúdos exige conferência de cópia textual e sua chave de IA conectada.
              </p>

              {revisaoOCR.propsPainel && (
                <PainelRevisaoArquivoIA
                  {...revisaoOCR.propsPainel}
                  ocupado={Boolean(loading || revisaoOCR.preparando)}
                  onConfirmarOCR={() =>
                    revisaoOCR.confirmarOCR({
                      onConcluido: ({ textoFinal, fonteArquivo }) => {
                        if (!ativo.current) return;
                        versaoFonteRef.current += 1;
                        setTexto(textoFinal);
                        setNomeArquivo(fonteArquivo?.nome || nomeArquivo);
                        setRevisaoTextual(null);
                        origemTopicosRef.current = null;
                        setTopicos(null);
                      },
                    })
                  }
                />
              )}

              <label
                className="block text-sm font-medium"
                htmlFor="texto-planejamento"
              >
                Texto do planejamento
              </label>
              <textarea
                id="texto-planejamento"
                value={texto}
                onChange={(e) => atualizarFonteManual(e.target.value)}
                disabled={ocupado}
                className="w-full h-56 p-3 border rounded-lg text-sm"
                placeholder="Cole o planejamento aqui ou revise o texto extraído do arquivo."
              />

              {revisaoTextual && (
                <RevisaoImportacaoCalendario
                  revisao={revisaoTextual}
                  alertasLocais={alertasLocais}
                  ocupado={ocupado}
                  sessaoInvalidada={sessaoInvalidada}
                  onEditarCampo={(campo, valor) =>
                    setRevisaoTextual((atual) =>
                      atualizarCampoCopiaCalendario(atual, campo, valor),
                    )
                  }
                  onAlternarConfirmacao={(checked) =>
                    setRevisaoTextual((atual) =>
                      definirConfirmacaoCalendario(atual, checked),
                    )
                  }
                  onConfirmarOrganizacao={confirmarEOrganizar}
                  onCancelar={cancelarRevisao}
                />
              )}
            </>
          ) : (
            <>
              <p className="text-sm">
                Revise os {topicos.length} conteúdos, a sequência e a quantidade de aulas de cada um.
              </p>
              {topicos.map((topico, index) => (
                <fieldset
                  key={index}
                  className="border rounded-lg p-3 space-y-2"
                  disabled={ocupado}
                >
                  <legend className="text-sm font-semibold">
                    Conteúdo {index + 1}
                  </legend>
                  <label className="block text-sm">
                    Título do conteúdo {index + 1}
                    <input
                      aria-label={`Título do conteúdo ${index + 1}`}
                      value={topico.titulo}
                      onChange={(e) => editar(index, 'titulo', e.target.value)}
                      className="w-full border rounded p-2"
                    />
                  </label>
                  <label className="block text-sm">
                    Descrição do conteúdo {index + 1}
                    <textarea
                      value={topico.descricao}
                      onChange={(e) =>
                        editar(index, 'descricao', e.target.value)
                      }
                      className="w-full border rounded p-2"
                    />
                  </label>
                  <label className="block text-sm">
                    Duração do conteúdo {index + 1} (aulas)
                    <input
                      type="number"
                      min="1"
                      max="200"
                      step="1"
                      value={topico.duracaoEstimadaAulas}
                      onChange={(e) =>
                        editar(index, 'duracaoEstimadaAulas', e.target.value)
                      }
                      className="ml-2 w-20 border rounded p-2"
                    />
                  </label>
                  <button
                    type="button"
                    className="text-sm text-[#5411B8] underline"
                    onClick={() =>
                      setTopicos((items) => items.filter((_, i) => i !== index))
                    }
                  >
                    Remover conteúdo {index + 1}
                  </button>
                </fieldset>
              ))}
              <fieldset disabled={ocupado} className="space-y-2 text-sm">
                <legend className="font-semibold mb-2">Como salvar?</legend>
                <label className="block">
                  <input
                    type="radio"
                    name="modo-importacao"
                    checked={modo === 'mesclar'}
                    onChange={() => setModo('mesclar')}
                  />{' '}
                  Adicionar aos conteúdos existentes
                </label>
                <label className="block">
                  <input
                    type="radio"
                    name="modo-importacao"
                    checked={modo === 'substituir'}
                    onChange={() => setModo('substituir')}
                  />{' '}
                  Substituir conteúdos pendentes
                </label>
                <p className="text-xs text-[#5B4B86]">
                  Conteúdos vinculados a aulas e histórico de realização serão preservados.
                </p>
              </fieldset>
            </>
          )}
        </div>
        <footer className="p-4 border-t flex flex-wrap items-center justify-end gap-3">
          {loading && (
            <span role="status" className="text-sm flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {loading}
            </span>
          )}
          <button
            type="button"
            onClick={fecharModal}
            disabled={bloqueadoFechar}
            className="btn-brand-ghost"
          >
            Cancelar
          </button>
          {topicos && (
            <button
              type="button"
              onClick={() => {
                origemTopicosRef.current = null;
                setTopicos(null);
                setError('');
              }}
              disabled={ocupado}
              className="btn-brand-ghost"
            >
              Voltar ao texto
            </button>
          )}
          {(!revisaoTextual || topicos) && (
            <button
              type="button"
              onClick={topicos ? salvar : abrirRevisaoTextual}
              disabled={
                ocupado ||
                sessaoInvalidada ||
                Boolean(revisaoOCR.revisaoArquivo) ||
                (topicos && !topicos.length)
              }
              className="btn-brand-primary"
            >
              {topicos ? 'Salvar conteúdos' : 'Extrair conteúdos'}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
