'use client';
import React, { useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { AcompanhamentoAplicacao } from '@/components/formularios/AcompanhamentoAplicacao';
import { obterHeadersDocente } from '@/components/formularios/authDocenteCliente';

export default function PaginaAcompanhamentoAplicacao() {
  const params = useParams();
  const id = params?.id;
  const { user, loading } = useAuth();
  const uid = user?.uid;

  const obterToken = useCallback(async () => {
    const h = await obterHeadersDocente(user);
    return h.Authorization.replace(/^Bearer\s+/i, '');
  }, [user]);

  const obterHeaders = useCallback(() => obterHeadersDocente(user), [user]);

  if (loading) return <p role="status" className="p-8">Verificando acesso docente...</p>;
  if (!uid) {
    return (
      <main className="p-8">
        <p>Entre com sua conta de professor.</p>
        <Link href="/" className="underline">Voltar</Link>
      </main>
    );
  }

  return (
    <AcompanhamentoAplicacao
      contaEnvios={`${user.isDjango?'django':'firebase'}:${uid}`}
      key={`${uid}::${id}`}
      aplicacaoId={id}
      contaUid={uid}
      obterToken={obterToken}
      obterHeaders={obterHeaders}
    />
  );
}
