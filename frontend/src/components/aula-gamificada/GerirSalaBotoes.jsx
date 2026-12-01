'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gerarRequestId, gerirSala } from './api';
export function GerirSalaBotoes({
  codigo,
  modoAplicacao = 'ao_vivo',
  obterToken,
  onSalaCriada,
  onArquivada
}) {
  const [acao, setAcao] = useState(null),
    [prazo, setPrazo] = useState(''),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(''),
    [nova, setNova] = useState(null),
    [arquivada, setArquivada] = useState(false);
  const operacao = useRef(null),
    controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function confirmar(e) {
    e.preventDefault();
    if (ocupado) return;
    const prazoEmMs = prazo ? new Date(prazo).getTime() : undefined;
    if (acao === 'reiniciar' && modoAplicacao === 'remota' && (!prazoEmMs || prazoEmMs <= Date.now())) {
      setErro('Informe um novo prazo futuro.');
      return;
    }
    const assinatura = JSON.stringify([codigo, acao, prazoEmMs]);
    if (operacao.current?.assinatura !== assinatura) operacao.current = {
      assinatura,
      requestId: gerarRequestId(acao)
    };
    controller.current = new AbortController();
    const signal = controller.current.signal;
    setOcupado(true);
    setErro('');
    try {
      const res = await gerirSala({
        codigo,
        acao,
        prazoEmMs,
        requestId: operacao.current.requestId,
        obterToken,
        signal
      });
      if (signal.aborted) return;
      setAcao(null);
      if (res.sala) {
        setNova(res.sala);
        onSalaCriada?.(res.sala);
      } else {
        setArquivada(true);
        onArquivada?.(codigo);
      }
    } catch (e) {
      if (!signal.aborted) setErro(e.message || 'Não foi possível concluir a operação.');
    } finally {
      if (!signal.aborted) setOcupado(false);
    }
  }
  return <div className="space-y-2">
    {!nova && !arquivada && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => {
        setAcao('reiniciar');
        setErro('');
      }} className="rounded-xl border bg-white px-3 py-2 text-sm font-bold text-[#25104A]">Reiniciar do zero</button><button type="button" onClick={() => {
        setAcao('arquivar');
        setErro('');
      }} className="rounded-xl border border-red-300 bg-white px-3 py-2 text-sm font-bold text-red-800">Excluir sala da lista</button></div>}
    {arquivada && <p role="status" className="rounded-xl bg-white p-3 text-[#25104A]">Sala arquivada. Histórico e notas preservados.</p>}
    {nova && <p role="status" className="rounded-xl bg-[#F3EDFF] p-3 text-[#25104A]">Nova aplicação criada: <strong>{nova.codigo}</strong>. Todos começam do zero. <Link className="underline font-bold" href={`/aula-gamificada/sala/${encodeURIComponent(nova.codigo)}`}>Abrir nova sala</Link></p>}
    {acao && <form onSubmit={confirmar} role="alertdialog" aria-label={acao === 'reiniciar' ? 'Confirmar reinício' : 'Confirmar exclusão da lista'} className="rounded-xl border-2 border-[#6315D9] bg-white p-4 space-y-3 text-[#25104A]">
      <p>{acao === 'reiniciar' ? 'A aplicação atual será encerrada e arquivada. Uma nova sala e código serão criados, com progresso zerado para todos.' : 'A sala será encerrada e retirada da lista ativa.'} Respostas, histórico e notas anteriores serão preservados.</p>
      {acao === 'reiniciar' && modoAplicacao === 'remota' && <label className="block font-bold">Novo prazo<input aria-label="Novo prazo" type="datetime-local" required value={prazo} onChange={e => setPrazo(e.target.value)} className="block rounded-lg border p-2" /></label>}
      <div className="flex gap-2"><button type="submit" disabled={ocupado} className="btn-brand-primary rounded-xl px-4 py-2">{ocupado ? 'Processando…' : 'Confirmar'}</button><button type="button" disabled={ocupado} onClick={() => setAcao(null)} className="rounded-xl border px-4 py-2">Cancelar</button></div>
    </form>}
    {erro && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{erro}</p>}
  </div>;
}
