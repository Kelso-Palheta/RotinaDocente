'use client';
import React, { useEffect, useRef, useState } from 'react';
import { TIPOS_PERGUNTA } from '@/dominio/formularios/modelo';
import { RendererFormulario } from './RendererFormulario';

const ROTULOS_TIPO = {
  texto_curto: 'Texto curto',
  texto_longo: 'Texto longo',
  selecao_unica: 'Seleção única',
  selecao_multipla: 'Seleção múltipla',
  escala: 'Escala 1–5',
  autoavaliacao: 'Autoavaliação 0–10',
};

function coletarIdsFormulario(form) {
  const ids = new Set();
  for (const s of form?.secoes || []) {
    if (s?.id) ids.add(s.id);
    for (const p of s?.perguntas || []) {
      if (p?.id) ids.add(p.id);
      for (const op of p?.opcoes || []) {
        if (op?.id) ids.add(op.id);
      }
    }
  }
  return ids;
}

function gerarIdUnico(prefixo, form, seqRef) {
  const existentes = coletarIdsFormulario(form);
  let candidato = '';
  do {
    seqRef.current += 1;
    candidato = `${prefixo}_${seqRef.current}`;
  } while (existentes.has(candidato));
  return candidato;
}

function moverItem(lista, de, para) {
  if (para < 0 || para >= lista.length) return lista;
  const copia = [...lista];
  const [item] = copia.splice(de, 1);
  copia.splice(para, 0, item);
  return copia;
}

