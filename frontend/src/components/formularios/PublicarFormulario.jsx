'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function normalizarBusca(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function defaultLocalDatetime(dias = 7) {
  const d = new Date(Date.now() + dias * 86_400_000);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

const aplicacaoAtiva = ap => Boolean(ap?.reaberturaAtiva) || (ap?.estadoEfetivo || ap?.estado || 'aberta') === 'aberta';
const estadoPublicacao = ap => ap?.reaberturaAtiva ? 'reaberta para pendentes' : ap?.estadoEfetivo || ap?.estado || 'aberta';

export function PublicarFormulario({
  formId,
  revisao,
  tituloPadrao,
  turmas = [],
  aplicacoesExistentes = [],
  onCarregarDestinatariosAplicacao,
  temAlteracoesNaoSalvas = false,
  onPublicar,
}) {
  const [turmaId, setTurmaId] = useState(() => (turmas.length === 1 ? turmas[0]?.id || '' : ''));
  const [selecionados, setSelecionados] = useState(() => new Set());
  const [buscaAluno, setBuscaAluno] = useState('');
  const [prevTituloPadrao, setPrevTituloPadrao] = useState(tituloPadrao || '');
  const [tituloAplicacao, setTituloAplicacao] = useState(tituloPadrao || '');
  const [evento, setEvento] = useState('Jogos Escolares');
  const [prazoLocal, setPrazoLocal] = useState(() => defaultLocalDatetime(7));
  const [confirmarDuplicata, setConfirmarDuplicata] = useState(false);
  const [carregandoDestId, setCarregandoDestId] = useState('');
  const [infoSelecao, setInfoSelecao] = useState('');
  const [publicando, setPublicando] = useState(false);
  const [erro, setErro] = useState('');
  const [recibo, setRecibo] = useState(null);
  const reqIdRef = useRef(null);
  const cargaDestSeqRef = useRef(0);
  const vivoRef = useRef(true);

  if ((tituloPadrao || '') !== prevTituloPadrao) {
    const proximoPadrao = tituloPadrao || '';
    const estavaSincronizado = !tituloAplicacao.trim() || tituloAplicacao === prevTituloPadrao;
    setPrevTituloPadrao(proximoPadrao);
    if (estavaSincronizado) {
      setTituloAplicacao(proximoPadrao);
    }
  }

  useEffect(() => {
    vivoRef.current = true;
    return () => {
      vivoRef.current = false;
      cargaDestSeqRef.current += 1;
    };
  }, []);

  const turmaEfetiva = turmaId || (turmas.length === 1 ? turmas[0]?.id || '' : '');
  const turmaAtual = useMemo(
    () => (turmas || []).find((t) => t.id === turmaEfetiva) || null,
    [turmas, turmaEfetiva]
  );

  const resumoPorTurma = useMemo(() => {
    const mapa = new Map();
    for (const ap of aplicacoesExistentes || []) {
      if (!ap?.turmaId) continue;
      const atual = mapa.get(ap.turmaId);
      if (!atual || (aplicacaoAtiva(ap) && !aplicacaoAtiva(atual))) {
        mapa.set(ap.turmaId, ap);
      }
    }
    return mapa;
  }, [aplicacoesExistentes]);

  const aplicacaoAbertaTurma = useMemo(() => {
    if (!turmaEfetiva) return null;
    return (
      (aplicacoesExistentes || []).find(
        (ap) => ap?.turmaId === turmaEfetiva && aplicacaoAtiva(ap)
      ) || null
    );
  }, [aplicacoesExistentes, turmaEfetiva]);

  const alunos = useMemo(() => turmaAtual?.alunos || [], [turmaAtual]);
  const termoBusca = normalizarBusca(buscaAluno);
  const alunosFiltrados = useMemo(() => {
    if (!termoBusca) return alunos;
    return alunos.filter((a) => normalizarBusca(a?.nome).includes(termoBusca));
  }, [alunos, termoBusca]);

  const alternarAluno = (id) => {
    setInfoSelecao('');
    setSelecionados((prev) => {
      const prox = new Set(prev);
      if (prox.has(id)) prox.delete(id);
      else prox.add(id);
      return prox;
    });
  };

  const selecionarTodos = () => {
    setInfoSelecao('');
    setSelecionados(new Set(alunos.map((a) => a.id)));
  };

  const selecionarFiltrados = () => {
    setInfoSelecao('');
    setSelecionados((prev) => {
      const prox = new Set(prev);
      for (const a of alunosFiltrados) prox.add(a.id);
      return prox;
    });
  };

  const limparSelecao = () => {
    setInfoSelecao('');
    setSelecionados(new Set());
  };

  const visualizarPublicacaoExistente = async (ap) => {
    if (!ap?.turmaId) return;
    const seq = ++cargaDestSeqRef.current;
    setErro('');
    setInfoSelecao('');
    setTurmaId(ap.turmaId);
    setBuscaAluno('');
    setConfirmarDuplicata(false);
    setSelecionados(new Set());
    if (!onCarregarDestinatariosAplicacao) return;

    setCarregandoDestId(ap.id);
    try {
      const ids = await onCarregarDestinatariosAplicacao(ap.id);
      if (!vivoRef.current || cargaDestSeqRef.current !== seq) return;
      setSelecionados(new Set(ids || []));
      setInfoSelecao(
        `Exibindo ${(ids || []).length} destinatário(s) configurados na publicação da turma ${ap.turmaNome || ap.turmaId}.`
      );
    } catch (e) {
      if (!vivoRef.current || cargaDestSeqRef.current !== seq) return;
      setErro(e?.message || 'Não foi possível carregar os destinatários desta publicação.');
    } finally {
      if (vivoRef.current && cargaDestSeqRef.current === seq) {
        setCarregandoDestId('');
      }
    }
  };

  const publicar = async () => {
    if (publicando) return;
    setErro('');
    if (temAlteracoesNaoSalvas) {
      setErro('Salve as alterações do formulário antes de publicar a versão imutável.');
      return;
    }
    const prazoEmMs = new Date(prazoLocal).getTime();
    if (!Number.isFinite(prazoEmMs) || prazoEmMs <= Date.now()) {
      setErro('Informe um prazo futuro válido.');
      return;
    }
    if (!turmaEfetiva || selecionados.size === 0) {
      setErro('Selecione uma turma e ao menos um estudante.');
      return;
    }
    if (aplicacaoAbertaTurma && !confirmarDuplicata) {
      setErro(
        `Já existe uma aplicação aberta deste formulário para a turma ${turmaAtual?.nome || turmaEfetiva}. Marque a confirmação para publicar mesmo assim ou acompanhe a aplicação existente.`
      );
      return;
    }

    setPublicando(true);
    reqIdRef.current ||= crypto.randomUUID();
    try {
      const res = await onPublicar({
        formId,
        expectedRevision: revisao,
        turmaId: turmaEfetiva,
        destinatarioIds: [...selecionados],
        prazoEmMs,
        tituloAplicacao,
        evento,
        requestId: reqIdRef.current,
        bloquearDuplicataAberta: !confirmarDuplicata,
      });
      if (!vivoRef.current) return;
      reqIdRef.current = null;
      setRecibo(res.aplicacao);
      setSelecionados(new Set());
      setBuscaAluno('');
      setConfirmarDuplicata(false);
      setInfoSelecao('');
      if (turmas.length > 1) {
        setTurmaId('');
      }
    } catch (e) {
      if (!vivoRef.current) return;
      setErro(e?.message || 'Não foi possível publicar.');
    } finally {
      if (vivoRef.current) setPublicando(false);
    }
  };

  const bloqueadoPorDuplicata = Boolean(aplicacaoAbertaTurma) && !confirmarDuplicata;

  return (
    <section aria-label="Publicar formulário" className="space-y-4 rounded-3xl border border-[#E2D9F7] bg-white p-5">
      <h3 className="text-lg font-black text-[#25104A]">Publicar para uma turma</h3>

      {aplicacoesExistentes.length > 0 && (
        <div
          aria-label="Publicações deste formulário"
          className="space-y-2 rounded-2xl border border-[#E2D9F7] bg-[#FCFAFF] p-4"
        >
          <p className="text-xs font-black uppercase tracking-wide text-[#5B4B86]">
            Publicações deste formulário ({aplicacoesExistentes.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {aplicacoesExistentes.map((ap) => {
              const estado = estadoPublicacao(ap);
              return (
                <div
                  key={ap.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2D9F7] bg-white px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#25104A]">
                      Turma {ap.turmaNome || ap.turmaId} · {estado}
                    </p>
                    <p className="truncate text-[#5B4B86]">
                      {ap.totalDestinatariosOriginal || 0} destinatários
                      {ap.titulo ? ` · ${ap.titulo}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {onCarregarDestinatariosAplicacao && (
                      <button
                        type="button"
                        disabled={carregandoDestId === ap.id}
                        onClick={() => visualizarPublicacaoExistente(ap)}
                        className="rounded-lg border border-[#E2D9F7] bg-[#F8F5FF] px-2.5 py-1 font-bold text-[#25104A] disabled:opacity-50"
                      >
                        {carregandoDestId === ap.id ? 'Carregando...' : 'Ver turma e destinatários'}
                      </button>
                    )}
                    <a
                      href={`/avaliacoes/aplicacoes/${ap.id}`}
                      className="font-black text-[#6315D9] underline"
                    >
                      Acompanhar →
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-bold text-[#25104A]">
          Turma
          <select
            value={turmaEfetiva}
            onChange={(e) => {
              cargaDestSeqRef.current += 1;
              setCarregandoDestId('');
              setTurmaId(e.target.value);
              setSelecionados(new Set());
              setBuscaAluno('');
              setConfirmarDuplicata(false);
              setInfoSelecao('');
              setErro('');
            }}
            className="mt-1 min-h-11 w-full rounded-xl border-2 border-[#E2D9F7] bg-white p-2.5 font-normal"
          >
            <option value="">Selecione a turma</option>
            {turmas.map((t) => {
              const apTurma = resumoPorTurma.get(t.id);
              const estado = apTurma ? estadoPublicacao(apTurma) : '';
              return (
                <option key={t.id} value={t.id}>
                  {t.nome}
                  {estado ? ` (já publicada · ${estado})` : ''}
                </option>
              );
            })}
          </select>
        </label>
        <label className="text-sm font-bold text-[#25104A]">
          Prazo (horário local)
          <input
            type="datetime-local"
            value={prazoLocal}
            onChange={(e) => setPrazoLocal(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border-2 border-[#E2D9F7] p-2.5 font-normal"
          />
        </label>
        <label className="text-sm font-bold text-[#25104A]">
          Título da aplicação
          <input
            type="text"
            maxLength={180}
            value={tituloAplicacao}
            onChange={(e) => setTituloAplicacao(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border-2 border-[#E2D9F7] p-2.5 font-normal"
          />
        </label>
        <label className="text-sm font-bold text-[#25104A]">
          Evento pedagógico (editável)
          <input
            type="text"
            maxLength={120}
            value={evento}
            onChange={(e) => setEvento(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border-2 border-[#E2D9F7] p-2.5 font-normal"
          />
        </label>
      </div>

      {aplicacaoAbertaTurma && (
        <div
          role="alert"
          className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <p className="font-bold">
            A turma {turmaAtual?.nome || turmaEfetiva} já possui uma aplicação aberta deste formulário (
            {aplicacaoAbertaTurma.totalDestinatariosOriginal || 0} destinatários).{' '}
            <a href={`/avaliacoes/aplicacoes/${aplicacaoAbertaTurma.id}`} className="underline">
              Acompanhar publicação atual →
            </a>
          </p>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={confirmarDuplicata}
              onChange={(e) => setConfirmarDuplicata(e.target.checked)}
            />
            <span>Publicar mesmo assim (criar nova aplicação aberta para esta turma)</span>
          </label>
        </div>
      )}

      {turmaAtual && (
        <div className="space-y-3 rounded-2xl bg-[#F8F5FF] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#25104A]">
              Destinatários ({selecionados.size}/{alunos.length})
            </span>
            <div className="flex flex-wrap gap-2">
              {termoBusca && alunosFiltrados.length > 0 && (
                <button type="button" onClick={selecionarFiltrados} className="rounded-lg border border-[#6315D9] bg-white px-3 py-1 text-xs font-bold text-[#6315D9]">
                  Selecionar filtrados
                </button>
              )}
              <button type="button" onClick={selecionarTodos} className="rounded-lg border border-[#E2D9F7] bg-white px-3 py-1 text-xs font-bold">
                Selecionar todos
              </button>
              <button type="button" onClick={limparSelecao} className="rounded-lg border border-[#E2D9F7] bg-white px-3 py-1 text-xs font-bold">
                Limpar
              </button>
            </div>
          </div>

          {infoSelecao && (
            <p role="status" className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#5B4B86]">
              {infoSelecao}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label="Buscar estudante por nome"
              placeholder="Buscar estudante por nome..."
              value={buscaAluno}
              onChange={(e) => setBuscaAluno(e.target.value)}
              className="min-h-10 flex-1 rounded-xl border border-[#E2D9F7] bg-white px-3 py-2 text-xs text-[#25104A]"
            />
            {buscaAluno && (
              <button
                type="button"
                onClick={() => setBuscaAluno('')}
                className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 py-2 text-xs font-bold text-[#5B4B86]"
              >
                Limpar busca
              </button>
            )}
          </div>

          {termoBusca && (
            <p className="text-[11px] font-semibold text-[#5B4B86]">
              Exibindo {alunosFiltrados.length} de {alunos.length}
            </p>
          )}

          {alunos.length > 0 && alunosFiltrados.length === 0 ? (
            <p className="rounded-xl bg-white p-3 text-center text-xs text-[#5B4B86]">
              Nenhum estudante encontrado para esta busca.
            </p>
          ) : (
            <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">
              {alunosFiltrados.map((a) => (
                <label key={a.id} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={selecionados.has(a.id)}
                    onChange={() => alternarAluno(a.id)}
                  />
                  <span className="truncate">{a.nome}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {temAlteracoesNaoSalvas && (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-900">
          Há alterações não salvas no editor. Salve o formulário antes de publicar a versão imutável.
        </p>
      )}
      {erro && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-800">
          {erro}
        </p>
      )}
      {recibo && (
        <p role="status" className="rounded-xl bg-green-50 p-3 text-xs font-bold text-green-900">
          Aplicação publicada!{' '}
          <a href={`/avaliacoes/aplicacoes/${recibo.id}`} className="underline">
            Abrir acompanhamento →
          </a>
        </p>
      )}

      <button
        type="button"
        disabled={
          publicando ||
          temAlteracoesNaoSalvas ||
          !turmaEfetiva ||
          selecionados.size === 0 ||
          bloqueadoPorDuplicata
        }
        onClick={publicar}
        className="min-h-11 rounded-xl bg-[#6315D9] px-6 py-2 text-sm font-black text-white disabled:opacity-50"
      >
        {publicando ? 'Publicando...' : 'Publicar versão imutável'}
      </button>
    </section>
  );
}
