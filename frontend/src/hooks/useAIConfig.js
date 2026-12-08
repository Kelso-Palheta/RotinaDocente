"use client";
import {cabecalhosConfiguracaoIA} from '@/dominio/ai/cabecalhosConfiguracaoIA';
import {useState, useEffect, useCallback, useRef, useLayoutEffect} from 'react';
import {useOptionalAuth} from '@/lib/auth-context';
import {obterContaAtualIA} from '@/infraestrutura/ai/sessaoClienteIA';
import {obterVersaoSessaoIA} from '@/infraestrutura/ai/epocaSessaoIA';
import {AIConfigService} from '@/aplicacao/ai/AIConfigService';
const service = new AIConfigService();
const EVENT_NAME = 'rotina_docente_ai_config_changed';

export function useAIConfig() {
  const {user} = useOptionalAuth();
  const uid = user?.uid ? `${user.isDjango?'django':'firebase'}:${user.uid}` : null;
  const versaoSessao = obterVersaoSessaoIA();
  const ativo = useRef(uid);
  useLayoutEffect(()=>{ativo.current=uid;return()=>{ativo.current=null;};},[uid]);
  const [estado, setEstado] = useState(() => ({uid, config: uid ? service.repository.carregarLocal(uid) : null}));
  const config = estado.uid === uid ? estado.config : null;
  useEffect(() => {
    const atualizar = () => setEstado({uid, config: uid ? service.repository.carregarLocal(uid) : null});
    atualizar();
    window.addEventListener('storage', atualizar);
    window.addEventListener(EVENT_NAME, atualizar);
    return () => {
      window.removeEventListener('storage', atualizar);
      window.removeEventListener(EVENT_NAME, atualizar);
    };
  }, [uid]);
  const conferir = useCallback(() => {
    if (!uid || ativo.current !== uid || obterContaAtualIA() !== uid || obterVersaoSessaoIA() !== versaoSessao) throw Error('Entre com sua conta docente para conectar a IA.');
  }, [uid,versaoSessao]);
  const salvar = async dados => {
    conferir(); const nova = await service.salvarConfiguracao(uid, dados);
    if (ativo.current !== uid || obterContaAtualIA() !== uid) { service.repository.limparLocal(uid); return null; }
    setEstado({uid, config:nova}); window.dispatchEvent(new Event(EVENT_NAME)); return nova;
  };
  const remover = async (opcoes={}) => {
    conferir();
    const version=opcoes.versaoEsperada ?? (config?.mode==='cofre'?config.version:undefined);
    try { if(version!==undefined)await service.removerConfiguracao(uid,{versaoEsperada:version});else await service.removerConfiguracao(uid); }
    finally {
      if (ativo.current === uid) setEstado({uid, config:service.repository.carregarLocal(uid)});
      window.dispatchEvent(new Event(EVENT_NAME));
    }
  };
  const consultarCofre=useCallback(async()=>{conferir();return service.consultarChaveSalva(uid);},[uid,conferir]);
  const esquecerCofre=useCallback(async version=>{
    conferir();
    try{await service.esquecerChaveSalva(uid,version);}
    finally{if(ativo.current===uid)setEstado({uid,config:service.repository.carregarLocal(uid)});window.dispatchEvent(new Event(EVENT_NAME));}
  },[uid,conferir]);
  const testar = async dados => { conferir(); return service.testarConexao(dados, { contaEsperada: uid }); };
  const getAIHeaders = useCallback(() => {
    if (!uid || ativo.current !== uid || obterContaAtualIA() !== uid || obterVersaoSessaoIA() !== versaoSessao) return {};
    const atual = service.repository.carregarLocal(uid);
    if (!atual?.isValid()) return {};
    return cabecalhosConfiguracaoIA(atual);
  }, [uid,versaoSessao]);
  const recarregar = useCallback(async () => {
    if (ativo.current === uid) setEstado({uid, config:uid ? service.repository.carregarLocal(uid) : null});
  }, [uid]);
  return {contaId:uid, config, temChave:Boolean(config?.isValid()), provider:config?.provider || null, maskedKey:config?.getMaskedKey() || '', model:config?.model || null, loading:false, salvar, remover, consultarCofre, esquecerCofre, testar, getAIHeaders, recarregar};
}
