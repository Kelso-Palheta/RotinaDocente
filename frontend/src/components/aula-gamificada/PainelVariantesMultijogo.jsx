'use client';

import React, { useState } from 'react';
import {
  adaptarQuestaoVariantes,
  aprovarVariantesQuestao,
  gerarRequestId,
} from './api';
import { textoCarta } from './constantes';

const FORMATOS_EXIBICAO = [
  { id: 'multipla_escolha', rotulo: 'Múltipla escolha', jogos: 'Quiz, Equipes, Heróis, Tabuleiro, Natação, Acerte ou Perde' },
  { id: 'pares', rotulo: 'Pares', jogos: 'Memória e Associação' },
  { id: 'ordenacao', rotulo: 'Ordenação', jogos: 'Ordenação' },
];

const ROTULOS_STATUS = {
  pronta: 'Pronta',
  aguardando_revisao: 'Aguardando revisão',
  pendente: 'Pendente',
  contexto_insuficiente: 'Contexto insuficiente',
};

const CLASSES_STATUS = {
  pronta: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  aguardando_revisao: 'border-amber-300 bg-amber-50 text-amber-900',
  pendente: 'border-slate-300 bg-slate-50 text-slate-800',
  contexto_insuficiente: 'border-rose-300 bg-rose-50 text-rose-900',
};

function ordenarItensCanonicos(itens = [], respostaCorreta = []) {
  const lista = Array.isArray(itens) ? itens : [];
  if (!Array.isArray(respostaCorreta) || !respostaCorreta.length) {
    return lista;
  }
  const porId = new Map(lista.map((it) => [String(it.id), it]));
  const ordenados = [];
  const usados = new Set();
  for (const id of respostaCorreta) {
    const chave = String(id);
    const item = porId.get(chave);
    if (item && !usados.has(chave)) {
      ordenados.push(item);
      usados.add(chave);
    }
  }
  for (const item of lista) {
    if (!usados.has(String(item.id))) {
      ordenados.push(item);
    }
  }
  return ordenados;
}

