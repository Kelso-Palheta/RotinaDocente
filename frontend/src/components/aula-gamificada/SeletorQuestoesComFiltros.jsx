'use client';

import React, { useMemo, useState } from 'react';
import {
  SEM_CONTEUDO_VALOR,
  SEM_SERIE_VALOR,
  extrairOpcoesFiltrosQuestoes,
  filtrarQuestoesPorMetadados,
} from '@/dominio/aula-gamificada/filtrosQuestoes';
import { RenderTextoSeguro } from './RenderTextoSeguro';
import {
  classeDificuldade,
  questaoCompativelComModalidade,
  rotuloDificuldade,
  rotuloTipoQuestao,
} from './constantes';

export function SeletorQuestoesComFiltros({
  questoes = [],
  questaoIds = [],
  modalidade,
  modalidadesServidor = null,
  onAlternarQuestao,
  onSelecionarVisiveis,
}) {
  const [anoEscolar, setAnoEscolar] = useState('');
  const [disciplina, setDisciplina] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [busca, setBusca] = useState('');

  const opcoes = useMemo(() => extrairOpcoesFiltrosQuestoes(questoes), [questoes]);
  const filtradas = useMemo(
    () => filtrarQuestoesPorMetadados(questoes, { anoEscolar, disciplina, conteudo, busca }),
    [questoes, anoEscolar, disciplina, conteudo, busca],
  );

  const temFiltroAtivo = Boolean(anoEscolar || disciplina || conteudo || busca.trim());
  const idsFiltradas = useMemo(() => new Set(filtradas.map((q) => q.id)), [filtradas]);
  const selecionadasForaDoFiltro = useMemo(
    () => questoes.filter((q) => questaoIds.includes(q.id) && !idsFiltradas.has(q.id)),
    [questoes, questaoIds, idsFiltradas],
  );

  const elegiveisVisiveis = useMemo(
    () =>
      filtradas.filter(
        (q) =>
          q.status === 'revisada' &&
          questaoCompativelComModalidade(q, modalidade, modalidadesServidor),
      ),
    [filtradas, modalidade, modalidadesServidor],
  );

  const limparFiltros = () => {
    setAnoEscolar('');
    setDisciplina('');
    setConteudo('');
    setBusca('');
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 rounded-2xl border border-[#E2D9F7] bg-[#F8F5FF] p-3">
        <label className="flex flex-col gap-1 text-[11px] font-extrabold text-[#4A3B7C]">
          Filtrar série / ano
          <select
            aria-label="Filtrar questões por série"
            value={anoEscolar}
            onChange={(e) => setAnoEscolar(e.target.value)}
            className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-2.5 text-xs font-bold text-[#25104A]"
          >
            <option value="">Todas as séries</option>
            {opcoes.series.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
            {opcoes.temSemSerie && (
              <option value={SEM_SERIE_VALOR}>Sem série informada</option>
            )}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-extrabold text-[#4A3B7C]">
          Filtrar disciplina
          <select
            aria-label="Filtrar questões por disciplina"
            value={disciplina}
            onChange={(e) => setDisciplina(e.target.value)}
            className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-2.5 text-xs font-bold text-[#25104A]"
          >
            <option value="">Todas as disciplinas</option>
            {opcoes.disciplinas.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-extrabold text-[#4A3B7C]">
          Filtrar conteúdo
          <select
            aria-label="Filtrar questões por conteúdo"
            value={conteudo}
            onChange={(e) => setConteudo(e.target.value)}
            className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-2.5 text-xs font-bold text-[#25104A]"
          >
            <option value="">Todos os conteúdos</option>
            {opcoes.conteudos.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
            {opcoes.temSemConteudo && (
              <option value={SEM_CONTEUDO_VALOR}>Sem conteúdo informado</option>
            )}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-extrabold text-[#4A3B7C]">
          Buscar por conteúdo ou texto
          <input
            type="search"
            aria-label="Buscar questões por conteúdo ou enunciado"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Ex.: frações, ecologia..."
            className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-2.5 text-xs font-semibold text-[#25104A]"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#5B4B86]">
          Exibindo {filtradas.length} de {questoes.length} questões
          {selecionadasForaDoFiltro.length > 0 && (
            <span className="ml-2 rounded-full bg-[#FFE500] px-2 py-0.5 text-[11px] font-black text-[#25104A]">
              {selecionadasForaDoFiltro.length} selecionada(s) fora do filtro atual
            </span>
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          {onSelecionarVisiveis && elegiveisVisiveis.length > 0 && (
            <button
              type="button"
              onClick={() => onSelecionarVisiveis(elegiveisVisiveis.map((q) => q.id))}
              className="min-h-9 rounded-lg border border-[#6315D9] bg-white px-3 py-1 font-extrabold text-[#6315D9] hover:bg-[#F3EDFF]"
            >
              Selecionar visíveis elegíveis ({elegiveisVisiveis.length})
            </button>
          )}
          {temFiltroAtivo && (
            <button
              type="button"
              onClick={limparFiltros}
              className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-3 py-1 font-bold text-[#25104A] hover:bg-[#F3EDFF]"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {selecionadasForaDoFiltro.length > 0 && (
        <div className="rounded-xl border border-[#6315D9]/30 bg-[#F3EDFF] p-2.5 text-xs space-y-1">
          <p className="font-extrabold text-[#25104A]">
            Selecionadas preservadas fora do filtro ({selecionadasForaDoFiltro.length}):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {selecionadasForaDoFiltro.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onAlternarQuestao(q)}
                className="rounded-lg border border-[#6315D9] bg-white px-2 py-1 text-[11px] font-bold text-[#25104A] hover:bg-red-50"
                title="Clique para remover da seleção"
              >
                {q.conteudo || q.enunciado?.slice(0, 32)} ✕
              </button>
            ))}
          </div>
        </div>
      )}

      {filtradas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E2D9F7] bg-[#FFFDF7] p-4 text-xs text-[#5B4B86] flex flex-wrap items-center justify-between gap-2">
          <span>Nenhuma questão encontrada para os filtros selecionados.</span>
          {temFiltroAtivo && (
            <button
              type="button"
              onClick={limparFiltros}
              className="rounded-lg bg-[#6315D9] px-3 py-1.5 text-xs font-extrabold text-white"
            >
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {filtradas.map((q) => {
            const revisada = q.status === 'revisada';
            const compativel = questaoCompativelComModalidade(q, modalidade, modalidadesServidor);
            const habilitada = revisada && compativel;
            const selecionada = questaoIds.includes(q.id);

            return (
              <div
                key={q.id}
                className={`rounded-xl border-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  selecionada
                    ? 'border-[#6315D9] bg-[#F3EDFF]'
                    : habilitada
                    ? 'border-[#E2D9F7] bg-white'
                    : 'border-[#E2D9F7]/70 bg-[#FFFDF7] opacity-75'
                }`}
              >
                <label className="flex items-start gap-3 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selecionada}
                    aria-disabled={!habilitada}
                    onChange={() => onAlternarQuestao(q)}
                    className="mt-1 h-4 w-4 accent-[#6315D9]"
                  />
                  <span className="space-y-1 text-sm">
                    <span className="block font-bold text-[#25104A]">
                      <RenderTextoSeguro texto={q.enunciado} />
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#5B4B86]">
                      <span>{q.disciplina || 'Sem disciplina'}</span>
                      <span>·</span>
                      <span>{q.anoEscolar || 'Sem série informada'}</span>
                      {q.conteudo && (
                        <>
                          <span>·</span>
                          <span>{q.conteudo}</span>
                        </>
                      )}
                      <span className={`rounded px-1.5 py-0.5 border ${classeDificuldade(q.dificuldade)}`}>
                        {rotuloDificuldade(q.dificuldade)}
                      </span>
                      <span className="rounded bg-[#E7DBFD] px-1.5 py-0.5 text-[#25104A]">
                        {rotuloTipoQuestao(q.tipo)}
                      </span>
                    </span>
                  </span>
                </label>

                {!revisada && (
                  <span className="shrink-0 rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                    Aguardando revisão docente
                  </span>
                )}
                {revisada && !compativel && (
                  <span className="shrink-0 rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] font-extrabold text-red-900">
                    Incompatível com esta modalidade
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
