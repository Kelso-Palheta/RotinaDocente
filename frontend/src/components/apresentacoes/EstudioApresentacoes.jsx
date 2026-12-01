'use client';
import React,{useCallback} from 'react';
import Link from 'next/link';
import {useAuth} from '@/lib/auth-context';
import {auth} from '@/lib/firebase';
import {EstudioApresentacoesConteudo} from './EstudioApresentacoesConteudo';
export function EstudioApresentacoes(){
 const {user,loading}=useAuth(),uid=user?.uid;
 const obterToken=useCallback(async()=>{if(!uid||auth?.currentUser?.uid!==uid)throw Error('Entre novamente com sua conta docente.');return auth.currentUser.getIdToken();},[uid]);
 if(loading)return <p role="status" className="p-8">Verificando acesso docente...</p>;
 if(!uid||user.isDjango||auth?.currentUser?.uid!==uid)return <main className="arte-pagina min-h-screen p-8"><h1 className="text-3xl font-black">Estúdio de Apresentações</h1><p className="my-4">Entre com sua conta de professor.</p><Link href="/">Voltar para entrar</Link></main>;
 return <EstudioApresentacoesConteudo key={uid} uid={uid} obterToken={obterToken}/>;
}
