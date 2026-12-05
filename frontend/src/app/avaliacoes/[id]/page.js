'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { EditorFormulario } from '@/components/formularios/EditorFormulario';
import { PublicarFormulario } from '@/components/formularios/PublicarFormulario';
import { obterHeadersDocente } from '@/components/formularios/authDocenteCliente';

export default function PaginaEditarAvaliacao() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const { user, loading } = useAuth();
  const uid = user?.uid;

  const contextoAtual = `${uid || ''}::${id || ''}`;
  const [prevContexto, setPrevContexto] = useState(contextoAtual);
  const [formulario, setFormulario] = useState(null);
  const [turmas, setTurmas] = useState([]);
  const [aplicacoesFormulario, setAplicacoesFormulario] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(Boolean(uid && id));
  const [alteracoesNaoSalvas, setAlteracoesNaoSalvas] = useState(false);
  const contextoRef = useRef(contextoAtual);
  const vivoRef = useRef(true);

  if (contextoAtual !== prevContexto) {
    setPrevContexto(contextoAtual);
    setFormulario(null);
    setTurmas([]);
    setAplicacoesFormulario([]);
    setErro('');
    setCarregando(Boolean(uid && id));
    setAlteracoesNaoSalvas(false);
  }

  useEffect(() => {
    vivoRef.current = true;
    return () => {
      vivoRef.current = false;
    };
  }, []);

  useEffect(() => {
    contextoRef.current = contextoAtual;
  }, [contextoAtual]);

  const contextoValido = useCallback(
    (chaveInicial) => vivoRef.current && contextoRef.current === chaveInicial,
    []
  );

  const obterHeaders = useCallback(() => obterHeadersDocente(user), [user]);

  useEffect(() => {
    if (!uid || !id) return;
    let ativo = true;
    const chaveInicial = `${uid}::${id}`;
    contextoRef.current = chaveInicial;
    const aindaValido = () => ativo && contextoValido(chaveInicial);
    obterHeaders()
      .then(async (headers) => {
        if (!aindaValido()) return null;
        const [rForm, rTurmas, rAps] = await Promise.all([
          fetch(`/api/formularios/${encodeURIComponent(id)}`, { headers }),
          fetch('/api/formularios/turmas', { headers }),
          fetch('/api/formularios/aplicacoes?limite=50', { headers }).catch(() => null),
        ]);
        if (!aindaValido()) return null;
        const jForm = await rForm.json().catch(() => ({}));
        if (!aindaValido()) return null;
        if (!rForm.ok) throw new Error(jForm.message || 'Erro ao carregar formulário.');
        const jTurmas = await rTurmas.json().catch(() => ({ turmas: [] }));
        if (!aindaValido()) return null;

        let aplicacoesDoForm = [];
        if (rAps?.ok) {
          const jAps = await rAps.json().catch(() => ({}));
          if (!aindaValido()) return null;
          if (Array.isArray(jAps?.aplicacoes)) {
            aplicacoesDoForm.push(...jAps.aplicacoes.filter((a) => a?.formId === id));
            let cursor = jAps.proximoCursor || null;
            let paginas = 1;
            while (cursor && paginas < 5 && aindaValido()) {
              const rMais = await fetch(
                `/api/formularios/aplicacoes?limite=50&cursor=${encodeURIComponent(cursor)}`,
                { headers }
              ).catch(() => null);
              if (!aindaValido() || !rMais?.ok) break;
              const jMais = await rMais.json().catch(() => ({}));
              if (!aindaValido() || !Array.isArray(jMais?.aplicacoes)) break;
              aplicacoesDoForm.push(...jMais.aplicacoes.filter((a) => a?.formId === id));
              cursor = jMais.proximoCursor || null;
              paginas += 1;
            }
          }
        }

        return [jForm.formulario, jTurmas.turmas || [], aplicacoesDoForm];
      })
      .then((res) => {
        if (!aindaValido() || !res) return;
        const [form, ts, aps] = res;
        setFormulario(form);
        setTurmas(ts);
        setAplicacoesFormulario(aps);
      })
      .catch((e) => {
        if (aindaValido()) {
          setFormulario(null);
          setTurmas([]);
          setAplicacoesFormulario([]);
          setErro(e?.message || 'Erro ao carregar.');
        }
      })
      .finally(() => {
        if (aindaValido()) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [uid, id, obterHeaders, contextoValido]);

  const salvar = async (formAtualizado) => {
    const chaveInicial = contextoRef.current;
    const headers = await obterHeaders();
    if (!contextoValido(chaveInicial)) throw new Error('Conta ou formulário alterado durante o salvamento.');
    const res = await fetch(`/api/formularios/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expectedRevision: formAtualizado.revisao || 1,
        formulario: formAtualizado,
      }),
    });
    if (!contextoValido(chaveInicial)) throw new Error('Conta ou formulário alterado durante o salvamento.');
    const json = await res.json().catch(() => ({}));
    if (!contextoValido(chaveInicial)) throw new Error('Conta ou formulário alterado durante o salvamento.');
    if (!res.ok) throw new Error(json.message || 'Erro ao salvar.');
    setFormulario(json.formulario);
    return json.formulario;
  };

  const carregarDestinatariosAplicacao = useCallback(
    async (aplicacaoId) => {
      const chaveInicial = contextoRef.current;
      const headers = await obterHeaders();
      if (!contextoValido(chaveInicial)) return [];
      const res = await fetch(`/api/formularios/aplicacoes/${encodeURIComponent(aplicacaoId)}`, {
        headers,
      });
      if (!contextoValido(chaveInicial)) return [];
      const json = await res.json().catch(() => ({}));
      if (!contextoValido(chaveInicial)) return [];
      if (!res.ok) throw new Error(json.message || 'Não foi possível carregar destinatários da aplicação.');
      return (json.destinatarios || []).filter((d) => !d.revogado).map((d) => d.alunoId);
    },
    [obterHeaders, contextoValido]
  );

  const publicar = async (payload) => {
    if (alteracoesNaoSalvas) {
      throw new Error('Salve as alterações do formulário antes de publicar a versão imutável.');
    }
    const chaveInicial = contextoRef.current;
    const headers = await obterHeaders();
    if (!contextoValido(chaveInicial)) throw new Error('Conta ou formulário alterado antes de publicar.');
    const res = await fetch(`/api/formularios/${encodeURIComponent(id)}/publicar`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!contextoValido(chaveInicial)) throw new Error('Conta ou formulário alterado durante a publicação.');
    const json = await res.json().catch(() => ({}));
    if (!contextoValido(chaveInicial)) throw new Error('Conta ou formulário alterado durante a publicação.');
    if (!res.ok) throw new Error(json.message || 'Erro ao publicar.');
    if (json?.aplicacao?.id) {
      setAplicacoesFormulario((prev) => [
        { ...json.aplicacao, estadoEfetivo: json.aplicacao.estadoEfetivo || 'aberta' },
        ...prev.filter((a) => a.id !== json.aplicacao.id),
      ]);
    }
    return json;
  };

  const voltarCentral = (e) => {
    if (
      alteracoesNaoSalvas &&
      typeof window !== 'undefined' &&
      typeof window.confirm === 'function' &&
      !window.confirm('Há alterações não salvas no formulário. Deseja sair sem salvar?')
    ) {
      e.preventDefault();
      return;
    }
    if (e?.preventDefault) {
      e.preventDefault();
      router.push('/avaliacoes');
    }
  };

  if (loading || carregando) return <p role="status" className="p-8">Carregando formulário...</p>;
  if (!uid) {
    return (
      <main className="p-8">
        <p>Entre com sua conta docente.</p>
        <Link href="/" className="underline">Voltar</Link>
      </main>
    );
  }
  if (erro && !formulario) return <p role="alert" className="p-8 text-red-700">{erro}</p>;
  if (!formulario) return null;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <Link href="/avaliacoes" onClick={voltarCentral} className="text-xs font-bold text-[#6315D9] underline">
        ← Voltar à Central
      </Link>
      <EditorFormulario
        key={`${uid}::${formulario.id}`}
        formularioInicial={formulario}
        uid={uid}
        onSalvar={salvar}
        onSujoChange={(sujo) => {
          if (vivoRef.current && contextoRef.current === contextoAtual) {
            setAlteracoesNaoSalvas(sujo);
          }
        }}
      />
      <PublicarFormulario
        key={`pub::${uid}::${formulario.id}`}
        formId={formulario.id}
        revisao={formulario.revisao || 1}
        tituloPadrao={formulario.titulo}
        turmas={turmas}
        aplicacoesExistentes={aplicacoesFormulario}
        onCarregarDestinatariosAplicacao={carregarDestinatariosAplicacao}
        temAlteracoesNaoSalvas={alteracoesNaoSalvas}
        onPublicar={publicar}
      />
    </main>
  );
}
