'use client';
import {possuiCredencialIA} from '@/dominio/ai/cabecalhosConfiguracaoIA';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {
  criarContextoAssistencia,
  validarSugestao,
  aplicarSugestao,
  listarDestinosAssistencia,
  obterDestinosVazios
} from '@/dominio/assistencia-ia/piloto';

async function carregarCredenciais() {
  const [{getClientAIHeaders},{obterContaAtualIA}] = await Promise.all([
    import('@/utils/aiHeaders'),
    import('@/infraestrutura/ai/sessaoClienteIA')
  ]);
  return {headers:getClientAIHeaders(),contaId:obterContaAtualIA(),contaAtual:obterContaAtualIA};
}

/** Uma sugestão por ação; preview não persiste e não altera campos manualmente editados. */
export function AssistenciaPlano({
  plano,
  onAplicar,
  obterToken,
  disabled=false,
  requisitar=globalThis.fetch,
  obterCredenciais=carregarCredenciais
}) {
  const [campo,setCampo]=useState('objetivo'),[etapaId,setEtapaId]=useState('');
  const [revisado,setRevisado]=useState(false),[ocupado,setOcupado]=useState(false),[proposta,setProposta]=useState(null),[erro,setErro]=useState(''),[aviso,setAviso]=useState('');
  const [travas,setTravas]=useState({});
  const [confirmarSubstituicao,setConfirmarSubstituicao]=useState(false);
  const [modoVazios,setModoVazios]=useState(false);
  const [revisadoVazios,setRevisadoVazios]=useState(false);
  const [selecionadosVazios,setSelecionadosVazios]=useState([]);
  const [filaPropostas,setFilaPropostas]=useState([]);
  const [ultimoPlanoAplicado,setUltimoPlanoAplicado]=useState(null);

  const pedido=useRef(null),geracao=useRef(0),atual=useRef({plano});
  useLayoutEffect(()=>{atual.current={plano};},[plano]);
  const foco=useRef(null);
  const [contextoAnterior,setContextoAnterior]=useState({plano,campo,etapaId});

  // Descarta fila e proposta caso a conta ativa mude
  if(filaPropostas.length>0&&filaPropostas.some(item=>typeof item.contaAtual==='function'&&item.contaAtual()!==item.contaId)){
    setFilaPropostas([]);
    setAviso('');
  }
  if(proposta&&typeof proposta.contaAtual==='function'&&proposta.contaAtual()!==proposta.contaId){
    setProposta(null);
    setAviso('');
  }

  if(contextoAnterior.plano!==plano||contextoAnterior.campo!==campo||contextoAnterior.etapaId!==etapaId){
    if(plano===ultimoPlanoAplicado&&contextoAnterior.campo===campo&&contextoAnterior.etapaId===etapaId){
      setContextoAnterior(prev=>({ ...prev, plano }));
    } else {
      setContextoAnterior({plano,campo,etapaId});
      setProposta(null);
      setFilaPropostas([]);
      setOcupado(false);
      setRevisado(false);
      setRevisadoVazios(false);
      setConfirmarSubstituicao(false);
      setErro('');
      setAviso('');
    }
  }
  useEffect(()=>()=>{pedido.current?.abort();},[plano,campo,etapaId]);

  let destinos=[];
  try {destinos=listarDestinosAssistencia(plano,{travas});}catch{}
  const vazios=destinos.filter(d=>d.vazio&&!d.travado);
  const elegiveis=vazios.filter(v=>selecionadosVazios.includes(v.id));

  const chaveTravaAtual=campo==='orientacao'?(etapaId?`orientacao_${etapaId}`:''):campo;
  const campoTravado=Boolean(chaveTravaAtual&&travas[chaveTravaAtual]);

  let contexto=null;
  try {contexto=criarContextoAssistencia(plano,campo,etapaId);}catch{}

  const verificarTravaProposta=(prop)=>{
    if(!prop?.contexto)return false;
    const {campo:cCampo,etapaId:cEtapaId}=prop.contexto;
    const chave=cCampo==='orientacao'?(cEtapaId?(travas[`orientacao_${cEtapaId}`]||travas[cEtapaId]):false):travas[cCampo];
    return Boolean(chave);
  };

  const alternarTravaAtual=()=>{
    if(!chaveTravaAtual)return;
    setTravas(prev=>({ ...prev,[chaveTravaAtual]:!prev[chaveTravaAtual] }));
    setAviso('');
  };

  const sugerir=async()=>{
    if(ocupado||disabled||!contexto||!revisado||campoTravado)return;
    const numero=++geracao.current,origem=plano,c=new AbortController();pedido.current=c;
    setOcupado(true);setErro('');setAviso('');setProposta(null);setConfirmarSubstituicao(false);
    const vigente=()=>!c.signal.aborted&&numero===geracao.current&&atual.current.plano===origem;
    try {
      const credenciais=await obterCredenciais();if(!vigente())return;
      const {headers,contaId,contaAtual}=credenciais;
      if(!contaId||!possuiCredencialIA(headers))throw Error('Reconecte sua chave na sessão docente, em Gerenciar IA no início.');
      const sessaoVigente=()=>vigente()&&contaAtual()===contaId;
      const token=await obterToken();if(!sessaoVigente())return;
      const response=await requisitar('/api/assistencia-ia',{
        method:'POST',
        headers:{'Content-Type':'application/json',authorization:`Bearer ${token}`,...headers},
        body:JSON.stringify({contexto,revisado:true}),
        signal:c.signal
      });
      const result=await response.json();if(!sessaoVigente())return;
      if(!response.ok)throw Error(result.message||'Não foi possível obter a sugestão.');
      const validada=validarSugestao({texto:result.sugestao?.texto},contexto);
      aplicarSugestao(atual.current.plano,validada,{travas,confirmarSubstituicao:true});
      setConfirmarSubstituicao(false);
      setProposta({...validada,contaId,contaAtual});
    } catch(e) {if(vigente())setErro(e.message||'Não foi possível obter a sugestão.');}
    finally {if(vigente())setOcupado(false);}
  };

  const aplicar=(propParaAplicar=proposta)=>{
    if(disabled||ocupado||!propParaAplicar)return;
    if(verificarTravaProposta(propParaAplicar)){
      setErro('Campo travado contra alterações.');
      return;
    }
    const preenchido=Boolean((propParaAplicar.contexto.atual||'').trim());
    if(preenchido&&!confirmarSubstituicao)return;
    try {
      if(propParaAplicar.contaAtual()!==propParaAplicar.contaId)throw Error('A conta mudou. Gere uma nova sugestão.');
      const novoPlano=aplicarSugestao(atual.current.plano,propParaAplicar,{travas,confirmarSubstituicao:true});
      setUltimoPlanoAplicado(novoPlano);
      onAplicar(novoPlano);
      setProposta(null);
      setRevisado(false);
      setConfirmarSubstituicao(false);
      setAviso('Sugestão aplicada ao rascunho. Revise e salve o planejamento.');
      foco.current?.focus();
    }
    catch(e){setErro(e.message);setProposta(null);}
  };

  const aplicarItemFila=(item)=>{
    if(disabled||ocupado||!item)return;
    if(verificarTravaProposta(item)){
      setErro('Campo travado contra alterações.');
      return;
    }
    try {
      if(item.contaAtual()!==item.contaId)throw Error('A conta mudou. Gere uma nova sugestão.');
      const novoPlano=aplicarSugestao(atual.current.plano,item,{travas,confirmarSubstituicao:true});
      setUltimoPlanoAplicado(novoPlano);

      // Avalia cada item restante da fila contra o novo plano
      const restantes=filaPropostas.filter(x=>x.id!==item.id);
      const validos=[];
      const invalidados=[];
      for(const resto of restantes){
        let ctxResto=null;
        try {
          ctxResto=criarContextoAssistencia(novoPlano,resto.contexto.campo,resto.contexto.etapaId);
        } catch {}
        const contextValido=ctxResto&&JSON.stringify(ctxResto)===JSON.stringify(resto.contexto);
        const travado=verificarTravaProposta(resto);
        if(contextValido&&!travado){
          validos.push(resto);
        } else {
          invalidados.push(resto);
        }
      }

      setFilaPropostas(validos);
      onAplicar(novoPlano);

      if(invalidados.length>0){
        setAviso(`Sugestão para ${item.rotulo} aplicada ao rascunho. ${invalidados.length} proposta(s) dependente(s) foram invalidadas pela alteração e precisam de nova geração.`);
      } else {
        setAviso(`Sugestão para ${item.rotulo} aplicada ao rascunho. Revise e salve o planejamento.`);
      }
      foco.current?.focus();
    }
    catch(e){
      setErro(e.message);
      if(e.message?.includes('contexto mudou')||e.message?.includes('conta mudou')){
        setFilaPropostas(prev=>prev.filter(x=>x.id!==item.id));
      }
    }
  };

  const consultarVazios=async()=>{
    if(ocupado||disabled||!elegiveis.length||!revisadoVazios)return;
    const numero=++geracao.current,origem=plano,c=new AbortController();pedido.current=c;
    setOcupado(true);setErro('');setAviso('');
    const vigente=()=>!c.signal.aborted&&numero===geracao.current&&atual.current.plano===origem;
    try {
      const credenciais=await obterCredenciais();if(!vigente())return;
      const {headers,contaId,contaAtual}=credenciais;
      if(!contaId||!possuiCredencialIA(headers))throw Error('Reconecte sua chave na sessão docente, em Gerenciar IA no início.');
      const sessaoVigente=()=>vigente()&&contaAtual()===contaId;
      const token=await obterToken();if(!sessaoVigente())return;
      for(const alvo of elegiveis){
        if(!sessaoVigente())return;
        const ctxAlvo=criarContextoAssistencia(atual.current.plano,alvo.campo,alvo.etapaId);
        const response=await requisitar('/api/assistencia-ia',{
          method:'POST',
          headers:{'Content-Type':'application/json',authorization:`Bearer ${token}`,...headers},
          body:JSON.stringify({contexto:ctxAlvo,revisado:true}),
          signal:c.signal
        });
        const result=await response.json();if(!sessaoVigente())return;
        if(!response.ok)throw Error(result.message||'Não foi possível obter a sugestão.');
        const validada=validarSugestao({texto:result.sugestao?.texto},ctxAlvo);
        setFilaPropostas(prev=>[...prev,{...validada,id:alvo.id,rotulo:alvo.rotulo,contaId,contaAtual}]);
      }
    } catch(e) {if(vigente())setErro(e.message||'Não foi possível obter as sugestões.');}
    finally {if(vigente())setOcupado(false);}
  };

  const botao='min-h-11 rounded-xl border-2 border-[#E2D9F7] bg-white px-4 py-2 font-bold disabled:opacity-45';
  const destinoPreenchido=Boolean((proposta?.contexto?.atual||'').trim());
  const propostaTravada=verificarTravaProposta(proposta);

  return <section aria-label="Assistência ao planejamento" className="space-y-4 rounded-2xl border-2 border-[#E2D9F7] bg-[#F7F3FF] p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="text-xl font-black">Assistência ao planejamento</h3>
        <p className="text-sm">Escolha um campo, confira o recorte e revise a proposta antes de aplicar. O planejamento continua sob seu controle.</p>
      </div>
      <button
        type="button"
        className={botao}
        disabled={disabled||ocupado}
        onClick={()=>{setModoVazios(m=>!m);setErro('');setAviso('');if(!selecionadosVazios.length)setSelecionadosVazios(vazios.map(v=>v.id));}}
      >
        {modoVazios?'Assistência por campo único':'Preencher campos vazios'}
      </button>
    </div>

    <p className="text-sm text-[#5B4B86]">Nova integração Gemini em preparação; envio bloqueado enquanto concluímos a revisão dos termos para uso escolar.</p>

    {!modoVazios ? (
      <>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="font-bold">
            Campo para assistência
            <select
              ref={foco}
              aria-label="Campo para assistência"
              value={campo}
              disabled={disabled||ocupado}
              onChange={e=>setCampo(e.target.value)}
              className="mt-1 block w-full rounded-xl border-2 border-[#E2D9F7] bg-white p-3 text-[#25104A]"
            >
              <option value="objetivo">Objetivo de aprendizagem</option>
              <option value="orientacao">Orientação de uma etapa</option>
              <option value="avaliacao">Avaliação e evidências</option>
            </select>
          </label>
          {campo==='orientacao'&&<label className="font-bold">
            Etapa para assistência
            <select
              aria-label="Etapa para assistência"
              value={etapaId}
              disabled={disabled||ocupado}
              onChange={e=>setEtapaId(e.target.value)}
              className="mt-1 block w-full rounded-xl border-2 border-[#E2D9F7] bg-white p-3 text-[#25104A]"
            >
              <option value="">Escolha uma etapa</option>
              {plano.etapas?.map(e=><option key={e.id} value={e.id}>{e.titulo||e.id}</option>)}
            </select>
          </label>}
        </div>

        {chaveTravaAtual&&(
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 border border-[#E2D9F7]">
            <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
              <input
                type="checkbox"
                aria-label="Travar campo contra alterações"
                checked={campoTravado}
                disabled={disabled||ocupado}
                onChange={alternarTravaAtual}
              />
              Travar campo contra alterações
            </label>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${campoTravado?'bg-[#F3EDFF] text-[#25104A]':'bg-gray-100 text-gray-600'}`}>
              {campoTravado?'Campo travado contra alterações automáticas':'Campo destravado'}
            </span>
          </div>
        )}

        {contexto?<details className="rounded-xl border border-[#E2D9F7] bg-white p-3">
          <summary className="cursor-pointer font-bold text-sm">Conferir recorte que seria enviado</summary>
          <dl className="mt-2 space-y-2 break-words text-sm">
            <dt className="font-semibold text-gray-600">Disciplina e série</dt>
            <dd>{contexto.disciplina} · {contexto.anoEscolar}</dd>
            <dt className="font-semibold text-gray-600">Conteúdo</dt>
            <dd className="whitespace-pre-wrap">{contexto.conteudo}</dd>
            <dt className="font-semibold text-gray-600">Objetivo atual</dt>
            <dd className="whitespace-pre-wrap">{contexto.objetivo||'Vazio'}</dd>
            {contexto.etapa&&<><dt className="font-semibold text-gray-600">Etapa</dt><dd>{contexto.etapa}</dd></>}
            <dt className="font-semibold text-gray-600">Campo atual</dt>
            <dd className="whitespace-pre-wrap">{contexto.atual||'Vazio'}</dd>
          </dl>
        </details>:<p className="text-sm">Preencha disciplina, série e conteúdo; para orientar uma etapa, selecione-a.</p>}

        <label className="flex gap-2 text-sm items-center">
          <input
            type="checkbox"
            checked={revisado}
            disabled={disabled||ocupado||!contexto||campoTravado}
            onChange={e=>setRevisado(e.target.checked)}
          />
          Revisei o recorte e removi nomes, notas e dados pessoais ou sensíveis.
        </label>

        <p className="text-sm">Use sua chave pessoal nesta sessão docente: <Link href="/" className="font-bold underline">Gerenciar IA no início</Link>.</p>

        <button
          type="button"
          className={botao}
          disabled={disabled||ocupado||!contexto||!revisado||campoTravado}
          onClick={sugerir}
        >
          {ocupado?'Consultando...':'Sugerir com IA'}
        </button>
      </>
    ) : (
      <div className="space-y-3 rounded-xl border border-[#E2D9F7] bg-white p-4">
        <h4 className="font-black text-base">Destinos vazios disponíveis</h4>
        <p className="text-sm text-[#5B4B86]">O preenchimento atua exclusivamente nos destinos registrados que estejam vazios e não travados. Nenhum dado existente é apagado.</p>
        
        {vazios.length===0 ? (
          <p className="text-sm font-semibold">Nenhum destino registrado está vazio e destravado no momento.</p>
        ) : (
          <div className="space-y-2">
            {vazios.map(v=>(
              <label key={v.id} className="flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={selecionadosVazios.includes(v.id)}
                  disabled={disabled||ocupado}
                  onChange={e=>{
                    setSelecionadosVazios(sel=>e.target.checked?[...sel,v.id]:sel.filter(x=>x!==v.id));
                    setRevisadoVazios(false);
                  }}
                />
                {v.rotulo}
              </label>
            ))}
          </div>
        )}

        {elegiveis.length>0&&(
          <details className="rounded-xl border border-[#E2D9F7] bg-[#F7F3FF] p-3">
            <summary className="cursor-pointer font-bold text-sm">Conferir recorte dos {elegiveis.length} destinos selecionados</summary>
            <ul className="mt-2 space-y-2 text-sm">
              {elegiveis.map(alvo=>(
                <li key={alvo.id} className="rounded-lg bg-white p-2 border border-[#E2D9F7]">
                  <strong>{alvo.rotulo}:</strong> {plano.disciplina} ({plano.anoEscolar}) — Conteúdo: {plano.conteudo}
                </li>
              ))}
            </ul>
          </details>
        )}

        <p className="text-sm font-semibold text-[#25104A]">
          Orçamento: {elegiveis.length} {elegiveis.length === 1 ? 'consulta' : 'consultas'} (1 por destino selecionado, máximo {vazios.length}).
        </p>

        <label className="flex gap-2 text-sm items-center">
          <input
            type="checkbox"
            checked={revisadoVazios}
            disabled={disabled||ocupado||!elegiveis.length}
            onChange={e=>setRevisadoVazios(e.target.checked)}
          />
          Revisei o recorte e confirmo a consulta dos campos selecionados.
        </label>

        <button
          type="button"
          className={botao}
          disabled={disabled||ocupado||!elegiveis.length||!revisadoVazios}
          onClick={consultarVazios}
        >
          {ocupado?'Consultando...':'Consultar IA para vazios'}
        </button>
      </div>
    )}

    <p role="status" aria-live="polite" className="text-sm">{ocupado?'Aguardando sugestão. Seu texto será preservado.':aviso}</p>
    {erro&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900 border border-red-200">{erro}</p>}

    {filaPropostas.length>0&&(
      <section aria-label="Fila de sugestões para campos vazios" className="space-y-3 pt-2">
        <h4 className="font-black text-lg">Sugestões recebidas para revisão ({filaPropostas.length})</h4>
        {filaPropostas.map(item=>{
          const itemTravado=verificarTravaProposta(item);
          return (
            <div key={item.id} className="space-y-2 rounded-xl bg-white p-4 border-2 border-[#E2D9F7]">
              <div className="flex items-center justify-between">
                <span className="font-black text-base">{item.rotulo}</span>
                {itemTravado&&<span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#F3EDFF] text-[#25104A]">Campo travado</span>}
              </div>
              <p className="text-sm font-bold text-gray-700">Sugestão:</p>
              <p className="whitespace-pre-wrap rounded-lg bg-[#F7F3FF] p-2 text-sm">{item.texto}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  className={botao}
                  disabled={disabled||ocupado||itemTravado}
                  onClick={()=>aplicarItemFila(item)}
                >
                  Aplicar no rascunho
                </button>
                <button
                  type="button"
                  className={botao}
                  disabled={disabled||ocupado}
                  onClick={()=>setFilaPropostas(prev=>prev.filter(x=>x.id!==item.id))}
                >
                  Descartar sugestão
                </button>
              </div>
            </div>
          );
        })}
      </section>
    )}

    {proposta&&<section aria-label="Prévia da sugestão" className="space-y-3 rounded-xl bg-white p-4 border-2 border-[#E2D9F7]">
      <h4 className="font-black">Compare antes de aplicar</h4>
      <p className="text-sm font-bold text-gray-700">Texto atual</p>
      <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-2 text-sm">{proposta.contexto.atual||'Campo vazio'}</p>
      <p className="text-sm font-bold text-gray-700">Sugestão</p>
      <p className="whitespace-pre-wrap rounded-lg bg-[#F7F3FF] p-2 text-sm">{proposta.texto}</p>

      {destinoPreenchido&&(
        <div role="group" aria-label="Confirmação de substituição" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">
          <p className="font-bold text-amber-900">Atenção: este campo já contém texto. A aplicação substituirá o conteúdo atual no rascunho.</p>
          <label className="mt-2 flex items-center gap-2 font-bold text-amber-950 cursor-pointer">
            <input
              type="checkbox"
              aria-label="Confirmar substituição do texto existente"
              checked={confirmarSubstituicao}
              disabled={disabled||ocupado}
              onChange={e=>setConfirmarSubstituicao(e.target.checked)}
            />
            Confirmar substituição do texto existente
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-2">
        <button
          type="button"
          className={botao}
          disabled={disabled||ocupado||propostaTravada||(destinoPreenchido&&!confirmarSubstituicao)}
          onClick={()=>aplicar(proposta)}
        >
          Aplicar no rascunho
        </button>
        <button
          type="button"
          className={botao}
          disabled={disabled||ocupado}
          onClick={()=>setProposta(null)}
        >
          Descartar sugestão
        </button>
      </div>
    </section>}
  </section>;
}
