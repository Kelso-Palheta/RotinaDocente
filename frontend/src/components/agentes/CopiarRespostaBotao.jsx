'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy } from 'lucide-react';

const MENSAGEM_ERRO = 'Não foi possível copiar. Selecione o texto manualmente.';
const MENSAGEM_SESSAO_OBSOLETA =
  'A sessão docente mudou. Recarregue o contexto antes de copiar.';

/**
 * Copia somente o conteúdo da resposta em que o botão está inserido, validando
 * antes do clipboard que a instância proprietária segue ativa.
 * O estado é local para que confirmação e erro não vazem para outras mensagens.
 */
export default function CopiarRespostaBotao({
  conteudo,
  validarSessaoAtiva = () => true,
}) {
  const [status, setStatus] = useState(null);
  const montadoRef = useRef(true);
  const operacaoRef = useRef(0);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      operacaoRef.current += 1;
    };
  }, []);

  const copiar = async () => {
    const opId = ++operacaoRef.current;
    setStatus(null);

    if (typeof validarSessaoAtiva === 'function' && !validarSessaoAtiva()) {
      setStatus('sessao_obsoleta');
      return;
    }

    if (typeof conteudo !== 'string' || conteudo.length === 0) {
      setStatus('erro');
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== 'function'
    ) {
      setStatus('erro');
      return;
    }

    try {
      await navigator.clipboard.writeText(conteudo);
      if (!montadoRef.current || operacaoRef.current !== opId) return;
      if (typeof validarSessaoAtiva === 'function' && !validarSessaoAtiva()) {
        setStatus(null);
        return;
      }
      setStatus('sucesso');
    } catch {
      if (!montadoRef.current || operacaoRef.current !== opId) return;
      if (typeof validarSessaoAtiva === 'function' && !validarSessaoAtiva()) {
        setStatus(null);
        return;
      }
      setStatus('erro');
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.25rem 0.5rem',
        marginTop: '0.25rem',
        minWidth: 0,
        maxWidth: '100%',
      }}
    >
      <button
        type="button"
        onClick={copiar}
        aria-label="Copiar resposta"
        title="Copiar resposta"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.25rem',
          flexShrink: 0,
          padding: '0.125rem 0.375rem',
          border: 'none',
          borderRadius: '0.375rem',
          background: 'transparent',
          color: 'var(--gray)',
          fontFamily: 'var(--font-body)',
          fontSize: '0.7rem',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'color 0.2s ease, background 0.2s ease',
        }}
        onMouseEnter={(evento) => {
          evento.currentTarget.style.color = 'var(--navy)';
          evento.currentTarget.style.background = 'rgba(37, 16, 74, 0.06)';
        }}
        onMouseLeave={(evento) => {
          evento.currentTarget.style.color = 'var(--gray)';
          evento.currentTarget.style.background = 'transparent';
        }}
      >
        <Copy size={12} aria-hidden="true" />
        Copiar
      </button>

      {status === 'sucesso' && (
        <span
          role="status"
          aria-live="polite"
          style={{
            minWidth: 0,
            color: '#5411B8',
            fontSize: '0.7rem',
            fontWeight: 600,
            overflowWrap: 'anywhere',
          }}
        >
          Resposta copiada
        </span>
      )}

      {(status === 'erro' || status === 'sessao_obsoleta') && (
        <span
          role="alert"
          style={{
            minWidth: 0,
            color: '#5411B8',
            fontSize: '0.7rem',
            fontWeight: 600,
            lineHeight: 1.4,
            overflowWrap: 'anywhere',
          }}
        >
          {status === 'sessao_obsoleta' ? MENSAGEM_SESSAO_OBSOLETA : MENSAGEM_ERRO}
        </span>
      )}
    </div>
  );
}
