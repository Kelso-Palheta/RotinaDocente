'use client';
import { useEffect, useState } from 'react';
import { listarAcessosAlunos } from '@/infraestrutura/alunos/registroCliente';

export function useAcessosPrivados(uid, turmaId, alunos) {
  const [estado, setEstado] = useState(null);
  useEffect(() => {
    let ativo = true;
    if (!uid || !turmaId) return () => { ativo = false; };
    listarAcessosAlunos(uid, turmaId).then(({ logins }) => {
      if (!ativo) return;
      const mapa = Object.create(null);
      for (const item of logins || []) {
        if (!mapa[item.nome]) mapa[item.nome] = [];
        mapa[item.nome].push(item.login);
      }
      setEstado({ uid, turmaId, mapa });
    }).catch(() => {
      if (ativo) setEstado({ uid, turmaId, mapa: {} });
    });
    return () => { ativo = false; };
  }, [uid, turmaId, alunos]);
  return estado?.uid === uid && estado?.turmaId === turmaId ? estado.mapa : {};
}
