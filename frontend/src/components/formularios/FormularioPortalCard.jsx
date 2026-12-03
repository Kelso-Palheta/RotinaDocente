'use client';
import React from 'react';
import { Clock } from 'lucide-react';

export function FormularioPortalCard({ item }) {
  const situacao = item?.situacao || 'pendente';
  const rotulo =
    situacao === 'enviada'
      ? { texto: 'Enviada', cls: 'text-[#166534] bg-[#f0fdf4] border-[#bbf7d0]' }
      : situacao === 'encerrada' || situacao === 'revogada'
      ? { texto: 'Encerrada', cls: 'text-[#5b4b86] bg-[#f3edff] border-[#e2d9f7]' }
      : situacao === 'rascunho'
      ? { texto: 'Rascunho', cls: 'text-[#5411B8] bg-[#fff7ed] border-[#fed7aa]' }
      : { texto: 'Pendente', cls: 'text-[#6315d9] bg-[#f3edff] border-[#e7dbfd]' };

  const prazoTxt = item?.prazoEmMs
    ? new Date(item.prazoEmMs).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : 'Sem prazo';

  const acao = situacao === 'enviada' ? 'Ver envio' : situacao === 'encerrada' ? 'Visualizar' : 'Responder';

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e2d9f7] bg-white p-4 shadow-2xs transition-all hover:shadow-xs">
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${rotulo.cls}`}>
            {rotulo.texto}
          </span>
          <span className="text-[10px] font-semibold text-[#5b4b86]">
            {item.categoria || 'Avaliação / Formulário'}
          </span>
        </div>
        <p className="truncate font-head text-sm font-extrabold text-[#25104a]">{item.titulo}</p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5b4b86]">
          <Clock size={12} className="text-[#6e5f94]" />
          Prazo: {prazoTxt}
        </p>
      </div>
      {item.rota && (
        <a
          href={item.rota}
          className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-all shadow-xs ${
            situacao === 'pendente' || situacao === 'rascunho'
              ? 'btn-brand-primary'
              : 'border border-[#e2d9f7] bg-white text-[#25104a] hover:border-[#25104a]'
          }`}
        >
          {acao}
        </a>
      )}
    </div>
  );
}
