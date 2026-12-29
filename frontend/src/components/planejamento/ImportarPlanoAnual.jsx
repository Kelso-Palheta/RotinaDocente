'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useAIConfig } from '@/hooks/useAIConfig';
import { ModalConectarIA } from '@/components/ai/ModalConectarIA';
import { gerarPlanoAnualIA, pesquisarCurriculoAnualIA } from '@/components/aula-gamificada/api';
import {
  LIMITE_TEXTO_ANUAL,
  validarEntradaImportacaoAnual,
} from '@/dominio/aula-gamificada/importacaoAnual';
import PainelRevisaoArquivoIA from '@/components/ai/PainelRevisaoArquivoIA';
import { useRevisaoArquivoOCR } from '@/hooks/ai/useRevisaoArquivoOCR';
import {LIMITE_SOLICITACAO_ANUAL,validarEntradaCriacaoAnual} from '@/dominio/aula-gamificada/criacaoAnual';

const EXTENSOES_PLANO_ANUAL = ['pdf', 'docx', 'txt', 'md'];
const campo = 'mt-1 w-full rounded-xl border-2 border-[#E2D9F7] bg-white p-3';
const botao =
  'min-h-11 rounded-xl border-2 border-[#E2D9F7] bg-white px-4 py-2 font-bold disabled:opacity-40';

export function ImportarPlanoAnual({ uid, modo='importacao', ...props }) {
  return <ImportacaoAnual key={`${uid || 'docente'}:${modo}`} uid={uid} modo={modo} {...props} />;
}

