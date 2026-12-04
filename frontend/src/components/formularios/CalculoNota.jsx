'use client';
import React, { useEffect, useRef, useState } from 'react';
import { configurarNota } from '@/dominio/formularios/nota';
const numero = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function ConfiguracaoNota({ aplicacao, versao, obterHeaders, onSalvar }) {
  const [maximo, setMaximo] = useState(String(aplicacao.calculoNota?.valorMaximo ?? 10));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const vivo = useRef(true), emVoo = useRef(false), tentativa = useRef(null);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  let compativel = true;
  try { configurarNota(versao, 10); } catch { compativel = false; }
  if (!compativel) return <p className="text-sm">Cálculo disponível apenas para os modelos compatíveis dos Jogos Escolares.</p>;
  const salvar = async e => {
    e.preventDefault();
    if (emVoo.current) return;
    emVoo.current = true;
    setOcupado(true); setErro('');
    try {
      const valorMaximo = Number(maximo);
      configurarNota(versao, valorMaximo);
      const assinatura = `${aplicacao.revisao}::${valorMaximo}`;
      if (tentativa.current?.assinatura !== assinatura) tentativa.current = { assinatura, requestId: crypto.randomUUID() };
      const headers = await obterHeaders();
      if (!vivo.current) return;
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(aplicacao.id)}/calculo-nota`, {
        method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ valorMaximo, expectedRevision: aplicacao.revisao || 1, requestId: tentativa.current.requestId }),
      });
      if (!vivo.current) return;
      const json = await res.json();
      if (!vivo.current) return;
      if (!res.ok) throw Error(json.message || 'Não foi possível configurar a nota.');
      if (!json.aplicacao?.calculoNota) throw Error('Configuração não confirmada. Atualize a lista.');
      onSalvar(json.aplicacao);
    } catch (err) { if (vivo.current) setErro(err.message || 'Falha ao configurar nota.'); }
    finally { emVoo.current = false; if (vivo.current) setOcupado(false); }
  };
  return <section className="space-y-3 rounded-3xl border border-[#E2D9F7] bg-white p-5" aria-label="Configuração da nota final">
    <h2 className="text-lg font-black text-[#25104A]">Nota final calculada</h2>
    <p className="text-sm">{aplicacao.calculoNota ? `Cálculo ativo · máximo ${numero(aplicacao.calculoNota.valorMaximo)} · revisão ${aplicacao.calculoNota.revisao}` : 'Cálculo desativado nesta aplicação.'}</p>
    <p className="text-sm">Responsabilidade e iniciativa 40% · Cooperação e respeito 30% · Participação e empenho 20% · Autoavaliação 10%.</p>
    <p className="text-sm">Baseada nas respostas do aluno. Aplica-se também às respostas já enviadas, preservando os originais. Sem lançamento automático no Diário.</p>
    <p className="text-xs">Escala 1–5 convertida em 2–10. NA exclui a pergunta; bloco sem dados requer revisão. Sem autoavaliação opcional, os demais pesos são proporcionais.</p>
    <form onSubmit={salvar} className="flex flex-wrap items-end gap-3">
      <label className="text-sm font-bold">Valor máximo da avaliação<input type="number" min="0.01" max="1000" step="0.01" required value={maximo} disabled={ocupado} onChange={e=>setMaximo(e.target.value)} className="mt-1 block w-40 rounded-xl border p-3" /></label>
      <button type="submit" disabled={ocupado} className="min-h-11 rounded-xl bg-[#6315D9] px-4 py-2 font-bold text-white">{ocupado ? 'Salvando…' : aplicacao.calculoNota ? 'Salvar valor máximo' : 'Ativar cálculo'}</button>
    </form>
    {erro && <p role="alert" className="text-sm font-bold text-red-800">{erro}</p>}
  </section>;
}

export function ResultadoNota({ nota }) {
  if (!nota) return null;
  return <section aria-label="Resultado da nota" className="space-y-2 rounded-2xl bg-[#F3EDFF] p-4">
    <h3 className="font-bold">Nota final calculada</h3>
    <p className="text-xl font-black">{nota.estado === 'calculada' ? `${numero(nota.nota)} / ${numero(nota.valorMaximo)}` : nota.estado === 'nao_enviado' ? 'Não enviado' : 'Aguardando revisão'}</p>
    <p className="text-xs">Baseada nas respostas do aluno · Sem lançamento automático no Diário · Revisão {nota.revisao || '—'}</p>
    {nota.criterios?.map(c=><p key={c.nome} className="text-sm">{c.nome}: {c.media === null ? 'Não informada; peso redistribuído' : `${numero(c.media)} / 10`} · peso {c.peso}% · {c.consideradas}/{c.total} respostas consideradas</p>)}
  </section>;
}
