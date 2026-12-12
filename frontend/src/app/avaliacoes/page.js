'use client';
import React, { useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { CentralAvaliacoes } from '@/components/formularios/CentralAvaliacoes';
import { obterHeadersDocente } from '@/components/formularios/authDocenteCliente';

export default function PaginaAvaliacoes() {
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
      <main className="min-h-screen p-8">
        <h1 className="text-3xl font-black">Central de Avaliações</h1>
        <p className="my-4">Entre com sua conta de professor.</p>
        <Link href="/" className="underline">Voltar para entrar</Link>
      </main>
    );
  }

  return <CentralAvaliacoes contaEnvios={`${user.isDjango?'django':'firebase'}:${uid}`} key={uid} obterToken={obterToken} obterHeaders={obterHeaders} />;
}
