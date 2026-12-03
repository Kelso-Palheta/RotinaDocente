'use client';
import React from 'react';
import { ESCALA_ROTULOS } from '@/dominio/formularios/modelo';

export function RendererFormulario({
  formulario,
  respostas = {},
  onChange = () => {},
  readOnly = false,
  erros = {},
}) {
  if (!formulario) return null;

  const atualizar = (perguntaId, valor) => {
    if (readOnly) return;
    onChange({ ...respostas, [perguntaId]: valor });
  };

  const alternarMultipla = (pergunta, opcaoId) => {
    if (readOnly) return;
    const atual = Array.isArray(respostas[pergunta.id]) ? respostas[pergunta.id] : [];
    const opcao = (pergunta.opcoes || []).find((o) => o.id === opcaoId);
    if (atual.includes(opcaoId)) {
      atualizar(
        pergunta.id,
        atual.filter((id) => id !== opcaoId)
      );
      return;
    }
    if (opcao?.exclusiva) {
      atualizar(pergunta.id, [opcaoId]);
      return;
    }
    const exclusivasIds = new Set(
      (pergunta.opcoes || []).filter((o) => o.exclusiva).map((o) => o.id)
    );
    atualizar(pergunta.id, [...atual.filter((id) => !exclusivasIds.has(id)), opcaoId]);
  };

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-[#E2D9F7] bg-white p-5 sm:p-7">
        <h2 className="text-2xl font-black text-[#25104A] sm:text-3xl">{formulario.titulo}</h2>
        {formulario.descricao && (
          <p className="mt-2 whitespace-pre-wrap text-sm text-[#4A3B6E] sm:text-base">
            {formulario.descricao}
          </p>
        )}
        {formulario.instrucoes && (
          <p className="mt-3 rounded-2xl bg-[#F8F5FF] p-3 text-xs font-semibold text-[#25104A] sm:text-sm">
            {formulario.instrucoes}
          </p>
        )}
      </header>

      {(formulario.secoes || []).map((secao) => (
        <section
          key={secao.id}
          aria-label={secao.titulo}
          className="space-y-4 rounded-3xl border border-[#E2D9F7] bg-white p-5 sm:p-7"
        >
          <div>
            <h3 className="text-lg font-black text-[#25104A] sm:text-xl">{secao.titulo}</h3>
            {secao.descricao && <p className="mt-1 text-sm text-[#5B4B86]">{secao.descricao}</p>}
          </div>

          <div className="space-y-5">
            {(secao.perguntas || []).map((p) => {
              const valor = respostas[p.id];
              const erro = erros[p.id];
              const inputId = `perg_${p.id}`;

              return (
                <div key={p.id} className="space-y-2 rounded-2xl border border-[#F0EAFC] bg-[#FCFAFF] p-4">
                  <label htmlFor={inputId} className="block text-sm font-bold text-[#25104A] sm:text-base">
                    {p.enunciado}
                    {p.obrigatoria && <span className="ml-1 text-[#6315D9]" aria-label="obrigatória">*</span>}
                  </label>
                  {p.ajuda && <p className="text-xs text-[#5B4B86]">{p.ajuda}</p>}

                  {p.tipo === 'texto_curto' && (
                    <input
                      id={inputId}
                      type="text"
                      maxLength={300}
                      disabled={readOnly}
                      value={typeof valor === 'string' ? valor : ''}
                      onChange={(e) => atualizar(p.id, e.target.value)}
                      className="min-h-11 w-full rounded-xl border-2 border-[#E2D9F7] bg-white p-3 text-sm text-[#25104A] disabled:bg-[#F8F5FF]"
                    />
                  )}

                  {p.tipo === 'texto_longo' && (
                    <textarea
                      id={inputId}
                      rows={4}
                      maxLength={3000}
                      disabled={readOnly}
                      value={typeof valor === 'string' ? valor : ''}
                      onChange={(e) => atualizar(p.id, e.target.value)}
                      className="w-full rounded-xl border-2 border-[#E2D9F7] bg-white p-3 text-sm text-[#25104A] disabled:bg-[#F8F5FF]"
                    />
                  )}

                  {p.tipo === 'selecao_unica' && (
                    <div role="radiogroup" aria-labelledby={inputId} className="space-y-2">
                      {(p.opcoes || []).map((op) => (
                        <label key={op.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#E2D9F7] bg-white px-3 py-2 text-sm">
                          <input
                            type="radio"
                            name={inputId}
                            disabled={readOnly}
                            checked={valor === op.id}
                            onChange={() => atualizar(p.id, op.id)}
                          />
                          <span>{op.texto}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {p.tipo === 'selecao_multipla' && (
                    <div role="group" aria-labelledby={inputId} className="space-y-2">
                      {(p.opcoes || []).map((op) => {
                        const marcado = Array.isArray(valor) && valor.includes(op.id);
                        return (
                          <label key={op.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#E2D9F7] bg-white px-3 py-2 text-sm">
                            <input
                              type="checkbox"
                              disabled={readOnly}
                              checked={marcado}
                              onChange={() => alternarMultipla(p, op.id)}
                            />
                            <span>{op.texto}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {p.tipo === 'escala' && (
                    <div id={inputId} className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map((n) => {
                        const ativo = valor === n;
                        return (
                          <button
                            key={n}
                            type="button"
                            disabled={readOnly}
                            aria-pressed={ativo}
                            onClick={() => atualizar(p.id, n)}
                            className={`min-h-11 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                              ativo
                                ? 'border-[#6315D9] bg-[#6315D9] text-white'
                                : 'border-[#E2D9F7] bg-white text-[#25104A]'
                            }`}
                          >
                            <span className="block text-sm font-black">{n}</span>
                            <span>{ESCALA_ROTULOS[n]}</span>
                          </button>
                        );
                      })}
                      {p.permiteNaoSeAplica && (
                        <button
                          type="button"
                          disabled={readOnly}
                          aria-pressed={Boolean(valor?.naoSeAplica)}
                          onClick={() => atualizar(p.id, { naoSeAplica: true })}
                          className={`min-h-11 rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                            valor?.naoSeAplica
                              ? 'border-[#25104A] bg-[#25104A] text-white'
                              : 'border-[#E2D9F7] bg-white text-[#5B4B86]'
                          }`}
                        >
                          Não se aplica
                        </button>
                      )}
                    </div>
                  )}

                  {p.tipo === 'autoavaliacao' && (
                    <div className="space-y-1">
                      <input
                        id={inputId}
                        type="number"
                        min={0}
                        max={10}
                        step="0.01"
                        disabled={readOnly}
                        value={typeof valor === 'number' ? String(valor) : ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            const copia = { ...respostas };
                            delete copia[p.id];
                            if (!readOnly) onChange(copia);
                            return;
                          }
                          const num = Number(raw);
                          if (Number.isFinite(num)) atualizar(p.id, num);
                        }}
                        className="min-h-11 w-40 rounded-xl border-2 border-[#E2D9F7] bg-white p-3 text-sm font-bold text-[#25104A] disabled:bg-[#F8F5FF]"
                      />
                      <p className="text-xs text-[#5B4B86]">
                        Autoavaliação numérica opcional (0 a 10). Não gera nota oficial no Diário.
                      </p>
                    </div>
                  )}

                  {erro && (
                    <p role="alert" className="text-xs font-bold text-red-700">
                      {erro}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
