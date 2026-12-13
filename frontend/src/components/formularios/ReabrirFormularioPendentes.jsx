'use client';

import { useEffect, useRef, useState } from 'react';
const dataTexto = ms => new Date(ms).toLocaleString('pt-BR');
export function ReabrirFormularioPendentes({
  dados,
  obterHeaders,
  onReabrir,
  ocupado = false
}) {
  const candidatos = dados.destinatarios.filter(d => !d.enviado && !d.revogado && d.elegivelAtual);
  const [aberto, setAberto] = useState(false);
  const [selecionados, setSelecionados] = useState(() => candidatos.map(d => d.destId));
  const [prazo, setPrazo] = useState('');
  const [previa, setPrevia] = useState(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const vivo = useRef(true),
    emVoo = useRef(false),
    operacao = useRef(null);
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);
  if (dados.aplicacao.estado === 'arquivada' || dados.aplicacao.estadoEfetivo !== 'encerrada' || !candidatos.length) return null;
  const conferir = () => {
    const prazoEmMs = new Date(prazo).getTime();
    if (!selecionados.length || !Number.isSafeInteger(prazoEmMs) || prazoEmMs <= Date.now()) {
      setErro('Selecione pendentes e informe um prazo futuro.');
      return;
    }
    setErro('');
    setPrevia({
      prazoEmMs,
      destIds: [...selecionados].sort(),
      alunos: candidatos.filter(d => selecionados.includes(d.destId))
    });
  };
  const confirmar = async () => {
    if (emVoo.current || !previa) return;
    const entrada = {
      destIds: previa.destIds,
      prazoEmMs: previa.prazoEmMs,
      expectedRevision: dados.aplicacao.revisao || 1
    };
    const assinatura = JSON.stringify(entrada);
    if (operacao.current?.assinatura !== assinatura) operacao.current = {
      assinatura,
      body: {
        ...entrada,
        requestId: crypto.randomUUID()
      }
    };
    const body = operacao.current.body;
    emVoo.current = true;
    setEnviando(true);
    setErro('');
    try {
      const headers = await obterHeaders();
      if (!vivo.current) return;
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(dados.aplicacao.id)}/reabrir`, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const json = await res.json();
      if (!vivo.current) return;
      if (!res.ok) throw Error(json.message || 'Não foi possível reabrir. Atualize a lista se houve alteração.');
      await onReabrir?.(json);
      if (vivo.current) {
        setAberto(false);
        setPrevia(null);
      }
    } catch (e) {
      if (vivo.current) setErro(e.message || 'Falha de conexão. Tente novamente com a mesma seleção.');
    } finally {
      emVoo.current = false;
      if (vivo.current) setEnviando(false);
    }
  };
  return <section aria-label="Reabertura para pendentes" className="space-y-4 rounded-3xl border border-[#E2D9F7] bg-white p-5 text-[#25104A]">
    <button type="button" disabled={ocupado || enviando} onClick={() => setAberto(!aberto)} className="min-h-11 rounded-xl bg-[#6315D9] px-4 py-2 text-sm font-bold text-white">Reabrir para pendentes</button>
    <p className="text-sm">Defina outro prazo na mesma aplicação. Respostas enviadas, notas e rascunhos serão preservados.</p>
    {aberto && <div className="space-y-4">
      {!previa ? <>
        <fieldset disabled={enviando || ocupado} className="space-y-2">
          <legend className="mb-2 font-bold">Alunos pendentes · turma {dados.aplicacao.turmaNome}</legend>
          {candidatos.map(d => <label key={d.destId} className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={selecionados.includes(d.destId)} onChange={e => setSelecionados(atual => e.target.checked ? [...atual, d.destId] : atual.filter(id => id !== d.destId))} />
            {d.alunoNome || d.alunoId}
          </label>)}
          <label className="block font-bold">Novo prazo<input type="datetime-local" value={prazo} onChange={e => setPrazo(e.target.value)} className="mt-2 block max-w-full rounded-xl border border-[#E2D9F7] p-3" /></label>
        </fieldset>
        <button type="button" disabled={ocupado} onClick={conferir} className="min-h-11 rounded-xl border border-[#6315D9] px-4 py-2 font-bold">Conferir reabertura</button>
      </> : <div className="space-y-3 rounded-2xl bg-[#F3EDFF] p-4">
        <h2 className="font-bold">Confirmar reabertura</h2>
        <p>Turma {dados.aplicacao.turmaNome} · {previa.alunos.length} pendente(s) · Novo prazo: {dataTexto(previa.prazoEmMs)}</p>
        <ul className="list-inside list-disc">{previa.alunos.map(d => <li key={d.destId}>{d.alunoNome || d.alunoId}</li>)}</ul>
        <p>Somente estes alunos poderão continuar. Quem já enviou permanece protegido. Nenhuma nota será lançada no Diário.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={enviando || ocupado} onClick={confirmar} className="min-h-11 rounded-xl bg-[#6315D9] px-4 py-2 font-bold text-white">{enviando ? 'Reabrindo…' : 'Confirmar reabertura'}</button>
          <button type="button" disabled={enviando} onClick={() => {
            setPrevia(null);
            setErro('');
          }} className="min-h-11 px-4 py-2 font-bold underline">Editar seleção e prazo</button>
        </div>
      </div>}
      {erro && <p role="alert" className="text-sm font-bold text-red-800">{erro}</p>}
    </div>}
  </section>;
}