function ImportacaoAnual({
  uid = null,
  obterToken,
  onCriado,
  onEstadoEdicao,
  modo='importacao',
}) {
  const criacao=modo==='criacao';
  const limiteTexto=criacao?LIMITE_SOLICITACAO_ANUAL:LIMITE_TEXTO_ANUAL;
  const contaEfetiva = uid ?? null;
  const { temChave, config } = useAIConfig();
  const [disciplina, setDisciplina] = useState('');
  const [anoEscolar, setAnoEscolar] = useState('');
  const [anoInicial] = useState(() => new Date().getFullYear());
  const [anoLetivo, setAnoLetivo] = useState(anoInicial);
  const [tipo, setTipo] = useState('normal');
  const [pesquisaAtiva,setPesquisaAtiva]=useState(false);
  const [localidade,setLocalidade]=useState('');
  const [aceiteCusto,setAceiteCusto]=useState(false);
  const [pesquisa,setPesquisa]=useState(null);
  const [fontesSelecionadas,setFontesSelecionadas]=useState([]);
  const [pesquisando,setPesquisando]=useState(false);
  const [arquivo, setArquivo] = useState(null);
  const [texto, setTexto] = useState('');
  const [conferido, setConferido] = useState(false);
  const [revisado, setRevisado] = useState(false);
  const [extraindo, setExtraindo] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [modalIA, setModalIA] = useState(false);
  const vivo = useRef(true);
  const trava = useRef(false);
  const versao = useRef(0);
  const controller = useRef(null);
  const inputArquivo = useRef(null);

  const revisaoOCR = useRevisaoArquivoOCR({
    finalidade: 'documento',
    contaId: contaEfetiva,
    chaveContexto: 'plano-anual',
    permitirImagens: false,
    extensoesPermitidas: EXTENSOES_PLANO_ANUAL,
  });

  const ocupado =
    extraindo || gerando || pesquisando || revisaoOCR.preparando || revisaoOCR.enviandoOCR;
  const excede = texto.length > limiteTexto;
  const mudarConsulta=(setter,value)=>{setter(value);setPesquisa(null);setFontesSelecionadas([]);setResultado(null);setRevisado(false);};

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      controller.current?.abort();
    };
  }, []);

  useEffect(() => {
    onEstadoEdicao?.(
      Boolean(
        disciplina ||
          anoEscolar ||
          Number(anoLetivo) !== anoInicial ||
          tipo !== 'normal' ||
          texto ||
          arquivo ||
          resultado ||
          pesquisa ||
          ocupado ||
          revisaoOCR.revisaoArquivo,
      ),
    );
  }, [
    onEstadoEdicao,
    disciplina,
    anoEscolar,
    anoLetivo,
    anoInicial,
    tipo,
    texto,
    arquivo,
    resultado,
    pesquisa,
    ocupado,
    revisaoOCR.revisaoArquivo,
  ]);

  const ler = async () => {
    if (trava.current || !arquivo) return;
    trava.current = true;
    setExtraindo(true);
    setErro('');
    setConferido(false);
    const atual = ++versao.current;
    try {
      const prep = await revisaoOCR.prepararArquivo(arquivo);
      if (!vivo.current || atual !== versao.current || prep.cancelado) return;
      if (prep.tipoResultado === 'texto_local') {
        if (!prep.textoLocal?.trim()) {
          throw new Error(
            'O arquivo não trouxe texto legível. Confira o material ou cole o currículo.',
          );
        }
        setTexto(prep.textoLocal);
      }
    } catch (e) {
      if (vivo.current && atual === versao.current) {
        setErro(e.message || 'Não foi possível ler o arquivo.');
      }
    } finally {
      trava.current = false;
      if (vivo.current && atual === versao.current) setExtraindo(false);
    }
  };

  const pesquisar = async () => {
    if(trava.current||!aceiteCusto||!disciplina.trim()||!anoEscolar.trim())return;
    if(!temChave){setModalIA(true);return;}
    trava.current=true;setPesquisando(true);setErro('');setPesquisa(null);setResultado(null);setRevisado(false);
    const atual=++versao.current;const c=new AbortController();controller.current=c;
    try{
      const r=await pesquisarCurriculoAnualIA({entrada:{disciplina,anoEscolar,anoLetivo:Number(anoLetivo),localidade:localidade.trim()},obterToken,signal:c.signal});
      if(!vivo.current||atual!==versao.current||c.signal.aborted)return;
      if(!r.sintese||!r.referencias?.length)throw new Error('A pesquisa não trouxe referências reais verificáveis. Tente novamente.');
      setPesquisa(r);setFontesSelecionadas(r.referencias.map(f=>f.id));
    }catch(e){if(vivo.current&&atual===versao.current&&!c.signal.aborted)setErro(e.message||'Não foi possível pesquisar currículos.');}
    finally{trava.current=false;if(vivo.current&&atual===versao.current){setPesquisando(false);setAceiteCusto(false);}}
  };

  const gerar = async () => {
    if(trava.current||revisaoOCR.revisaoArquivo)return;
    if(!temChave){setModalIA(true);return;}
    let entrada;
    try{
      if(criacao&&pesquisaAtiva){
        if(!pesquisa||!fontesSelecionadas.length)throw new Error('Selecione pelo menos uma referência real antes de gerar a proposta.');
        entrada={modo:'criacao_pesquisada',disciplina,anoEscolar,anoLetivo:Number(anoLetivo),tipo,pesquisa,fontesSelecionadas};
      }else{
        if(!conferido)throw new Error('Confira o material e confirme antes de gerar.');
        const contexto={disciplina,anoEscolar,anoLetivo:Number(anoLetivo),tipo};
        entrada=criacao?validarEntradaCriacaoAnual({...contexto,modo:'criacao',solicitacao:texto}):validarEntradaImportacaoAnual({...contexto,texto,nomeMaterial:arquivo?.name?.slice(0,160)||''});
      }
    }catch(e){setErro(e.message);return;}
    trava.current=true;setGerando(true);setErro('');setRevisado(false);
    const atual=++versao.current;const c=new AbortController();controller.current=c;
    try{
      const r=await gerarPlanoAnualIA({entrada,obterToken,signal:c.signal});
      if(!vivo.current||atual!==versao.current||c.signal.aborted)return;
      if(!r.rascunho?.etapas?.length)throw new Error('A IA não retornou um planejamento completo. Tente novamente.');
      setResultado(r);
    }catch(e){if(vivo.current&&atual===versao.current&&!c.signal.aborted)setErro(e.message||'Não foi possível organizar o anual.');}
    finally{trava.current=false;if(vivo.current&&atual===versao.current)setGerando(false);}
  };

  const limpar = () => {
    if (trava.current) return;
    versao.current++;
    revisaoOCR.limpar();
    setDisciplina('');
    setAnoEscolar('');
    setAnoLetivo(anoInicial);
    setTipo('normal');
    setPesquisaAtiva(false);setLocalidade('');setAceiteCusto(false);setPesquisa(null);setFontesSelecionadas([]);setPesquisando(false);
    setArquivo(null);
    setTexto('');
    setResultado(null);
    setConferido(false);
    setRevisado(false);
    setErro('');
    if (inputArquivo.current) inputArquivo.current.value = '';
  };

  return (
    <section
      aria-label={criacao?'Criar planejamento anual com IA':'Importar planejamento anual'}
      className="space-y-5 text-[#25104A]"
    >
      <header className="rounded-3xl bg-[#25104A] p-6 text-white">
        <span className="text-xs font-black uppercase tracking-widest text-[#FFE500]">
          {criacao?'OBJETIVOS → PROPOSTA → REVISÃO DOCENTE':'MATERIAL → BIMESTRES → REVISÃO DOCENTE'}
        </span>
        <h2 className="mt-3 text-3xl font-black">{criacao?'Criar planejamento anual com IA':'Importar currículo anual'}</h2>
        <p className="mt-3">
          {criacao?'Crie um anual pela sua solicitação ou pesquise currículos e referências atuais. No modo pesquisado, cada conteúdo terá fontes reais associadas para você revisar antes de salvar.':'Use o currículo completo da disciplina. A IA organiza os conteúdos existentes em quatro bimestres; você confere, adapta e salva pelo editor.'}
        </p>
      </header>

      {erro && (
        <p
          role="alert"
          className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900"
        >
          {erro}
        </p>
      )}

      <fieldset
        disabled={ocupado || Boolean(resultado)}
        className="space-y-5 rounded-3xl border-2 border-[#E2D9F7] bg-white p-5 sm:p-7"
      >
        <legend className="px-2 text-xl font-black">
          1. Material e contexto
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="min-w-0 font-bold">
            Disciplina
            <input
              className={campo}
              maxLength={100}
              value={disciplina}
              onChange={(e) => mudarConsulta(setDisciplina,e.target.value)}
            />
          </label>
          <label className="min-w-0 font-bold">
            Série / ano escolar
            <input
              className={campo}
              maxLength={80}
              value={anoEscolar}
              onChange={(e) => mudarConsulta(setAnoEscolar,e.target.value)}
            />
          </label>
          <label className="font-bold">
            Ano letivo
            <input
              type="number"
              min={2000}
              max={2100}
              className={campo}
              value={anoLetivo}
              onChange={(e) => mudarConsulta(setAnoLetivo,e.target.value)}
            />
          </label>
          <label className="font-bold">
            Tipo de planejamento
            <select
              className={campo}
              value={tipo}
              onChange={(e) => mudarConsulta(setTipo,e.target.value)}
            >
              <option value="normal">Regular</option>
              <option value="gamificado">Gamificado</option>
            </select>
          </label>
        </div>

        {criacao&&<fieldset className="space-y-3 rounded-2xl border-2 border-[#E2D9F7] bg-[#F7F3FF] p-4">
          <legend className="px-2 font-black">Como quer criar?</legend>
          <label className="flex items-start gap-3"><input type="radio" checked={!pesquisaAtiva} onChange={()=>{setPesquisaAtiva(false);setPesquisa(null);setFontesSelecionadas([]);setAceiteCusto(false);}}/><span><strong>Criação livre:</strong> usar minha solicitação.</span></label>
          <label className="flex items-start gap-3"><input type="radio" checked={pesquisaAtiva} onChange={()=>{setPesquisaAtiva(true);setPesquisa(null);setFontesSelecionadas([]);setAceiteCusto(false);}}/><span><strong>Pesquisa curricular:</strong> sugerir conteúdos com referências reais por conteúdo.</span></label>
        </fieldset>}

        {!criacao&&<div className="rounded-2xl border-2 border-dashed border-[#C8B3EF] bg-[#F7F3FF] p-4">
          <label className="block font-bold">
            Arquivo do currículo
            <input
              ref={inputArquivo}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className={`${campo} min-w-0 max-w-full text-sm`}
              onChange={(e) => {
                versao.current += 1;
                revisaoOCR.limpar();
                setArquivo(e.target.files?.[0] || null);
                setErro('');
                setConferido(false);
              }}
            />
          </label>
          <p className="mt-3 text-sm">
            PDF, DOCX, TXT ou MD, até 15 MB. PDFs escaneados passam por revisão visual local antes de usar sua chave de IA (até dez páginas escaneadas). O arquivo original não é armazenado.
          </p>
          <button
            type="button"
            className={`${botao} mt-3`}
            disabled={!arquivo}
            onClick={ler}
          >
            {extraindo ? 'Lendo arquivo...' : 'Ler arquivo e revisar texto'}
          </button>
        </div>}

        {criacao&&pesquisaAtiva&&<div className="space-y-4 rounded-2xl border-2 border-[#E2D9F7] bg-white p-4">
          <label className="block font-bold">Rede / município / estado (opcional)<input className={campo} maxLength={100} value={localidade} onChange={e=>mudarConsulta(setLocalidade,e.target.value)} placeholder="Ex.: rede estadual do Pará"/></label>
          <p className="text-sm">A busca envia somente disciplina, série, ano letivo e localidade opcional ao Google. Não inclua dados de alunos.</p>
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><strong>Aviso de custo:</strong> no Gemini 3, Search Grounding não está disponível no plano gratuito da API. Na faixa paga, o Google informa 5.000 pesquisas mensais compartilhadas sem custo e depois US$ 14 por 1.000 consultas; uma chamada pode gerar várias consultas, cada uma cobrada. O app não consegue consultar sua faixa, cota ou saldo. <a className="underline" href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noopener noreferrer">Ver preços oficiais</a></div>
          <label className="flex items-start gap-3 font-bold"><input type="checkbox" checked={aceiteCusto} onChange={e=>setAceiteCusto(e.target.checked)}/><span>Entendi que a pesquisa pode gerar cobrança e quero pesquisar agora.</span></label>
          <button type="button" className="min-h-11 rounded-xl bg-[#25104A] px-4 py-2 font-bold text-white disabled:opacity-40" disabled={ocupado||!aceiteCusto||!disciplina.trim()||!anoEscolar.trim()} onClick={pesquisar}>{pesquisando?'Pesquisando fontes...':'Pesquisar currículos e referências'}</button>
          {pesquisa&&<section className="space-y-3 border-t border-[#E2D9F7] pt-4" aria-label="Fontes pesquisadas"><h3 className="font-black">Fontes reais encontradas</h3><p className="text-sm">Confira e escolha as fontes que a IA poderá usar.</p><div className="space-y-2">{pesquisa.referencias.map(f=><label key={f.id} className="flex items-start gap-3 rounded-xl border border-[#E2D9F7] p-3"><input type="checkbox" checked={fontesSelecionadas.includes(f.id)} onChange={e=>setFontesSelecionadas(atual=>e.target.checked?[...atual,f.id]:atual.filter(id=>id!==f.id))}/><span><strong>{f.titulo}</strong><br/><span className="text-sm">{f.publicador} · consultado em {f.consultadaEm}</span><br/><a className="break-all text-sm underline" href={f.url} target="_blank" rel="noopener noreferrer">{f.url}</a></span></label>)}</div><details><summary className="cursor-pointer font-bold">Ver síntese da pesquisa</summary><p className="mt-2 whitespace-pre-wrap text-sm">{pesquisa.sintese}</p></details><button type="button" className="min-h-11 rounded-xl bg-[#6315D9] px-4 py-2 font-bold text-white disabled:opacity-40" disabled={ocupado||!fontesSelecionadas.length} onClick={gerar}>Gerar proposta com fontes selecionadas</button></section>}
        </div>}

        {(!criacao||!pesquisaAtiva)&&<label className="block font-bold">
          {criacao?'Solicitação para a IA':'Texto do currículo'}
          <textarea
            className={campo}
            rows={10}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setConferido(false);
              setErro('');
            }}
            placeholder={criacao?'Descreva objetivos, temas e estratégias desejadas para o ano. Não inclua nomes ou dados pessoais de alunos.':'Cole o currículo anual aqui ou leia um arquivo acima.'}
          />
        </label>}
        {(!criacao||!pesquisaAtiva)&&<p
          className={`text-sm ${excede ? 'font-bold text-red-800' : 'text-[#5B4B86]'}`}
        >
          {texto.length.toLocaleString('pt-BR')} /{' '}
          {limiteTexto.toLocaleString('pt-BR')} caracteres.
          {excede
            ? ' O texto foi mantido integralmente. Selecione um recorte antes de gerar.'
            : ''}
        </p>}
        {(!criacao||!pesquisaAtiva)&&<label className="flex items-start gap-3 font-bold">
          <input
            type="checkbox"
            checked={conferido}
            onChange={(e) => setConferido(e.target.checked)}
          />
          <span>{criacao?'Conferi a solicitação e confirmo que não contém dados pessoais de alunos':'Conferi o texto do currículo'}</span>
        </label>}
      </fieldset>

      {!criacao && !resultado && revisaoOCR.propsPainel && (
        <PainelRevisaoArquivoIA
          {...revisaoOCR.propsPainel}
          ocupado={extraindo || gerando || pesquisando || revisaoOCR.preparando}
          onConfirmarOCR={() =>
            revisaoOCR.confirmarOCR({
              onConcluido: ({ textoFinal }) => {
                if (!vivo.current) return;
                setTexto(textoFinal);
                setConferido(false);
              },
            })
          }
        />
      )}

      {!resultado && (!criacao||!pesquisaAtiva) && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="min-h-12 rounded-xl bg-[#6315D9] px-5 py-3 font-black text-white disabled:opacity-40"
            disabled={
              ocupado ||
              Boolean(revisaoOCR.revisaoArquivo) ||
              (criacao&&pesquisaAtiva) ||
              !conferido ||
              excede ||
              texto.trim().length < 30
            }
            onClick={gerar}
          >
            {gerando
              ? 'Organizando os bimestres...'
              : criacao?'Criar anual com IA':'Organizar anual com IA'}
          </button>
          <button
            type="button"
            className={botao}
            disabled={ocupado}
            onClick={() => setModalIA(true)}
          >
            {temChave
              ? `IA conectada${config?.provider ? ` · ${config.provider}` : ''}`
              : 'Conectar IA'}
          </button>
        </div>
      )}

      {ocupado && (
        <p role="status">
          {extraindo || revisaoOCR.preparando
            ? 'Preparando o material localmente. O texto aparecerá para sua conferência.'
            : revisaoOCR.enviandoOCR
              ? 'Extraindo páginas revisadas via OCR. O texto aparecerá para conferência sem gerar nem salvar automaticamente.'
              : pesquisando?'Pesquisando currículos e referências no Google. A ação pode consumir cota ou gerar cobrança.':'A IA está organizando os quatro bimestres. O resultado ainda será revisado e não será salvo automaticamente.'}
        </p>
      )}

      {resultado && (
        <section className="space-y-4 rounded-3xl border-2 border-[#00CAD5] bg-[#ECFBFA] p-5 sm:p-7">
          <h3 className="text-2xl font-black">
            Revise a distribuição por bimestre
          </h3>
          {(resultado.avisos || []).map((a, i) => (
            <p key={i} className="text-sm">
              {a}
            </p>
          ))}
          <div className="grid gap-4 md:grid-cols-2">
            {resultado.rascunho.etapas.map((e) => (
              <article
                key={e.id}
                className="min-w-0 rounded-2xl border-2 border-[#E2D9F7] bg-white p-5"
              >
                <h4 className="text-xl font-black">{e.titulo}</h4>
                <ul className="mt-3 list-inside list-disc space-y-2 break-words">
                  {(e.curriculo?.conteudos || '')
                    .split('\n')
                    .filter(Boolean)
                    .map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                </ul>
                {e.curriculo?.fontesPorConteudo?.map(item=><p key={item.conteudo} className="mt-2 text-sm"><strong>{item.conteudo}</strong><br/>Fontes: {item.referencias.map(id=>resultado.rascunho.contexto?.referenciasBibliograficas?.find(f=>f.id===id)?.titulo||id).join('; ')}</p>)}
                <p className="mt-4 whitespace-pre-wrap text-sm text-[#5B4B86]">
                  {e.curriculo?.objetivos}
                </p>
              </article>
            ))}
          </div>
          {resultado.rascunho.contexto?.referenciasBibliograficas?.length>0&&<section className="rounded-2xl border-2 border-[#E2D9F7] bg-white p-4"><h4 className="font-black">Referências bibliográficas reais</h4><ol className="mt-2 list-inside list-decimal space-y-2">{resultado.rascunho.contexto.referenciasBibliograficas.map(f=><li key={f.id}><a className="underline" href={f.url} target="_blank" rel="noopener noreferrer">{f.titulo}</a> — {f.publicador}; consultado em {f.consultadaEm}.</li>)}</ol></section>}
          <label className="flex items-start gap-3 font-bold">
            <input
              type="checkbox"
              checked={revisado}
              onChange={(e) => setRevisado(e.target.checked)}
            />
            <span>Conferi a distribuição e quero revisar no editor</span>
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="min-h-12 rounded-xl bg-[#6315D9] px-5 py-3 font-black text-white disabled:opacity-40"
              disabled={!revisado}
              onClick={() => onCriado?.(resultado.rascunho)}
            >
              Usar rascunho no editor
            </button>
            <button
              type="button"
              className={botao}
              onClick={() => {
                setResultado(null);
                setRevisado(false);
                setConferido(false);
              }}
            >
              Editar material e gerar novamente
            </button>
          </div>
          <p className="text-sm">
            O editor permite ajustar os conteúdos de cada período. Só “Salvar planejamento” cria o anual na sua biblioteca.
          </p>
        </section>
      )}

      <button
        type="button"
        className={botao}
        disabled={ocupado}
        onClick={limpar}
      >
        {criacao?'Descartar solicitação':'Descartar importação'}
      </button>
      <ModalConectarIA isOpen={modalIA} onClose={() => setModalIA(false)} />
    </section>
  );
}