export function PainelVariantesMultijogo({ questao, obterToken, onAtualizar, onEditar }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(null);
  const [revisaoAberta, setRevisaoAberta] = useState(false);
  const [edicoes, setEdicoes] = useState({});
  const chaveReset = `${questao?.id || ''}::${questao?.revision || 1}::${questao?.hashFonte || ''}::${JSON.stringify(
    Object.fromEntries(
      Object.entries(questao?.variantes || {}).map(([k, v]) => [k, v?.versaoVariante || 0])
    )
  )}`;
  const [prevChaveReset, setPrevChaveReset] = useState(chaveReset);
  if (chaveReset !== prevChaveReset) {
    setPrevChaveReset(chaveReset);
    setEdicoes({});
  }

  const variantes = questao?.variantes || null;
  const legadoForaPadrao4 =
    questao?.tipo === 'multipla_escolha' &&
    Array.isArray(questao?.alternativas) &&
    questao.alternativas.length !== 4;
  const ehObjetiva = ['multipla_escolha', 'pares', 'ordenacao'].includes(questao?.tipo);

  if (!variantes && !legadoForaPadrao4 && !ehObjetiva) return null;

  const aguardandoRevisao = FORMATOS_EXIBICAO.filter((f) => {
    const v = variantes?.[f.id];
    return v && v.status === 'aguardando_revisao' && v.aprovada === false;
  }).map((f) => f.id);

  const faltantesPendentes = FORMATOS_EXIBICAO.filter((f) => {
    const v = variantes?.[f.id];
    if (!variantes) return f.id !== questao?.tipo;
    return v && v.status === 'pendente';
  }).map((f) => f.id);

  const insuficientes = FORMATOS_EXIBICAO.filter((f) => {
    const v = variantes?.[f.id];
    return v && v.status === 'contexto_insuficiente';
  }).map((f) => f.id);

  const variantesComDados = FORMATOS_EXIBICAO.filter((f) => {
    const v = variantes?.[f.id];
    return f.id !== questao?.tipo && v?.dados;
  });

  const atualizarEdicao = (fmt, dadosOriginais, patch) => {
    setEdicoes((prev) => ({
      ...prev,
      [fmt]: { ...dadosOriginais, ...(prev[fmt] || {}), ...patch },
    }));
  };

  const handleAprovarVariantes = async () => {
    if (!aguardandoRevisao.length) return;
    setOcupado(true);
    setErro(null);
    try {
      const edicoesFiltradas = Object.fromEntries(
        Object.entries(edicoes).filter(([fmt]) => aguardandoRevisao.includes(fmt))
      );
      const versoesVariantes = Object.fromEntries(
        aguardandoRevisao
          .map((fmt) => {
            const v = variantes?.[fmt];
            if (!v || (v.versaoVariante === undefined && v.hashVariante === undefined)) return null;
            return [
              fmt,
              {
                ...(v.versaoVariante !== undefined ? { versaoVariante: v.versaoVariante } : {}),
                ...(v.hashVariante !== undefined ? { hashVariante: v.hashVariante } : {}),
              },
            ];
          })
          .filter(Boolean)
      );
      const res = await aprovarVariantesQuestao({
        id: questao.id,
        formatos: aguardandoRevisao,
        edicoes: edicoesFiltradas,
        versoesVariantes,
        expectedRevision: questao.revision,
        requestId: gerarRequestId('aprovar_var'),
        obterToken,
      });
      if (res?.questao) {
        setEdicoes({});
        onAtualizar?.(res.questao);
      }
    } catch (e) {
      setErro(e?.message || 'Não foi possível aprovar as variantes.');
    } finally {
      setOcupado(false);
    }
  };

  const handlePreparar = async (formatosAlvo) => {
    if (!formatosAlvo.length) return;
    setOcupado(true);
    setErro(null);
    try {
      const res = await adaptarQuestaoVariantes({
        id: questao.id,
        formatos: formatosAlvo,
        requestId: gerarRequestId('adaptar'),
        obterToken,
      });
      if (res?.questao) onAtualizar?.(res.questao);
      if (res?.pendentePorChave) {
        setErro(res.mensagem || 'Conecte uma chave de IA para preparar os formatos faltantes.');
      } else if (res?.falhaIA) {
        setErro(res.falhaIA);
      }
    } catch (e) {
      setErro(e?.message || 'Falha ao preparar formatos faltantes.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E2D9F7] bg-[#FBF9FF] p-3 text-xs text-[#25104A] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="font-extrabold">Prontidão multijogo</strong>
        {legadoForaPadrao4 && questao.alternativas.length < 4 && (
          <button
            type="button"
            onClick={() => onEditar?.(questao)}
            className="min-h-9 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-bold text-amber-900 hover:bg-amber-100"
          >
            Complementar para 4 alternativas ({questao.alternativas.length}/4)
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FORMATOS_EXIBICAO.map((f) => {
          const v = variantes?.[f.id];
          const status = v?.status || (f.id === questao?.tipo && questao?.status === 'revisada' ? 'pronta' : 'pendente');
          return (
            <span
              key={f.id}
              title={v?.motivoPendencia || f.jogos}
              className={`rounded-lg border px-2 py-1 font-bold ${CLASSES_STATUS[status] || CLASSES_STATUS.pendente}`}
            >
              {f.rotulo}: {ROTULOS_STATUS[status] || status}
            </span>
          );
        })}
      </div>

      {variantesComDados.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setRevisaoAberta((v) => !v)}
            className="text-xs font-bold text-[#6315D9] underline"
          >
            {revisaoAberta ? 'Ocultar conteúdo das variantes' : 'Conferir e editar conteúdo das variantes'}
          </button>
          {revisaoAberta && (
            <div className="mt-2 space-y-3">
              {variantesComDados.map((f) => {
                const v = variantes[f.id];
                const dados = edicoes[f.id] || v.dados;
                const itensOrdenados =
                  f.id === 'ordenacao'
                    ? ordenarItensCanonicos(dados.itens, dados.respostaCorreta)
                    : [];

                return (
                  <div key={f.id} className="rounded-lg border border-[#E2D9F7] bg-white p-2.5 space-y-2">
                    <p className="font-extrabold text-[#25104A]">{f.rotulo} ({ROTULOS_STATUS[v.status] || v.status})</p>
                    <label className="block font-semibold">
                      Enunciado da variante ({f.rotulo})
                      <input
                        type="text"
                        value={dados.enunciado || ''}
                        onChange={(e) => atualizarEdicao(f.id, v.dados, { enunciado: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs"
                      />
                    </label>

                    {f.id === 'multipla_escolha' && Array.isArray(dados.alternativas) && (
                      <div className="space-y-1.5">
                        <p className="font-semibold">Alternativas e gabarito (A–D)</p>
                        {dados.alternativas.map((alt, idx) => (
                          <div key={alt.id || idx} className="flex flex-wrap items-center gap-2">
                            <input
                              type="radio"
                              name={`var_correta_${questao.id}_${f.id}`}
                              aria-label={`Marcar alternativa ${alt.id} como correta`}
                              checked={dados.respostaCorreta === alt.id}
                              onChange={() => atualizarEdicao(f.id, v.dados, { respostaCorreta: alt.id })}
                            />
                            <span className="font-bold">{alt.id})</span>
                            <input
                              type="text"
                              aria-label={`Alternativa ${alt.id} da variante`}
                              value={alt.texto || ''}
                              onChange={(e) => {
                                const novasAlts = dados.alternativas.map((a) =>
                                  a.id === alt.id ? { ...a, texto: e.target.value } : a
                                );
                                atualizarEdicao(f.id, v.dados, { alternativas: novasAlts });
                              }}
                              className="min-w-0 flex-1 rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {f.id === 'pares' && Array.isArray(dados.pares) && (
                      <div className="space-y-1.5">
                        <p className="font-semibold">Associações de pares</p>
                        {dados.pares.map((p, idx) => (
                          <div key={p.id || idx} className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              aria-label={`Par ${idx + 1} esquerda`}
                              value={textoCarta(p.esquerda)}
                              onChange={(e) => {
                                const novosPares = dados.pares.map((item, j) => {
                                  if (j !== idx) return item;
                                  const esq =
                                    item.esquerda && typeof item.esquerda === 'object'
                                      ? { ...item.esquerda, texto: e.target.value }
                                      : e.target.value;
                                  return { ...item, esquerda: esq };
                                });
                                atualizarEdicao(f.id, v.dados, { pares: novosPares });
                              }}
                              className="rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              aria-label={`Par ${idx + 1} direita`}
                              value={textoCarta(p.direita)}
                              onChange={(e) => {
                                const novosPares = dados.pares.map((item, j) => {
                                  if (j !== idx) return item;
                                  const dir =
                                    item.direita && typeof item.direita === 'object'
                                      ? { ...item.direita, texto: e.target.value }
                                      : e.target.value;
                                  return { ...item, direita: dir };
                                });
                                atualizarEdicao(f.id, v.dados, { pares: novosPares });
                              }}
                              className="rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {f.id === 'ordenacao' && Array.isArray(dados.itens) && (
                      <div className="space-y-2">
                        <label className="block font-semibold">
                          Critério de ordenação
                          <input
                            type="text"
                            value={dados.criterioOrdenacao || ''}
                            onChange={(e) =>
                              atualizarEdicao(f.id, v.dados, { criterioOrdenacao: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs"
                          />
                        </label>
                        <p className="font-semibold text-[#5B4B86]">Sequência correta (1º ao último):</p>
                        <ol className="space-y-1.5">
                          {itensOrdenados.map((it, idx) => (
                            <li key={it.id || idx} className="flex flex-wrap items-center gap-1.5">
                              <span className="w-5 font-bold">{idx + 1}.</span>
                              <input
                                type="text"
                                aria-label={`Item ${idx + 1} da ordenação`}
                                value={it.texto || ''}
                                onChange={(e) => {
                                  const atualizados = itensOrdenados.map((item) =>
                                    item.id === it.id ? { ...item, texto: e.target.value } : item
                                  );
                                  atualizarEdicao(f.id, v.dados, {
                                    itens: atualizados,
                                    respostaCorreta: atualizados.map((item) => item.id),
                                  });
                                }}
                                className="min-w-0 flex-1 rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs"
                              />
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label={`Subir item ${idx + 1}`}
                                onClick={() => {
                                  if (idx === 0) return;
                                  const copiaOrd = [...itensOrdenados];
                                  [copiaOrd[idx - 1], copiaOrd[idx]] = [copiaOrd[idx], copiaOrd[idx - 1]];
                                  atualizarEdicao(f.id, v.dados, {
                                    itens: copiaOrd,
                                    respostaCorreta: copiaOrd.map((item) => item.id),
                                  });
                                }}
                                className="rounded border border-[#E2D9F7] px-1.5 py-0.5 text-[11px] font-bold disabled:opacity-40"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                disabled={idx === itensOrdenados.length - 1}
                                aria-label={`Descer item ${idx + 1}`}
                                onClick={() => {
                                  if (idx === itensOrdenados.length - 1) return;
                                  const copiaOrd = [...itensOrdenados];
                                  [copiaOrd[idx + 1], copiaOrd[idx]] = [copiaOrd[idx], copiaOrd[idx + 1]];
                                  atualizarEdicao(f.id, v.dados, {
                                    itens: copiaOrd,
                                    respostaCorreta: copiaOrd.map((item) => item.id),
                                  });
                                }}
                                className="rounded border border-[#E2D9F7] px-1.5 py-0.5 text-[11px] font-bold disabled:opacity-40"
                              >
                                ↓
                              </button>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    <label className="block font-semibold">
                      Explicação pedagógica ({f.rotulo})
                      <input
                        type="text"
                        value={dados.explicacao || ''}
                        onChange={(e) => atualizarEdicao(f.id, v.dados, { explicacao: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#E2D9F7] px-2 py-1 text-xs"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {(aguardandoRevisao.length > 0 || faltantesPendentes.length > 0 || insuficientes.length > 0) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {aguardandoRevisao.length > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={handleAprovarVariantes}
              className="min-h-10 rounded-xl bg-[#6315D9] px-3 py-1.5 font-extrabold text-white hover:bg-[#5411B8] disabled:opacity-50"
            >
              {ocupado ? 'Aprovando...' : 'Aprovar variantes'}
            </button>
          )}
          {faltantesPendentes.length > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => handlePreparar(faltantesPendentes)}
              className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 py-1.5 font-bold text-[#25104A] hover:bg-[#F3EDFF] disabled:opacity-50"
            >
              {ocupado ? 'Preparando...' : 'Preparar formatos faltantes'}
            </button>
          )}
          {insuficientes.length > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => handlePreparar(insuficientes)}
              className="min-h-10 rounded-xl border border-rose-200 bg-white px-3 py-1.5 font-bold text-rose-900 hover:bg-rose-50 disabled:opacity-50"
            >
              {ocupado ? 'Preparando...' : 'Tentar complementar contexto insuficiente'}
            </button>
          )}
        </div>
      )}

      {erro && (
        <p role="alert" className="text-xs font-bold text-rose-700">
          {erro}
        </p>
      )}
    </div>
  );
}