export function EditorFormulario({ formularioInicial, uid, onSalvar, onSujoChange }) {
  const [prevChave, setPrevChave] = useState(`${uid}_${formularioInicial?.id}`);
  const [form, setForm] = useState(formularioInicial);
  const [sujo, setSujo] = useState(false);
  const [modoPrevia, setModoPrevia] = useState(false);
  const [respostasPrevia, setRespostasPrevia] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [status, setStatus] = useState('');
  const emVoo = useRef(false);
  const uidRef = useRef(uid);
  const seqRef = useRef(0);
  const edicaoSeqRef = useRef(0);
  const idGenRef = useRef(1);
  const vivo = useRef(true);

  const chaveAtual = `${uid}_${formularioInicial?.id}`;
  if (chaveAtual !== prevChave) {
    setPrevChave(chaveAtual);
    setForm(formularioInicial);
    setSujo(false);
    setSalvando(false);
    setErro('');
    setStatus('');
  }

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      seqRef.current += 1;
      emVoo.current = false;
    };
  }, []);

  useEffect(() => {
    uidRef.current = uid;
    seqRef.current += 1;
    emVoo.current = false;
  }, [uid, formularioInicial?.id]);

  useEffect(() => {
    if (!sujo) return;
    const onUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [sujo]);

  const editarForm = (updater) => {
    edicaoSeqRef.current += 1;
    setSujo(true);
    onSujoChange?.(true);
    setForm((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  };

  const salvar = async () => {
    if (emVoo.current || salvando) return;
    emVoo.current = true;
    const seq = ++seqRef.current;
    const uidInicial = uidRef.current;
    const edicaoInicial = edicaoSeqRef.current;
    const snapshotEnvio = form;
    setSalvando(true);
    setErro('');
    try {
      const atualizado = await onSalvar(snapshotEnvio);
      if (!vivo.current || seqRef.current !== seq || uidRef.current !== uidInicial) return;
      if (edicaoSeqRef.current === edicaoInicial) {
        if (atualizado) setForm(atualizado);
        setSujo(false);
        onSujoChange?.(false);
      } else if (atualizado?.revisao !== undefined) {
        setForm((atual) => ({ ...atual, revisao: atualizado.revisao }));
      }
      setStatus(`Salvo · revisão ${atualizado?.revisao || snapshotEnvio.revisao || 1}`);
    } catch (e) {
      if (!vivo.current || seqRef.current !== seq || uidRef.current !== uidInicial) return;
      setErro(e?.message || 'Não foi possível salvar o formulário.');
    } finally {
      if (seqRef.current === seq) {
        emVoo.current = false;
        if (vivo.current && uidRef.current === uidInicial) setSalvando(false);
      }
    }
  };

  const adicionarSecao = () => {
    editarForm((f) => {
      const secId = gerarIdUnico('sec', f, idGenRef);
      const pergId = gerarIdUnico('perg', f, idGenRef);
      return {
        ...f,
        secoes: [
          ...(f.secoes || []),
          {
            id: secId,
            titulo: `Nova seção ${(f.secoes?.length || 0) + 1}`,
            descricao: '',
            perguntas: [
              {
                id: pergId,
                tipo: 'texto_longo',
                enunciado: 'Nova pergunta',
                ajuda: '',
                obrigatoria: false,
              },
            ],
          },
        ],
      };
    });
  };

  const removerSecao = (secIdx) => {
    editarForm((f) =>
      f.secoes.length <= 1
        ? f
        : { ...f, secoes: f.secoes.filter((_, idx) => idx !== secIdx) }
    );
  };

  const moverSecao = (secIdx, delta) => {
    editarForm((f) => ({
      ...f,
      secoes: moverItem(f.secoes, secIdx, secIdx + delta),
    }));
  };

  const adicionarPergunta = (secIdx) => {
    editarForm((f) => {
      const pid = gerarIdUnico('perg', f, idGenRef);
      return {
        ...f,
        secoes: f.secoes.map((s, i) =>
          i === secIdx
            ? {
                ...s,
                perguntas: [
                  ...s.perguntas,
                  {
                    id: pid,
                    tipo: 'texto_curto',
                    enunciado: 'Nova pergunta',
                    ajuda: '',
                    obrigatoria: false,
                  },
                ],
              }
            : s
        ),
      };
    });
  };

  const atualizarPergunta = (secIdx, pIdx, patch) => {
    editarForm((f) => ({
      ...f,
      secoes: f.secoes.map((s, i) =>
        i === secIdx
          ? {
              ...s,
              perguntas: s.perguntas.map((p, j) => (j === pIdx ? { ...p, ...patch } : p)),
            }
          : s
      ),
    }));
  };

  const moverPergunta = (secIdx, pIdx, delta) => {
    editarForm((f) => ({
      ...f,
      secoes: f.secoes.map((s, i) =>
        i === secIdx ? { ...s, perguntas: moverItem(s.perguntas, pIdx, pIdx + delta) } : s
      ),
    }));
  };

  const removerPergunta = (secIdx, pIdx) => {
    editarForm((f) => ({
      ...f,
      secoes: f.secoes.map((s, i) =>
        i === secIdx && s.perguntas.length > 1
          ? { ...s, perguntas: s.perguntas.filter((_, j) => j !== pIdx) }
          : s
      ),
    }));
  };

  const adicionarOpcao = (secIdx, pIdx) => {
    editarForm((f) => {
      const opId = gerarIdUnico('op', f, idGenRef);
      return {
        ...f,
        secoes: f.secoes.map((s, i) =>
          i === secIdx
            ? {
                ...s,
                perguntas: s.perguntas.map((p, j) =>
                  j === pIdx
                    ? {
                        ...p,
                        opcoes: [
                          ...(p.opcoes || []),
                          { id: opId, texto: `Opção ${(p.opcoes?.length || 0) + 1}`, exclusiva: false },
                        ],
                      }
                    : p
                ),
              }
            : s
        ),
      };
    });
  };

  const atualizarOpcao = (secIdx, pIdx, oIdx, patch) => {
    editarForm((f) => ({
      ...f,
      secoes: f.secoes.map((s, i) =>
        i === secIdx
          ? {
              ...s,
              perguntas: s.perguntas.map((p, j) =>
                j === pIdx
                  ? {
                      ...p,
                      opcoes: (p.opcoes || []).map((o, k) => (k === oIdx ? { ...o, ...patch } : o)),
                    }
                  : p
              ),
            }
          : s
      ),
    }));
  };

  const removerOpcao = (secIdx, pIdx, oIdx) => {
    editarForm((f) => ({
      ...f,
      secoes: f.secoes.map((s, i) =>
        i === secIdx
          ? {
              ...s,
              perguntas: s.perguntas.map((p, j) =>
                j === pIdx && (p.opcoes?.length || 0) > 2
                  ? { ...p, opcoes: p.opcoes.filter((_, k) => k !== oIdx) }
                  : p
              ),
            }
          : s
      ),
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E2D9F7] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModoPrevia(false)}
            aria-pressed={!modoPrevia}
            className={`min-h-11 rounded-xl px-4 py-2 text-sm font-bold ${
              !modoPrevia ? 'bg-[#6315D9] text-white' : 'border border-[#E2D9F7] bg-white text-[#25104A]'
            }`}
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setModoPrevia(true)}
            aria-pressed={modoPrevia}
            className={`min-h-11 rounded-xl px-4 py-2 text-sm font-bold ${
              modoPrevia ? 'bg-[#6315D9] text-white' : 'border border-[#E2D9F7] bg-white text-[#25104A]'
            }`}
          >
            Prévia
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {sujo && (
            <span className="text-xs font-bold text-amber-800">Alterações não salvas</span>
          )}
          {status && (
            <span role="status" className="text-xs font-bold text-[#6315D9]">
              {status}
            </span>
          )}
          <button
            type="button"
            disabled={salvando}
            onClick={salvar}
            className="min-h-11 rounded-xl bg-[#6315D9] px-5 py-2 text-sm font-black text-white disabled:opacity-50"
          >
            {salvando ? 'Salvando...' : 'Salvar rascunho'}
          </button>
        </div>
      </div>

      {erro && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-bold text-red-800">
          {erro}
        </p>
      )}

      {modoPrevia ? (
        <RendererFormulario
          formulario={form}
          respostas={respostasPrevia}
          onChange={setRespostasPrevia}
        />
      ) : (
        <div className="space-y-5">
          <section className="space-y-3 rounded-3xl border border-[#E2D9F7] bg-white p-5">
            <label className="block text-sm font-bold text-[#25104A]">
              Título do formulário
              <input
                type="text"
                maxLength={180}
                value={form.titulo || ''}
                onChange={(e) => editarForm((f) => ({ ...f, titulo: e.target.value }))}
                className="mt-1 min-h-11 w-full rounded-xl border-2 border-[#E2D9F7] p-3 font-normal"
              />
            </label>
            <label className="block text-sm font-bold text-[#25104A]">
              Descrição
              <textarea
                rows={2}
                maxLength={2000}
                value={form.descricao || ''}
                onChange={(e) => editarForm((f) => ({ ...f, descricao: e.target.value }))}
                className="mt-1 w-full rounded-xl border-2 border-[#E2D9F7] p-3 font-normal"
              />
            </label>
            <label className="block text-sm font-bold text-[#25104A]">
              Instruções aos estudantes
              <textarea
                rows={2}
                maxLength={2000}
                value={form.instrucoes || ''}
                onChange={(e) => editarForm((f) => ({ ...f, instrucoes: e.target.value }))}
                className="mt-1 w-full rounded-xl border-2 border-[#E2D9F7] p-3 font-normal"
              />
            </label>
          </section>

          {(form.secoes || []).map((sec, si) => (
            <section key={sec.id} className="space-y-4 rounded-3xl border border-[#E2D9F7] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  aria-label={`Título da seção ${si + 1}`}
                  type="text"
                  maxLength={180}
                  value={sec.titulo}
                  onChange={(e) =>
                    editarForm((f) => ({
                      ...f,
                      secoes: f.secoes.map((s, idx) => (idx === si ? { ...s, titulo: e.target.value } : s)),
                    }))
                  }
                  className="min-h-11 flex-1 rounded-xl border-2 border-[#E2D9F7] p-2.5 font-bold text-[#25104A]"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-label={`Mover seção ${si + 1} acima`}
                    disabled={si === 0}
                    onClick={() => moverSecao(si, -1)}
                    className="min-h-11 rounded-xl border border-[#E2D9F7] px-2.5 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Mover seção ${si + 1} abaixo`}
                    disabled={si === form.secoes.length - 1}
                    onClick={() => moverSecao(si, 1)}
                    className="min-h-11 rounded-xl border border-[#E2D9F7] px-2.5 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => adicionarPergunta(si)}
                    className="min-h-11 rounded-xl border border-[#E2D9F7] px-3 py-2 text-xs font-bold text-[#25104A]"
                  >
                    + Pergunta
                  </button>
                  <button
                    type="button"
                    disabled={form.secoes.length <= 1}
                    onClick={() => removerSecao(si)}
                    className="min-h-11 rounded-xl border border-[#E2D9F7] px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-40"
                  >
                    Excluir seção
                  </button>
                </div>
              </div>

              {(sec.perguntas || []).map((p, pi) => (
                <div key={p.id} className="space-y-3 rounded-2xl border border-[#F0EAFC] bg-[#FCFAFF] p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
                    <input
                      aria-label={`Enunciado da pergunta ${pi + 1}`}
                      type="text"
                      maxLength={1000}
                      value={p.enunciado}
                      onChange={(e) => atualizarPergunta(si, pi, { enunciado: e.target.value })}
                      className="min-h-11 rounded-xl border border-[#E2D9F7] bg-white p-2.5 text-sm font-semibold"
                    />
                    <select
                      aria-label={`Tipo da pergunta ${pi + 1}`}
                      value={p.tipo}
                      onChange={(e) => {
                        const novoTipo = e.target.value;
                        const patch = { tipo: novoTipo };
                        if ((novoTipo === 'selecao_unica' || novoTipo === 'selecao_multipla') && !p.opcoes?.length) {
                          patch.opcoes = [
                            { id: gerarIdUnico('op', form, idGenRef), texto: 'Opção 1', exclusiva: false },
                            { id: gerarIdUnico('op', form, idGenRef), texto: 'Opção 2', exclusiva: false },
                          ];
                        }
                        if (novoTipo === 'escala' && p.permiteNaoSeAplica === undefined) {
                          patch.permiteNaoSeAplica = true;
                        }
                        atualizarPergunta(si, pi, patch);
                      }}
                      className="min-h-11 rounded-xl border border-[#E2D9F7] bg-white p-2.5 text-sm"
                    >
                      {TIPOS_PERGUNTA.map((t) => (
                        <option key={t} value={t}>
                          {ROTULOS_TIPO[t]}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-label={`Mover pergunta ${pi + 1} acima`}
                        disabled={pi === 0}
                        onClick={() => moverPergunta(si, pi, -1)}
                        className="min-h-11 rounded-xl border border-[#E2D9F7] px-2.5 py-2 text-xs font-bold disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`Mover pergunta ${pi + 1} abaixo`}
                        disabled={pi === sec.perguntas.length - 1}
                        onClick={() => moverPergunta(si, pi, 1)}
                        className="min-h-11 rounded-xl border border-[#E2D9F7] px-2.5 py-2 text-xs font-bold disabled:opacity-40"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        disabled={sec.perguntas.length <= 1}
                        onClick={() => removerPergunta(si, pi)}
                        className="min-h-11 rounded-xl border border-[#E2D9F7] px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-40"
                      >
                        Remover
                      </button>
                    </div>
                  </div>

                  <label className="block text-xs font-bold text-[#5B4B86]">
                    Texto de ajuda (opcional)
                    <input
                      type="text"
                      maxLength={500}
                      value={p.ajuda || ''}
                      onChange={(e) => atualizarPergunta(si, pi, { ajuda: e.target.value })}
                      className="mt-1 min-h-10 w-full rounded-xl border border-[#E2D9F7] bg-white p-2 font-normal text-[#25104A]"
                    />
                  </label>

                  {(p.tipo === 'selecao_unica' || p.tipo === 'selecao_multipla') && (
                    <div className="space-y-2 rounded-xl border border-[#E2D9F7] bg-white p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#25104A]">Opções</span>
                        <button
                          type="button"
                          onClick={() => adicionarOpcao(si, pi)}
                          className="rounded-lg border border-[#E2D9F7] px-2.5 py-1 text-xs font-bold text-[#6315D9]"
                        >
                          + Opção
                        </button>
                      </div>
                      {(p.opcoes || []).map((op, oi) => (
                        <div key={op.id} className="flex flex-wrap items-center gap-2">
                          <input
                            aria-label={`Texto da opção ${oi + 1}`}
                            type="text"
                            maxLength={240}
                            value={op.texto}
                            onChange={(e) => atualizarOpcao(si, pi, oi, { texto: e.target.value })}
                            className="min-h-10 flex-1 rounded-lg border border-[#E2D9F7] px-2.5 text-xs"
                          />
                          {p.tipo === 'selecao_multipla' && (
                            <label className="flex items-center gap-1 text-xs font-semibold">
                              <input
                                type="checkbox"
                                checked={Boolean(op.exclusiva)}
                                onChange={(e) =>
                                  atualizarOpcao(si, pi, oi, { exclusiva: e.target.checked })
                                }
                              />
                              Exclusiva
                            </label>
                          )}
                          <button
                            type="button"
                            disabled={(p.opcoes?.length || 0) <= 2}
                            onClick={() => removerOpcao(si, pi, oi)}
                            className="rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs font-bold text-red-700 disabled:opacity-40"
                          >
                            Remover opção
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-4 text-xs font-bold text-[#25104A]">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(p.obrigatoria)}
                        onChange={(e) => atualizarPergunta(si, pi, { obrigatoria: e.target.checked })}
                      />
                      Obrigatória
                    </label>
                    {p.tipo === 'escala' && (
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(p.permiteNaoSeAplica)}
                          onChange={(e) =>
                            atualizarPergunta(si, pi, { permiteNaoSeAplica: e.target.checked })
                          }
                        />
                        Permitir “Não se aplica”
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </section>
          ))}

          <button
            type="button"
            onClick={adicionarSecao}
            className="min-h-11 rounded-xl border-2 border-dashed border-[#C4B3EA] bg-white px-4 py-2 text-sm font-bold text-[#6315D9]"
          >
            + Adicionar seção
          </button>
        </div>
      )}
    </div>
  );
}
