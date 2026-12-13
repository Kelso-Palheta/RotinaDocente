'use client';
import { ConsultaEnviosConcluida } from '@/components/envios/IndicadorEnvios';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ReabrirFormularioPendentes } from './ReabrirFormularioPendentes';
import { TabelaNotas } from './TabelaNotas';
import { RendererFormulario } from './RendererFormulario';
import { ConfiguracaoNota, ResultadoNota } from './CalculoNota';
import { EnvioNotasDiario } from './EnvioNotasDiario';

export function AcompanhamentoAplicacao({ aplicacaoId, contaUid = null, contaEnvios = null, obterToken, obterHeaders }) {
  const resolverHeaders = useCallback(
    async () => (obterHeaders ? obterHeaders() : { Authorization: `Bearer ${await obterToken()}` }),
    [obterHeaders, obterToken]
  );
  const [prevChave, setPrevChave] = useState(`${contaUid || ''}::${aplicacaoId}`);
  const [prevResolver, setPrevResolver] = useState(() => resolverHeaders);
  const [dados, setDados] = useState(null);
  const [tabelaSeq, setTabelaSeq] = useState(0);
  const [detalhe, setDetalhe] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [abrindoResposta, setAbrindoResposta] = useState(false);
  const [excluida, setExcluida] = useState(false);
  const detalheRef = useRef(null);
  const detalheSeqRef = useRef(0);
  const vivoRef = useRef(true);
  const contextoSeqRef = useRef(0);
  const carregarSeqRef = useRef(0);
  const mutacaoSeqRef = useRef(0);

  const chaveAtual = `${contaUid || ''}::${aplicacaoId}`;
  if (chaveAtual !== prevChave || resolverHeaders !== prevResolver) {
    setPrevChave(chaveAtual);
    setPrevResolver(() => resolverHeaders);
    setDados(null);
    setDetalhe(null);
    setAviso('');
    setAbrindoResposta(false);
    setExcluida(false);
    setErro('');
    setCarregando(true);
    setOcupado(false);
  }

  useEffect(() => {
    vivoRef.current = true;
    return () => {
      vivoRef.current = false;
      contextoSeqRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (detalhe) {
      detalheRef.current?.focus({ preventScroll: true });
      detalheRef.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    }
  }, [detalhe]);

  const carregar = useCallback(async () => {
    setTabelaSeq(n => n + 1);
    detalheSeqRef.current += 1;
    setDetalhe(null);
    const ctx = contextoSeqRef.current;
    const seq = ++carregarSeqRef.current;
    setCarregando(true);
    setErro('');
    setAviso('');
    try {
      const headers = await resolverHeaders();
      if (!vivoRef.current || contextoSeqRef.current !== ctx || carregarSeqRef.current !== seq) return;
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(aplicacaoId)}`, {
        headers,
      });
      if (!vivoRef.current || contextoSeqRef.current !== ctx || carregarSeqRef.current !== seq) return;
      const json = await res.json().catch(() => ({}));
      if (!vivoRef.current || contextoSeqRef.current !== ctx || carregarSeqRef.current !== seq) return;
      if (!res.ok) throw new Error(json.message || 'Erro ao carregar acompanhamento.');
      setDados(json);
      setTabelaSeq(n => n + 1);
      setAviso('Lista atualizada.');
    } catch (e) {
      if (vivoRef.current && contextoSeqRef.current === ctx && carregarSeqRef.current === seq) {
        setDados(null);
        setDetalhe(null);
        setErro(e?.message || 'Não foi possível carregar.');
      }
    } finally {
      if (vivoRef.current && contextoSeqRef.current === ctx && carregarSeqRef.current === seq) {
        setCarregando(false);
      }
    }
  }, [aplicacaoId, resolverHeaders]);

  useEffect(() => {
    let ativo = true;
    const ctx = ++contextoSeqRef.current;
    const seq = ++carregarSeqRef.current;
    mutacaoSeqRef.current += 1;
    resolverHeaders()
      .then((headers) => {
        if (!ativo || !vivoRef.current || contextoSeqRef.current !== ctx || carregarSeqRef.current !== seq) return null;
        return fetch(`/api/formularios/aplicacoes/${encodeURIComponent(aplicacaoId)}`, {
          headers,
        }).then(async (res) => {
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json.message || 'Erro ao carregar acompanhamento.');
          return json;
        });
      })
      .then((json) => {
        if (ativo && vivoRef.current && contextoSeqRef.current === ctx && carregarSeqRef.current === seq && json) {
          setDados(json);
      setTabelaSeq(n => n + 1);
        }
      })
      .catch((e) => {
        if (ativo && vivoRef.current && contextoSeqRef.current === ctx && carregarSeqRef.current === seq) {
          setDados(null);
          setDetalhe(null);
          setErro(e?.message || 'Não foi possível carregar.');
        }
      })
      .finally(() => {
        if (ativo && vivoRef.current && contextoSeqRef.current === ctx && carregarSeqRef.current === seq) {
          setCarregando(false);
        }
      });
    return () => {
      ativo = false;
    };
  }, [aplicacaoId, contaUid, resolverHeaders]);

  const abrirResposta = async (destId) => {
    if (ocupado) return;
    const ctx = contextoSeqRef.current;
    const mut = ++mutacaoSeqRef.current;
    const leitura = ++detalheSeqRef.current;
    setOcupado(true);
    setAbrindoResposta(true);
    setDetalhe(null);
    setErro('');
    setAviso('');
    try {
      const headers = await resolverHeaders();
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const res = await fetch(
        `/api/formularios/aplicacoes/${encodeURIComponent(aplicacaoId)}/respostas?destId=${encodeURIComponent(destId)}`,
        { headers }
      );
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const json = await res.json().catch(() => ({}));
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      if (!res.ok) throw new Error(json.message || 'Não foi possível abrir a resposta.');
      if (!json.respostas?.[0]) throw new Error('Resposta não encontrada. Atualize a lista e tente novamente.');
      if (!dados?.versao) throw new Error('Versão do formulário indisponível. Atualize a lista e tente novamente.');
      if (detalheSeqRef.current !== leitura) return;
      setDetalhe(json.respostas[0]);
    } catch (e) {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut && detalheSeqRef.current === leitura) {
        setErro(e?.message || 'Erro ao ler resposta.');
      }
    } finally {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut) {
        setOcupado(false);
        setAbrindoResposta(false);
      }
    }
  };

  const encerrar = async () => {
    if (ocupado || !dados) return;
    const ctx = contextoSeqRef.current;
    const mut = ++mutacaoSeqRef.current;
    setOcupado(true);
    setErro('');
    try {
      const headers = await resolverHeaders();
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(aplicacaoId)}/encerrar`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedRevision: dados.aplicacao.revisao,
          requestId: crypto.randomUUID(),
        }),
      });
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const json = await res.json().catch(() => ({}));
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      if (!res.ok) throw new Error(json.message || 'Não foi possível encerrar.');
      await carregar();
    } catch (e) {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut) {
        setErro(e?.message || 'Erro ao encerrar.');
      }
    } finally {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut) {
        setOcupado(false);
      }
    }
  };

  const revogar = async (destId) => {
    if (ocupado || !dados) return;
    const ctx = contextoSeqRef.current;
    const mut = ++mutacaoSeqRef.current;
    setOcupado(true);
    setErro('');
    try {
      const headers = await resolverHeaders();
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(aplicacaoId)}/revogar`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destId,
          motivo: 'Removido pelo professor',
          expectedRevision: dados.aplicacao.revisao,
          requestId: crypto.randomUUID(),
        }),
      });
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const json = await res.json().catch(() => ({}));
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      if (!res.ok) throw new Error(json.message || 'Não foi possível revogar.');
      await carregar();
    } catch (e) {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut) {
        setErro(e?.message || 'Erro ao revogar.');
      }
    } finally {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut) {
        setOcupado(false);
      }
    }
  };

  const excluir = async () => {
    if (ocupado || !dados) return;
    if (
      typeof window !== 'undefined' &&
      typeof window.confirm === 'function' &&
      !window.confirm(
        'Excluir esta aplicação sem respostas? Ela será removida da Central e do Portal do Aluno.'
      )
    ) {
      return;
    }
    const ctx = contextoSeqRef.current;
    const mut = ++mutacaoSeqRef.current;
    setOcupado(true);
    setErro('');
    setAviso('');
    try {
      const headers = await resolverHeaders();
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(aplicacaoId)}`, {
        method: 'DELETE',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedRevision: dados.aplicacao.revisao,
        }),
      });
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      const json = await res.json().catch(() => ({}));
      if (!vivoRef.current || contextoSeqRef.current !== ctx || mutacaoSeqRef.current !== mut) return;
      if (!res.ok) throw new Error(json.message || 'Não foi possível excluir a aplicação.');
      setDados(null);
      setDetalhe(null);
      setExcluida(true);
      setAviso('Aplicação excluída e removida do Portal do Aluno.');
    } catch (e) {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut) {
        setErro(e?.message || 'Erro ao excluir.');
      }
    } finally {
      if (vivoRef.current && contextoSeqRef.current === ctx && mutacaoSeqRef.current === mut) {
        setOcupado(false);
      }
    }
  };

  if (carregando && !dados && !excluida) return <p className="p-6 text-sm font-bold">Carregando...</p>;

  if (excluida) {
    return (
      <main className="mx-auto w-full min-w-0 max-w-5xl space-y-4 p-4 sm:p-8">
        <p role="status" className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-bold text-green-900">
          {aviso || 'Aplicação excluída e removida do Portal do Aluno.'}
        </p>
        <Link
          href="/avaliacoes"
          className="inline-flex min-h-11 items-center rounded-xl bg-[#6315D9] px-5 py-2 text-sm font-black text-white"
        >
          ← Voltar à Central
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl space-y-6 break-words p-4 sm:p-8">
      <ConsultaEnviosConcluida conta={contaEnvios} recurso={{tipo:'formulario',id:aplicacaoId}} pronto={Boolean(dados) && !carregando && !erro} obterHeaders={resolverHeaders} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/avaliacoes" className="text-xs font-bold text-[#6315D9] underline">
          ← Voltar à Central
        </Link>
        <div className="flex gap-2">
          <button type="button" onClick={carregar} disabled={carregando} className="min-h-11 rounded-xl border border-[#E2D9F7] bg-white px-4 py-2 text-xs font-bold">
            {carregando ? 'Atualizando lista…' : 'Atualizar lista'}
          </button>
          {(dados?.aplicacao?.estadoEfetivo === 'aberta' || dados?.aplicacao?.reaberturaAtiva) && (
            <button type="button" onClick={encerrar} disabled={ocupado} className="min-h-11 rounded-xl bg-red-700 px-4 py-2 text-xs font-bold text-white">
              Encerrar aplicação
            </button>
          )}
          {dados && (dados.contagens?.recebidos || 0) === 0 && (
            <button
              type="button"
              onClick={excluir}
              disabled={ocupado}
              className="min-h-11 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 disabled:opacity-50"
            >
              Excluir aplicação
            </button>
          )}
        </div>
      </div>

      {(abrindoResposta || aviso) && <p role="status" className="rounded-xl bg-[#F3EDFF] p-3 text-sm font-bold text-[#25104A]">{abrindoResposta ? 'Carregando resposta…' : aviso}</p>}
      {erro && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-900">{erro}</p>}

      {dados && (
        <>
          <section className="rounded-3xl border border-[#E2D9F7] bg-white p-5">
            <h1 className="text-2xl font-black text-[#25104A]">{dados.aplicacao.titulo}</h1>
            <p className="mt-1 text-xs text-[#5B4B86]">
              {dados.aplicacao.turmaNome} · Estado: {dados.aplicacao.estadoEfetivo} {dados.aplicacao.reaberturaAtiva ? `· Reaberta para pendentes até ${new Date(dados.aplicacao.reaberturaAteEmMs).toLocaleString('pt-BR')}` : ''} · Total histórico: {dados.contagens.totalHistorico} · Ativos: {dados.contagens.ativos}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-green-50 p-3">
                <p className="text-2xl font-black text-green-900">{dados.contagens.recebidos}</p>
                <p className="text-xs font-bold text-green-800">Recebidos</p>
              </div>
              <div className="rounded-2xl bg-[#F3EDFF] p-3">
                <p className="text-2xl font-black text-[#6315D9]">{dados.contagens.pendentes}</p>
                <p className="text-xs font-bold text-[#25104A]">Pendentes</p>
              </div>
              <div className="rounded-2xl bg-slate-100 p-3">
                <p className="text-2xl font-black text-slate-800">{dados.contagens.indisponiveis}</p>
                <p className="text-xs font-bold text-slate-700">Indisponíveis / Revogados</p>
              </div>
            </div>
          </section>

          <ReabrirFormularioPendentes key={`reabrir::${chaveAtual}::${dados.aplicacao.revisao}`} dados={dados} obterHeaders={resolverHeaders} ocupado={ocupado || carregando} onReabrir={async () => {
            const contexto = contextoSeqRef.current;
            await carregar();
            if (vivoRef.current && contextoSeqRef.current === contexto) setAviso('Reabertura registrada para os pendentes selecionados. Respostas e notas preservadas.');
          }} />
          <ConfiguracaoNota key={`${chaveAtual}::${dados.aplicacao.revisao}`} aplicacao={dados.aplicacao} versao={dados.versao} obterHeaders={resolverHeaders} onSalvar={aplicacao => {
            detalheSeqRef.current += 1;
            setDados(atual => ({ ...atual, aplicacao: { ...atual.aplicacao, ...aplicacao } }));
            setDetalhe(null);
            setTabelaSeq(n => n + 1);
            setAviso('Cálculo de nota salvo. Abra a resposta para consultar o resultado.');
          }} />
          <TabelaNotas key={`${chaveAtual}::${dados.aplicacao.revisao}::${tabelaSeq}`} dados={dados} obterHeaders={resolverHeaders} onAbrir={abrirResposta} onRevogar={revogar} ocupado={ocupado || carregando} />
          <EnvioNotasDiario key={`envio::${chaveAtual}::${dados.aplicacao.revisao}::${tabelaSeq}`} aplicacao={dados.aplicacao} contaUid={contaUid} recebidos={dados.contagens.recebidos} obterHeaders={resolverHeaders} />

          {detalhe && dados.versao && (
            <section ref={detalheRef} role="region" aria-labelledby="titulo-resposta" tabIndex={-1} className="min-w-0 scroll-mt-4 space-y-3 rounded-3xl border-2 border-[#6315D9] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 id="titulo-resposta" className="text-lg font-black text-[#25104A]">Resposta de {detalhe.alunoNome || detalhe.alunoId}</h2>
                <button type="button" onClick={() => setDetalhe(null)} className="text-xs font-bold underline">Fechar</button>
              </div>
              <ResultadoNota nota={detalhe.notaCalculada} />
              <RendererFormulario formulario={dados.versao} respostas={detalhe.respostas || {}} readOnly />
            </section>
          )}
        </>
      )}
    </main>
  );
}
