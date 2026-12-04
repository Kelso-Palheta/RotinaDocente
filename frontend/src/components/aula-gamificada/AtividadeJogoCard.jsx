'use client';

import React from 'react';
import Link from 'next/link';
import { formatarDataEntrega, interpretarDataEntrega } from '@/dominio/atividades/dataEntrega';
export function AtividadeJogoCard({
  atividade
}) {
  const arquivada = atividade.arquivada === true;
  const criacao = atividade.criadoEmMs ? interpretarDataEntrega(atividade.criadoEmMs) : null;
  const dataAplicacao = criacao?.toLocaleString('pt-BR', { timeZone: 'America/Belem', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const encerrada = atividade.categoria === 'encerradas';
  const realizada = atividade.categoria === 'realizadas';
  const texto = atividade.resultadoPublicado ? 'Ver resultado' : arquivada || realizada ? 'Ver participação' : atividade.modoAplicacao === 'remota' ? atividade.emAndamento ? 'Continuar jogo' : 'Jogar atividade' : 'Entrar na sala';
  const href = atividade.resultadoPublicado ? `/aluno/aula-gamificada?resultado=${encodeURIComponent(atividade.salaCodigo)}` : `/aluno/aula-gamificada/${encodeURIComponent(atividade.salaCodigo)}`;
  return <article className="rounded-2xl border-2 border-[#6315D9]/30 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
    <div><p className="text-xs font-extrabold text-[#6315D9]">🎮 Jogo avaliativo · {atividade.modoAplicacao === 'remota' ? 'Remoto · no seu ritmo' : 'Ao vivo · com o professor'}</p><h3 className="mt-1 font-black text-[#25104A]">{atividade.titulo}</h3>
      {arquivada && <><p className="mt-2 text-xs font-extrabold text-[#5B4B86]">Aplicação arquivada</p><p className="text-xs text-[#5B4B86]">{dataAplicacao ? `Criada em ${dataAplicacao} (horário de Brasília)` : 'Data de criação indisponível'}</p></>}
      <p className="text-xs text-[#5B4B86] mt-1">{realizada ? 'Participação realizada' : encerrada ? 'Atividade encerrada' : atividade.emAndamento ? 'Em andamento' : 'Pendente'} · {atividade.dataEntrega ? `Prazo: ${formatarDataEntrega(atividade.dataEntrega)}` : 'Horário combinado com o professor'}</p>
      {realizada && !atividade.resultadoPublicado && <p className="text-xs mt-1">Resultado aguarda revisão e publicação do professor.</p>}
    </div>
    {(!encerrada || arquivada) && <Link href={href} className="btn-brand-primary rounded-xl px-4 py-2 text-sm font-bold">{texto}</Link>}
  </article>;
}
