'use client';
import React, { useEffect, useRef, useState } from 'react';
const numero = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function TabelaNotas({ dados, obterHeaders, onAbrir, onRevogar, ocupado = false }) {
  const [notas, setNotas] = useState({});
  const [cursor, setCursor] = useState(null);
  const [iniciado, setIniciado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const vivo = useRef(true), emVoo = useRef(false);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const config = dados.aplicacao.calculoNota;
  const carregar = async () => {
    if (emVoo.current) return;
    emVoo.current = true; setCarregando(true); setErro('');
    try {
      const headers = await obterHeaders();
      if (!vivo.current) return;
      const busca = new URLSearchParams({ limite: '50' });
      if (cursor) busca.set('cursor', cursor);
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(dados.aplicacao.id)}/notas?${busca}`, { headers });
      if (!vivo.current) return;
      const json = await res.json();
      if (!vivo.current) return;
      if (!res.ok) throw Error(json.message || 'Não foi possível carregar as notas.');
      if (json.revisaoCalculo !== config.revisao || json.valorMaximo !== config.valorMaximo) throw Error('Atualize a lista: a configuração da nota mudou.');
      if (!Array.isArray(json.notas)) throw Error('Resposta inválida. Tente carregar novamente.');
      setNotas(atual => ({ ...atual, ...Object.fromEntries(json.notas.map(n => [n.destId, n.notaCalculada])) }));
      setCursor(json.proximoCursor || null); setIniciado(true);
    } catch (e) { if (vivo.current) setErro(e.message || 'Falha ao carregar notas.'); }
    finally { emVoo.current = false; if (vivo.current) setCarregando(false); }
  };
  const notaTexto = d => {
    if (!d.enviado) return d.revogado ? '—' : 'Não enviado';
    if (!config) return 'Cálculo desativado';
    const n = notas[d.destId];
    if (!n) return 'Não carregada';
    return n.estado === 'calculada' ? `${numero(n.nota)} / ${numero(n.valorMaximo)}` : 'Aguardando revisão';
  };
  return <section className="space-y-3 rounded-3xl border border-[#E2D9F7] bg-white p-5" aria-label="Notas da turma">
    <h2 className="text-lg font-black text-[#25104A]">Destinatários</h2>
    {config && <div className="flex flex-wrap items-center gap-3">
      {(!iniciado || cursor) && <button type="button" disabled={carregando || ocupado} onClick={carregar} className="min-h-11 rounded-xl bg-[#6315D9] px-4 py-2 text-sm font-bold text-white">{carregando ? 'Carregando notas…' : iniciado ? 'Mais notas' : 'Carregar notas'}</button>}
      {iniciado && <p role="status" className="text-sm">{Object.keys(notas).length} notas carregadas{cursor ? '; há mais páginas.' : '.'}</p>}
    </div>}
    {erro && <p role="alert" className="text-sm font-bold text-red-800">{erro}</p>}
    <div className="max-w-full overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Aluno, situação e nota final. Sem lançamento automático no Diário.</caption>
        <thead><tr><th scope="col" className="p-3">Aluno</th><th scope="col" className="p-3">Situação</th><th scope="col" className="p-3">Nota</th><th scope="col" className="p-3">Ações</th></tr></thead>
        <tbody>{dados.destinatarios.map(d => <tr key={d.destId} className="border-t border-[#F0EAFC]">
          <td className="p-3 font-bold text-[#25104A]">{d.alunoNome || d.alunoId}</td>
          <td className="p-3">{d.enviado ? 'Enviado' : d.revogado ? 'Revogado' : d.elegivelAtual ? 'Pendente' : 'Indisponível'}{d.prazoReaberturaEmMs && <p className="mt-1 text-xs font-bold">Reaberto até {new Date(d.prazoReaberturaEmMs).toLocaleString('pt-BR')}</p>}</td>
          <td className="whitespace-nowrap p-3 font-bold">{notaTexto(d)}</td>
          <td className="p-3">{d.enviado ? <button type="button" disabled={ocupado} onClick={() => onAbrir(d.destId)} className="rounded-xl bg-[#F3EDFF] px-3 py-2 text-xs font-bold text-[#6315D9]">Ver resposta</button> : !d.revogado && <button type="button" disabled={ocupado} onClick={() => onRevogar(d.destId)} className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-700">Revogar</button>}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}
