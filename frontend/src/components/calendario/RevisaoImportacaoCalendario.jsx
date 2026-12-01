'use client';

import React, { useId } from 'react';
import {
  avaliarLimitesCopiaCalendario,
  LIMITE_DISCIPLINA_CALENDARIO,
  LIMITE_TEXTO_CALENDARIO,
} from '@/dominio/calendario/revisaoImportacaoIA';

export function RevisaoImportacaoCalendario({
  revisao,
  alertasLocais = [],
  ocupado = false,
  sessaoInvalidada = false,
  onEditarCampo,
  onAlternarConfirmacao,
  onConfirmarOrganizacao,
  onCancelar,
}) {
  const disciplinaId = useId();
  const copiaTextoId = useId();

  if (!revisao) return null;

  const limites = avaliarLimitesCopiaCalendario(revisao);
  const bloqueado = ocupado || sessaoInvalidada;

  return (
    <section
      role="region"
      aria-label="Revisão da cópia textual antes de organizar com IA"
      className="rounded-2xl border-2 border-[#6315d9]/30 bg-[#f3edff]/70 p-4 space-y-3 text-[#25104a]"
    >
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-[#25104a]">
          Conferir cópia textual enviada à IA
        </h3>
        <p className="text-xs leading-relaxed text-[#25104a]">
          Edite abaixo apenas a <strong>cópia externa</strong> enviada para organização. O texto original e a identificação da turma ou professor permanecem isolados e intactos localmente.
        </p>
        <p className="text-[11px] leading-relaxed text-[#5b4b86]">
          O resultado será uma prévia editável de tópicos; salvar no calendário continua sendo uma ação separada. Esta conferência verifica correspondência da cópia, não anonimização ou autorização contratual.
        </p>
        {revisao.possuiFonteArquivo && (
          <p className="rounded-lg border border-[#e2d9f7] bg-white px-3 py-1.5 text-[11px] text-[#5411b8]">
            Conteúdo extraído de arquivo local antes desta etapa: revise ou recorte manualmente o texto externo antes de enviar.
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

      <div className="space-y-3">
        <div className="rounded-lg border border-[#e2d9f7] bg-white px-3 py-2 text-xs">
          Ano letivo de destino (assinado): <strong>{revisao.copiaExterna.anoLetivo}</strong>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={disciplinaId} className="text-xs font-bold text-[#25104a]">
              Disciplina enviada à IA
            </label>
            <span className="text-[11px] text-[#5b4b86]">
              {limites.disciplinaContagem}/{LIMITE_DISCIPLINA_CALENDARIO}
            </span>
          </div>
          <input
            id={disciplinaId}
            type="text"
            disabled={bloqueado}
            value={revisao.copiaExterna.disciplina}
            onChange={(e) => onEditarCampo('disciplina', e.target.value)}
            className="w-full rounded-xl border border-[#B9A6EF] bg-white p-2.5 text-xs sm:text-sm text-[#25104a]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={copiaTextoId} className="text-xs font-bold text-[#25104a]">
              Cópia do planejamento enviada à IA
            </label>
            <span className="text-[11px] text-[#5b4b86]">
              {limites.textoContagem}/{LIMITE_TEXTO_CALENDARIO} caracteres
            </span>
          </div>
          <textarea
            id={copiaTextoId}
            rows={7}
            spellCheck={false}
            lang="pt-BR"
            disabled={bloqueado}
            value={revisao.copiaExterna.text}
            onChange={(e) => onEditarCampo('text', e.target.value)}
            className="w-full rounded-xl border border-[#B9A6EF] bg-white p-3 text-xs sm:text-sm text-[#25104a]"
          />
        </div>

        {!limites.ok && (
          <div
            role="note"
            aria-label="Limites da cópia textual"
            className="rounded-lg border border-[#5411B8]/30 bg-white p-2.5 text-xs text-[#5411B8] space-y-1"
          >
            {limites.erros.map((msg) => (
              <p key={msg}>{msg}</p>
            ))}
          </div>
        )}
      </div>

      <label className="flex items-start gap-2.5 rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs cursor-pointer">
        <input
          type="checkbox"
          disabled={!limites.ok || bloqueado}
          checked={Boolean(revisao.confirmado)}
          onChange={(e) => onAlternarConfirmacao(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#6315d9]"
        />
        <span>
          Confirmo que conferi esta cópia textual para envio à IA (não garante anonimização nem autorização contratual).
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancelar}
          className="btn-brand-ghost"
        >
          Cancelar revisão
        </button>
        <button
          type="button"
          disabled={!revisao.confirmado || !limites.ok || bloqueado}
          onClick={onConfirmarOrganizacao}
          className="btn-brand-primary"
        >
          Confirmar e organizar com IA
        </button>
      </div>
    </section>
  );
}
