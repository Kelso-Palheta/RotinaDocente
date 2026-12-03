'use client';
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PaginaNovaAvaliacao() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/avaliacoes');
  }, [router]);
  return <p className="p-8 text-sm font-bold">Redirecionando para a Central de Avaliações...</p>;
}
