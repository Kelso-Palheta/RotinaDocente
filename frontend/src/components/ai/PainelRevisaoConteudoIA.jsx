'use client';

import React from 'react';

const ROTULOS_PROFUNDIDADE = {
  basic: 'Básico — justificativa e dicas',
  analyzed: 'Analítico — exemplos e checklist',
  deep: 'Profundo — análise e reescrita',
};

export function PainelRevisaoConteudoIA({
  revisao,
  alertasLocais = [],
  ocupado = false,
  onEditarCampo,
  onAlternarConfirmacao,
  onConfirmarEnvio,
  onCancelar,
}) {
  if (!revisao) return null;

  const ehRedacao = revisao.escopo === 'redacao';
  const modoAdaptacao = revisao.opcoes?.modo;

  return (
    <section
      role="region"
      aria-label="Revisão do conteúdo enviado à IA"
      className="rounded-2xl border-2 border-[#6315d9]/30 bg-[#f3edff]/70 p-5 space-y-4 text-[#25104a]"
    >
      <div className="space-y-1.5">
        <h3 className="text-base font-bold text-[#25104a]">
          Revisar cópia textual antes do envio à IA
        </h3>
        <p className="text-xs leading-relaxed text-[#25104a]">
          Edite abaixo apenas a <strong>cópia externa</strong> que será enviada ao provedor conectado.
          O texto e os registros originais na tela permanecem intactos e não são sobrescritos por esta cópia.
        </p>
        <p className="text-xs leading-relaxed text-[#5b4b86]">
          Orientação pedagógica: preserve erros de escrita, argumentos e critérios necessários à avaliação ou adaptação.
          Se retirar dados pessoais alterar o sentido pedagógico, cancele esta etapa e utilize a correção ou elaboração manual.
        </p>
        <p className="text-[11px] leading-relaxed text-[#5b4b86]">
          Aviso: esta conferência registra apenas a correspondência da cópia revisada; não garante anonimização automática
          nem representa autorização contratual para envio de dados pessoais ao Gemini Free.
        </p>
        {revisao.possuiFonteArquivo && (
          <p className="rounded-xl border border-[#e2d9f7] bg-white px-3 py-2 text-[11px] text-[#5411b8]">
            Nota sobre arquivo importado: a extração inicial ocorreu antes desta tela; aqui você confere somente a cópia
            textual que seguirá para esta geração (a revisão prévia de pixels pertence à etapa B2.2).
          </p>
        )}
      </div>

      {Array.isArray(alertasLocais) && alertasLocais.length > 0 && (
        <div
          role="note"
          aria-label="Alertas locais informativos"
          className="rounded-xl border border-[#e2d9f7] bg-white p-3 space-y-1 text-xs text-[#5411b8]"
        >
          <p className="font-bold">
            Verificação local auxiliar (informativa — ausência de alerta não comprova anonimização):
          </p>
          <ul className="list-disc pl-5 space-y-0.5">
            {alertasLocais.map((alerta) => (
              <li key={alerta}>{alerta}</li>
            ))}
          </ul>
        </div>
      )}

      {ehRedacao ? (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#25104a]">Tema enviado à IA</span>
            <input
              type="text"
              maxLength={500}
              disabled={ocupado}
              value={revisao.copiaExterna.tema}
              onChange={(e) => onEditarCampo('tema', e.target.value)}
              className="w-full rounded-xl border border-[#B9A6EF] bg-white p-2.5 text-xs sm:text-sm text-[#25104a]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#25104a]">Cópia da redação enviada à IA</span>
            <textarea
              rows={8}
              maxLength={25000}
              spellCheck={false}
              lang="pt-BR"
              disabled={ocupado}
              value={revisao.copiaExterna.texto}
              onChange={(e) => onEditarCampo('texto', e.target.value)}
              className="w-full rounded-xl border border-[#B9A6EF] bg-white p-3 text-xs sm:text-sm text-[#25104a]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#25104a]">
              Cópia do texto motivador enviado à IA
            </span>
            <textarea
              rows={4}
              maxLength={25000}
              disabled={ocupado}
              value={revisao.copiaExterna.motivador}
              onChange={(e) => onEditarCampo('motivador', e.target.value)}
              className="w-full rounded-xl border border-[#B9A6EF] bg-white p-3 text-xs sm:text-sm text-[#25104a]"
            />
          </label>

          <div className="rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs space-y-1">
            <p className="font-bold text-[#25104a]">Opções pedagógicas incluídas no pedido:</p>
            <p>
              Profundidade:{' '}
              <strong>{ROTULOS_PROFUNDIDADE[revisao.opcoes.depth] || revisao.opcoes.depth}</strong>
            </p>
            <p>
              Competências:{' '}
              <strong>
                {(revisao.opcoes.competencias || []).map((c) => c.toUpperCase()).join(', ')}
              </strong>
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#25104a]">Disciplina enviada à IA</span>
              <input
                type="text"
                disabled={ocupado}
                value={revisao.copiaExterna.disciplina}
                onChange={(e) => onEditarCampo('disciplina', e.target.value)}
                className="w-full rounded-xl border border-[#e2d9f7] bg-white px-3 py-2 text-xs text-[#25104a]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#25104a]">Ano / Série enviado à IA</span>
              <input
                type="text"
                disabled={ocupado}
                value={revisao.copiaExterna.anoEscolar}
                onChange={(e) => onEditarCampo('anoEscolar', e.target.value)}
                className="w-full rounded-xl border border-[#e2d9f7] bg-white px-3 py-2 text-xs text-[#25104a]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#25104a]">Habilidade BNCC enviada à IA</span>
              <input
                type="text"
                disabled={ocupado}
                value={revisao.copiaExterna.habilidadeBNCC}
                onChange={(e) => onEditarCampo('habilidadeBNCC', e.target.value)}
                className="w-full rounded-xl border border-[#e2d9f7] bg-white px-3 py-2 text-xs text-[#25104a]"
              />
            </label>
          </div>

          {modoAdaptacao === 'adaptar' ? (
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#25104a]">
                Cópia do conteúdo-base enviado à IA
              </span>
              <textarea
                rows={6}
                disabled={ocupado}
                value={revisao.copiaExterna.conteudoBase}
                onChange={(e) => onEditarCampo('conteudoBase', e.target.value)}
                className="w-full rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs sm:text-sm text-[#25104a]"
              />
            </label>
          ) : (
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#25104a]">Cópia do tema enviado à IA</span>
              <textarea
                rows={4}
                disabled={ocupado}
                value={revisao.copiaExterna.tema}
                onChange={(e) => onEditarCampo('tema', e.target.value)}
                className="w-full rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs sm:text-sm text-[#25104a]"
              />
            </label>
          )}

          <div className="rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs space-y-1.5">
            <p className="font-bold text-[#25104a]">
              Apoios pedagógicos funcionais e opções (sem perfil clínico ou identificação nominal):
            </p>
            <ul className="list-disc pl-5 space-y-0.5 text-[#25104a]">
              {(revisao.opcoes.apoiosSelecionados || []).map((apoio) => (
                <li key={apoio}>{apoio}</li>
              ))}
            </ul>
            <p className="text-[#5b4b86] pt-1">
              Quantidade de questões:{' '}
              <strong className="text-[#25104a]">
                {revisao.opcoes.quantidadeQuestoes === 'todas'
                  ? 'Todas do conteúdo original'
                  : revisao.opcoes.quantidadeQuestoes}
              </strong>
              {' · '}
              Formatos priorizados:{' '}
              <strong className="text-[#25104a]">
                {(revisao.opcoes.tiposQuestoes || []).length > 0
                  ? revisao.opcoes.tiposQuestoes.join(', ')
                  : 'Automático DUA'}
              </strong>
            </p>
          </div>
        </div>
      )}

      <label className="flex items-start gap-2.5 rounded-xl border border-[#e2d9f7] bg-white p-3 cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(revisao.confirmado)}
          disabled={ocupado}
          onChange={(e) => onAlternarConfirmacao(e.target.checked)}
          className="mt-0.5 rounded border-[#B9A6EF] text-[#6315d9]"
        />
        <span className="text-xs font-semibold text-[#25104a] leading-snug">
          Conferi a cópia textual e as opções que serão enviadas ao provedor de IA.
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!revisao.confirmado || ocupado}
          onClick={onConfirmarEnvio}
          className="btn-brand-primary rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold disabled:opacity-50"
        >
          {ocupado ? 'Enviando cópia revisada…' : 'Enviar cópia revisada para IA'}
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={onCancelar}
          className="btn-brand-navy rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold disabled:opacity-50"
        >
          Cancelar revisão
        </button>
      </div>
    </section>
  );
}
