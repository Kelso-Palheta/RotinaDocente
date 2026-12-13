'use client';
import { IndicadorEnvios, AtualizarEnvios } from '@/components/envios/IndicadorEnvios';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MODELOS_CENTRAL_DISPONIVEIS } from '@/dominio/formularios/modelosJogosEscolares';

export function CentralAvaliacoes({ obterToken, obterHeaders, contaEnvios = null }) {
  const resolverHeaders = useCallback(
    async () => (obterHeaders ? obterHeaders() : { Authorization: `Bearer ${await obterToken()}` }),
    [obterHeaders, obterToken]
  );
  const router = useRouter();
  const [prevResolver, setPrevResolver] = useState(() => resolverHeaders);
  const [formularios, setFormularios] = useState([]);
  const [aplicacoes, setAplicacoes] = useState([]);
  const [cursorForms, setCursorForms] = useState(null);
  const [cursorAps, setCursorAps] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const contextoSeqRef = useRef(0);

  if (resolverHeaders !== prevResolver) {
    setPrevResolver(() => resolverHeaders);
    setFormularios([]);
    setAplicacoes([]);
    setCursorForms(null);
    setCursorAps(null);
    setErro('');
    setCarregando(true);
  }

  const carregarMaisFormularios = async () => {
    if (!cursorForms || ocupado) return;
    const seq = contextoSeqRef.current;
    setOcupado(true);
    try {
      const headers = await resolverHeaders();
      if (contextoSeqRef.current !== seq) return;
      const res = await fetch(`/api/formularios?cursor=${encodeURIComponent(cursorForms)}`, {
        headers,
      });
      if (contextoSeqRef.current !== seq) return;
      if (!res.ok) throw new Error('Erro ao carregar mais formulários.');
      const json = await res.json();
      if (contextoSeqRef.current !== seq) return;
      setFormularios((prev) => [...prev, ...(json.formularios || [])]);
      setCursorForms(json.proximoCursor || null);
    } catch (e) {
      if (contextoSeqRef.current === seq) setErro(e?.message || 'Erro ao paginar formulários.');
    } finally {
      if (contextoSeqRef.current === seq) setOcupado(false);
    }
  };

  const carregarMaisAplicacoes = async () => {
    if (!cursorAps || ocupado) return;
    const seq = contextoSeqRef.current;
    setOcupado(true);
    try {
      const headers = await resolverHeaders();
      if (contextoSeqRef.current !== seq) return;
      const res = await fetch(`/api/formularios/aplicacoes?cursor=${encodeURIComponent(cursorAps)}`, {
        headers,
      });
      if (contextoSeqRef.current !== seq) return;
      if (!res.ok) throw new Error('Erro ao carregar mais aplicações.');
      const json = await res.json();
      if (contextoSeqRef.current !== seq) return;
      setAplicacoes((prev) => [...prev, ...(json.aplicacoes || [])]);
      setCursorAps(json.proximoCursor || null);
    } catch (e) {
      if (contextoSeqRef.current === seq) setErro(e?.message || 'Erro ao paginar aplicações.');
    } finally {
      if (contextoSeqRef.current === seq) setOcupado(false);
    }
  };

  const carregar = useCallback(async () => {
    const seq = ++contextoSeqRef.current;
    setCarregando(true);
    setErro('');
    try {
      const headers = await resolverHeaders();
      if (contextoSeqRef.current !== seq) return;
      const [rForms, rAps] = await Promise.all([
        fetch('/api/formularios', { headers }),
        fetch('/api/formularios/aplicacoes', { headers }),
      ]);
      if (contextoSeqRef.current !== seq) return;
      if (!rForms.ok || !rAps.ok) throw new Error('Não foi possível carregar a Central de Avaliações.');
      const dForms = await rForms.json();
      const dAps = await rAps.json();
      if (contextoSeqRef.current !== seq) return;
      setFormularios(dForms.formularios || []);
      setAplicacoes(dAps.aplicacoes || []);
      setCursorForms(dForms.proximoCursor || null);
      setCursorAps(dAps.proximoCursor || null);
    } catch (e) {
      if (contextoSeqRef.current === seq) setErro(e?.message || 'Erro ao carregar.');
    } finally {
      if (contextoSeqRef.current === seq) setCarregando(false);
    }
  }, [resolverHeaders]);

  useEffect(() => {
    let ativo = true;
    const seq = ++contextoSeqRef.current;
    resolverHeaders()
      .then(async (headers) => {
        if (!ativo || contextoSeqRef.current !== seq) return null;
        const [rForms, rAps] = await Promise.all([
          fetch('/api/formularios', { headers }),
          fetch('/api/formularios/aplicacoes', { headers }),
        ]);
        if (!ativo || contextoSeqRef.current !== seq) return null;
        if (!rForms.ok || !rAps.ok) throw new Error('Não foi possível carregar a Central de Avaliações.');
        const dados = [await rForms.json(), await rAps.json()];
        if (!ativo || contextoSeqRef.current !== seq) return null;
        return dados;
      })
      .then((res) => {
        if (!ativo || contextoSeqRef.current !== seq || !res) return;
        const [dForms, dAps] = res;
        setFormularios(dForms.formularios || []);
        setCursorForms(dForms.proximoCursor || null);
        setAplicacoes(dAps.aplicacoes || []);
        setCursorAps(dAps.proximoCursor || null);
      })
      .catch((e) => {
        if (ativo && contextoSeqRef.current === seq) setErro(e?.message || 'Erro ao carregar.');
      })
      .finally(() => {
        if (ativo && contextoSeqRef.current === seq) setCarregando(false);
      });
    return () => {
      ativo = false;
      contextoSeqRef.current += 1;
    };
  }, [resolverHeaders]);

  const criarDeModelo = async (modeloId = null, copiarDeId = null) => {
    if (ocupado) return;
    const seq = contextoSeqRef.current;
    setOcupado(true);
    setErro('');
    try {
      const headers = await resolverHeaders();
      if (contextoSeqRef.current !== seq) return;
      const body = copiarDeId ? { copiarDeId } : modeloId ? { modeloId } : {};
      const res = await fetch('/api/formularios', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (contextoSeqRef.current !== seq) return;
      const json = await res.json().catch(() => ({}));
      if (contextoSeqRef.current !== seq) return;
      if (!res.ok) throw new Error(json.message || 'Erro ao criar formulário.');
      router.push(`/avaliacoes/${json.formulario.id}`);
    } catch (e) {
      if (contextoSeqRef.current === seq) setErro(e?.message || 'Não foi possível criar.');
    } finally {
      if (contextoSeqRef.current === seq) setOcupado(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
      <header className="rounded-3xl bg-[#25104A] p-6 text-white sm:p-8">
        <p className="text-xs font-black uppercase tracking-widest text-[#FFE600]">
          Central de Avaliações · Fase 1
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">Formulários e Autoavaliações</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/85">
          Instrumentos pedagógicos identificados de percepção, escalas e reflexão. Sem nota oficial ou lançamento no Diário.
        </p>
      </header>

      {erro && (
        <p role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-bold text-red-900">
          {erro}
        </p>
      )}

      <section aria-label="Modelos iniciais" className="space-y-3 rounded-3xl border border-[#E2D9F7] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black text-[#25104A]">Modelos prontos para copiar</h2>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => criarDeModelo(null)}
            className="min-h-11 rounded-xl bg-[#6315D9] px-4 py-2 text-sm font-black text-white disabled:opacity-50"
          >
            + Criar em branco
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {MODELOS_CENTRAL_DISPONIVEIS.map((m) => (
            <article key={m.id} className="flex flex-col justify-between rounded-2xl border border-[#E2D9F7] bg-[#FCFAFF] p-4">
              <div>
                <h3 className="font-black text-[#25104A]">{m.titulo}</h3>
                <p className="mt-1 text-xs text-[#5B4B86]">{m.publico} · {m.perguntas} perguntas</p>
              </div>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => criarDeModelo(m.id)}
                className="mt-4 min-h-11 w-fit rounded-xl border border-[#6315D9] bg-white px-4 py-2 text-xs font-black text-[#6315D9]"
              >
                Usar cópia editável
              </button>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Meus formulários" className="space-y-3 rounded-3xl border border-[#E2D9F7] bg-white p-5">
        <h2 className="text-xl font-black text-[#25104A]">Meus formulários</h2>
        {carregando ? (
          <p className="text-sm text-[#5B4B86]">Carregando...</p>
        ) : !formularios.length ? (
          <p className="text-sm text-[#5B4B86]">Nenhum formulário criado ainda.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {formularios.map((f) => (
              <article key={f.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2D9F7] p-4">
                <div className="min-w-0">
                  <h3 className="truncate font-bold text-[#25104A]">{f.titulo}</h3>
                  <p className="text-xs text-[#5B4B86]">Revisão {f.revisao} · {f.totalPerguntas} perguntas</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => criarDeModelo(null, f.id)}
                    className="min-h-11 rounded-xl border border-[#E2D9F7] px-3 py-2 text-xs font-bold text-[#25104A]"
                  >
                    Copiar
                  </button>
                  <a href={`/avaliacoes/${f.id}`} className="min-h-11 rounded-xl bg-[#F3EDFF] px-4 py-2.5 text-xs font-black text-[#6315D9]">
                    Editar / Publicar
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
        {cursorForms && (
          <button
            type="button"
            disabled={ocupado}
            onClick={carregarMaisFormularios}
            className="min-h-11 rounded-xl border border-[#E2D9F7] px-4 py-2 text-xs font-bold text-[#25104A]"
          >
            Carregar mais formulários
          </button>
        )}
      </section>

      <section aria-label="Aplicações publicadas" className="space-y-3 rounded-3xl border border-[#E2D9F7] bg-white p-5">
        <h2 className="text-xl font-black text-[#25104A]">Aplicações publicadas</h2>
        <AtualizarEnvios />
        {!aplicacoes.length ? (
          <p className="text-sm text-[#5B4B86]">Nenhuma aplicação publicada ainda.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {aplicacoes.map((a) => (
              <article key={a.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2D9F7] p-4">
                <div className="min-w-0">
                  <h3 className="truncate font-bold text-[#25104A]">{a.titulo}</h3>
                  <IndicadorEnvios conta={contaEnvios} recurso={{tipo:'formulario',id:a.id}} obterHeaders={resolverHeaders} />
                  <p className="text-xs text-[#5B4B86]">
                    {a.turmaNome} · {a.estadoEfetivo}{a.reaberturaAtiva ? ` · Reaberta para pendentes até ${new Date(a.reaberturaAteEmMs).toLocaleString('pt-BR')}` : ''} · {a.totalDestinatariosOriginal} destinatários
                    {Number.isFinite(Number(a.prazoEmMs)) && Number(a.prazoEmMs) > 0
                      ? ` · Prazo: ${new Date(a.prazoEmMs).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </p>
                </div>
                <a href={`/avaliacoes/aplicacoes/${a.id}`} className="min-h-11 shrink-0 rounded-xl border border-[#E2D9F7] px-4 py-2.5 text-xs font-black text-[#25104A]">
                  Acompanhar
                </a>
              </article>
            ))}
          </div>
        )}
        {cursorAps && (
          <button
            type="button"
            disabled={ocupado}
            onClick={carregarMaisAplicacoes}
            className="min-h-11 rounded-xl border border-[#E2D9F7] px-4 py-2 text-xs font-bold text-[#25104A]"
          >
            Carregar mais aplicações
          </button>
        )}
      </section>
    </main>
  );
}
