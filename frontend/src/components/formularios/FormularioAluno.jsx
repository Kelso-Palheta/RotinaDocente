'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RendererFormulario } from './RendererFormulario';

export function FormularioAluno({ aplicacaoId }) {
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);
  const [carregando, setCarregando] = useState(true);
  const [dados, setDados] = useState(null);
  const [respostas, setRespostas] = useState({});
  const [revisaoRascunho, setRevisaoRascunho] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [rascunhoSujo, setRascunhoSujo] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const requestIdRef = useRef(null);

  useEffect(() => {
    if (!rascunhoSujo || dados?.recibo) return;
    const onUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [rascunhoSujo, dados?.recibo]);

  useEffect(() => {
    let ativo = true;
    fetch(`/api/aluno/formularios/${encodeURIComponent(aplicacaoId)}`)
      .then(async (res) => {
        if (res.status === 401) {
          const destino = `/aluno/formularios/${encodeURIComponent(aplicacaoId)}`;
          routerRef.current.push(`/aluno?next=${encodeURIComponent(destino)}`);
          return null;
        }
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.message || 'Não foi possível carregar este formulário.');
        return json;
      })
      .then((json) => {
        if (!ativo || !json) return;
        setDados(json);
        if (json.recibo) {
          setRespostas(json.recibo.respostas || {});
        } else if (json.rascunho) {
          setRespostas(json.rascunho.respostas || {});
          setRevisaoRascunho(json.rascunho.revisao || 0);
        }
      })
      .catch((e) => {
        if (ativo) setErro(e.message || 'Erro ao carregar formulário.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [aplicacaoId]);

  const salvarRascunho = async () => {
    if (ocupado || !dados) return;
    setOcupado(true);
    setErro('');
    setAviso('');
    try {
      const res = await fetch(`/api/aluno/formularios/${encodeURIComponent(aplicacaoId)}/rascunho`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          versaoId: dados.formulario.versaoId,
          expectedRevision: revisaoRascunho,
          respostas,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Não foi possível salvar o rascunho.');
      setRevisaoRascunho(json.rascunho.revisao);
      setRascunhoSujo(false);
      setAviso('Rascunho salvo com segurança. Você pode continuar depois.');
    } catch (e) {
      setErro(e.message || 'Falha ao salvar rascunho. Seu texto foi mantido nesta tela.');
    } finally {
      setOcupado(false);
    }
  };

  const enviar = async () => {
    if (ocupado || !dados) return;
    const respostasSnapshot = structuredClone(respostas);
    setOcupado(true);
    setErro('');
    setAviso('');
    requestIdRef.current ||= crypto.randomUUID();
    try {
      const res = await fetch(`/api/aluno/formularios/${encodeURIComponent(aplicacaoId)}/enviar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          versaoId: dados.formulario.versaoId,
          respostas: respostasSnapshot,
          requestId: requestIdRef.current,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Não foi possível enviar sua avaliação.');
      requestIdRef.current = null;
      setRespostas(respostasSnapshot);
      setRascunhoSujo(false);
      setDados((d) => ({ ...d, recibo: { ...json.recibo, respostas: respostasSnapshot } }));
      setAviso('Avaliação enviada! Recibo confirmado.');
    } catch (e) {
      setErro(e.message || 'Falha no envio. Suas respostas permanecem preenchidas.');
    } finally {
      setOcupado(false);
    }
  };

  if (carregando) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p role="status" className="text-sm font-bold text-[#25104A]">Carregando formulário...</p>
      </main>
    );
  }

  if (erro && !dados) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-bold text-red-900">
          {erro}
        </p>
      </main>
    );
  }

  if (!dados) return null;
  const enviado = Boolean(dados.recibo);
  const encerrado = dados.aplicacao?.estadoEfetivo !== 'aberta';

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <a
          href="/aluno/notas"
          onClick={(e) => {
            if (
              rascunhoSujo &&
              !enviado &&
              typeof window !== 'undefined' &&
              typeof window.confirm === 'function' &&
              !window.confirm('Há respostas não salvas neste formulário. Deseja sair sem salvar?')
            ) {
              e.preventDefault();
            }
          }}
          className="text-xs font-bold text-[#6315D9] underline"
        >
          ← Voltar ao Portal
        </a>
        {dados.aplicacao?.turmaNome && (
          <span className="rounded-full bg-[#F3EDFF] px-3 py-1 text-xs font-bold text-[#25104A]">
            {dados.aplicacao.turmaNome}
          </span>
        )}
      </div>

      {enviado && (
        <section role="status" className="rounded-2xl border border-green-300 bg-green-50 p-4 text-sm font-bold text-green-900">
          Recibo confirmado: {dados.recibo.reciboId}
        </section>
      )}

      {dados.aplicacao.reaberta && !enviado && <section role="status" className="rounded-2xl bg-[#F3EDFF] p-4 font-bold text-[#25104A]">
        Formulário reaberto para você até {new Date(dados.aplicacao.prazoEmMs).toLocaleString('pt-BR')}. Continue suas respostas salvas e envie antes do novo prazo.
      </section>}
      {encerrado && !enviado && (
        <section role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-bold text-amber-900">
          Esta avaliação foi encerrada e não aceita novos envios.
        </section>
      )}

      {erro && (
        <p role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-bold text-red-900">
          {erro}
        </p>
      )}

      {aviso && (
        <p role="status" className="rounded-2xl bg-[#F3EDFF] p-4 text-sm font-bold text-[#25104A]">
          {aviso}
        </p>
      )}

      <RendererFormulario
        formulario={dados.formulario}
        respostas={respostas}
        onChange={(prox) => {
          setRascunhoSujo(true);
          setRespostas(prox);
        }}
        readOnly={enviado || encerrado || ocupado}
      />

      {!enviado && !encerrado && (
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={ocupado}
            onClick={salvarRascunho}
            className="min-h-11 rounded-xl border-2 border-[#E2D9F7] bg-white px-5 py-2 text-sm font-bold text-[#25104A] disabled:opacity-50"
          >
            Salvar rascunho
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={enviar}
            className="min-h-11 rounded-xl bg-[#6315D9] px-6 py-2 text-sm font-black text-white disabled:opacity-50"
          >
            {ocupado ? 'Enviando...' : 'Enviar avaliação'}
          </button>
        </div>
      )}
    </main>
  );
}
