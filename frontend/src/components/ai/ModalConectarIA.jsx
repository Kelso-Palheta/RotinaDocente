"use client";

import { useState, useRef, useLayoutEffect, useEffect } from 'react';
import {
  X,
  Key,
  Cpu,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  Sparkles,
  Trash2,
  Zap,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { AIProviders, PROVEDORES_DISPONIVEIS } from '@/dominio/ai/AIProviders';
import { useAIConfig } from '@/hooks/useAIConfig';

export function ModalConectarIA({ isOpen, onClose }) {
  const { contaId, config, temChave, salvar, remover, testar, consultarCofre, esquecerCofre } = useAIConfig();

  const getRecommendedModel = (provId, currentModel) => {
    const prov = AIProviders[provId];
    if (!prov) return '';
    // Para o Google Gemini, se o modelo for 1.5 ou 2.5 (obsoletos/bloqueados para novas contas gratuitas), migra para 3.6
    if (provId === 'gemini') {
      if (!currentModel || currentModel.includes('1.5') || currentModel.includes('2.5') || currentModel.includes('3.8') || currentModel.includes('-high')) {
        return prov.modelos?.[0]?.id || 'gemini-3.6-flash';
      }
      return currentModel;
    }
    if (currentModel && prov.modelos?.some((m) => m.id === currentModel)) {
      return currentModel;
    }
    return prov.modelos?.[0]?.id || prov.defaultModel || '';
  };

  const [provider, setProvider] = useState(config?.provider || 'gemini');
  const [apiKey, setApiKey] = useState(config?.apiKey || '');
  const [model, setModel] = useState(getRecommendedModel(config?.provider || 'gemini', config?.model));
  const [showKey, setShowKey] = useState(false);
  const [manterConectada, setManterConectada] = useState(false);
  const [cofreSalvo,setCofreSalvo]=useState(null);
  const [consultandoCofre,setConsultandoCofre]=useState(()=>Boolean(isOpen&&contaId&&typeof consultarCofre==='function'));
  const consultaSeq=useRef(0);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { ok: boolean, message: string, latencyMs?: number }
  const [avisoRemocao, setAvisoRemocao] = useState(null);
  const resultadoVisivel = avisoRemocao ? {ok:false,message:avisoRemocao} : testResult;
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const vida=useRef(0);
  useLayoutEffect(()=>{vida.current++;return()=>{vida.current++;};},[contaId,isOpen]);
  const mesmoContexto=origem=>vida.current===origem;
  const [contextoAnterior, setContextoAnterior] = useState({ contaId, config, isOpen });
  if (contextoAnterior.contaId !== contaId || contextoAnterior.config !== config || contextoAnterior.isOpen !== isOpen) {
    if (contextoAnterior.contaId !== contaId || contextoAnterior.isOpen !== isOpen) {setAvisoRemocao(null);setManterConectada(false);setCofreSalvo(null);setConsultandoCofre(Boolean(isOpen&&contaId&&typeof consultarCofre==='function'));}
    setContextoAnterior({ contaId, config, isOpen });
    if (config) {
      setProvider(config.provider);
      setApiKey(config.apiKey || '');
      setModel(getRecommendedModel(config.provider, config.model));
    } else {
      setProvider('gemini');
      setApiKey('');
      setModel(getRecommendedModel('gemini', null));
    }
    setTestResult(null);
    setSaveSuccess(false);
    setShowKey(false);
    setTesting(false);
    setSaving(false);
  }

  useEffect(()=>{
    if(!isOpen||!contaId||typeof consultarCofre!=='function')return;
    let cancelado=false;const seq=++consultaSeq.current,origem=vida.current;
    consultarCofre().then(c=>{if(!cancelado&&consultaSeq.current===seq&&mesmoContexto(origem))setCofreSalvo(c);}).catch(()=>{
      if(!cancelado&&consultaSeq.current===seq&&mesmoContexto(origem))setAvisoRemocao('Não foi possível consultar a chave salva. Feche e abra esta janela para tentar novamente.');
    }).finally(()=>{if(!cancelado&&consultaSeq.current===seq&&mesmoContexto(origem))setConsultandoCofre(false);});
    return()=>{cancelado=true;};
  },[isOpen,contaId,consultarCofre]);

  const handleEsquecerSalva=async()=>{
    const origem=vida.current,version=cofreSalvo?.version;
    if(!version||typeof esquecerCofre!=='function'||!confirm('Esquecer a chave salva nesta conta? A conexão temporária atual será preservada.'))return;
    consultaSeq.current++;setConsultandoCofre(false);
    try{await esquecerCofre(version);if(mesmoContexto(origem)){setCofreSalvo(null);setAvisoRemocao(null);}}
    catch(e){if(mesmoContexto(origem))setAvisoRemocao(e.message||'Não foi possível esquecer a chave salva.');}
  };

  // Ao mudar de provedor, ajusta o modelo padrão
  const handleSelectProvider = (provId) => {
    setAvisoRemocao(null);
    setProvider(provId);
    setModel(getRecommendedModel(provId, null));
    setTestResult(null);
  };

  const handleTest = async () => {
    setAvisoRemocao(null);
    const origem=vida.current;
    if (!apiKey.trim() && config?.mode !== 'cofre') {
      setTestResult({ ok: false, message: 'Digite uma chave de API para testar.' });
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const res = await testar(apiKey.trim()?{ provider, apiKey: apiKey.trim(), model }:config);
      if (!mesmoContexto(origem)) return;
      if (res.model && res.model !== model) {
        setModel(res.model);
      }
      setTestResult({
        ok: true,
        message: `Conexão bem-sucedida! ${res.model ? `Modelo ativo: ${res.model}. ` : ''}Latência: ${res.latencyMs || 0}ms`,
        latencyMs: res.latencyMs,
      });
    } catch (err) {
      if (!mesmoContexto(origem)) return;
      setTestResult({
        ok: false,
        message: err.message || 'Erro ao conectar. Verifique a chave e saldo.',
      });
    } finally {
      if (mesmoContexto(origem)) setTesting(false);
    }
  };

  const handleSave = async () => {
    setAvisoRemocao(null);
    const origem=vida.current;
    if (!apiKey.trim()) {
      setTestResult({ ok: false, message: 'Informe sua chave de API antes de salvar.' });
      return;
    }

    setSaving(true);
    try {
      const salva=await salvar({ provider, apiKey: apiKey.trim(), model, ...(manterConectada?{manterConectada:true}:{}) });
      if (!mesmoContexto(origem)) return;
      if(salva?.mode==='cofre'){setApiKey('');setShowKey(false);setManterConectada(false);}
      setSaveSuccess(true);
      setTimeout(() => {
        if (!mesmoContexto(origem)) return;
        setSaveSuccess(false);
        onClose();
      }, 1000);
    } catch (err) {
      if (!mesmoContexto(origem)) return;
      setTestResult({ ok: false, message: err.message || 'Erro ao salvar credenciais.' });
    } finally {
      if (mesmoContexto(origem)) setSaving(false);
    }
  };

  const handleRemove = async () => {
    const origem=vida.current,versionSelecionada=config?.mode==='cofre'?config.version:null;
    if (confirm(config?.mode==='cofre'?'Esquecer a chave salva nesta conta? A credencial será excluída do cofre.':'Tem certeza que deseja desconectar sua chave de IA? O acesso aos recursos de IA será suspenso até uma nova chave ser conectada.')) {
      try {
        consultaSeq.current++;setConsultandoCofre(false);
        if(versionSelecionada)await remover({versaoEsperada:versionSelecionada});else await remover();
        if (!mesmoContexto(origem)) return;
        setApiKey('');
        setTestResult(null);
        onClose();
      } catch (err) {
        if (!mesmoContexto(origem)) return;
        setApiKey('');
        setAvisoRemocao(err.message || 'Não foi possível concluir a desconexão.');
      }
    }
  };

  if (!isOpen) return null;

  const currentProv = AIProviders[provider] || AIProviders.gemini;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#25104a]/60 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#e2d9f7] rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden text-[#25104a]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Superior Navy */}
        <div className="bg-[#25104a] text-white px-6 py-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#6315d9] flex items-center justify-center text-white shadow-md">
              <Key size={20} />
            </div>
            <div>
              <h2 className="font-head text-lg font-bold text-white flex items-center gap-2">
                Conectar Inteligência Artificial
                <span className="text-[10px] px-2 py-0.5 rounded-full font-extrabold uppercase bg-white/10 text-white/80 border border-white/15">
                  BYOK
                </span>
              </h2>
              <p className="text-xs text-white/60">
                Conecte sua própria API para controle total de custos e cotas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Corpo do Modal com Scroll */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Status Ativo Badge */}
          {temChave ? (
            <div className="p-4 rounded-2xl bg-[#6315D9]/10 border border-[#6315D9]/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={20} className="text-[#6315D9] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#5411B8]">
                    Chave Própria Conectada: {AIProviders[config?.provider]?.nome || config?.provider}
                  </p>
                  <p className="text-[11px] text-[#5411B8]/80 mt-0.5">
                    Chave ativa: <span className="font-mono font-semibold">{config?.getMaskedKey()}</span>
                    {config?.mode==='cofre'&&<span className="ml-1">· Salva no cofre da conta</span>}
                  </p>
                </div>
              </div>
              <button
                onClick={handleRemove}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#6315D9] bg-[#F3EDFF] hover:bg-[#E7DBFD] transition-colors"
              >
                <Trash2 size={14} />
                <span>{config?.mode==='cofre'?'Esquecer chave':'Desconectar'}</span>
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#F3EDFF] border border-[#E2D9F7] flex items-start gap-3">
              <AlertCircle size={18} className="text-[#6315D9] shrink-0 mt-0.5" />
              <div className="text-xs text-[#25104A] leading-relaxed">
                <strong className="font-bold">Nenhuma chave conectada:</strong> O Rotina Docente opera exclusivamente com a sua chave pessoal. Para corrigir redações, conversar com agentes pedagógicos ou gerar atividades, conecte seu provedor abaixo.
              </div>
            </div>
          )}

          {/* 1. Escolha de Provedor */}
          <div>
            <label className="block text-xs font-bold text-[#25104a] uppercase tracking-wider mb-2.5 flex items-center gap-2">
              <Cpu size={14} className="text-[#6315d9]" />
              1. Selecione o Provedor de IA
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PROVEDORES_DISPONIVEIS.map((p) => {
                const isSelected = provider === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProvider(p.id)}
                    className={`p-3.5 rounded-2xl text-left border transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#6315d9] bg-[#f3edff] shadow-sm ring-2 ring-[#6315d9]/20'
                        : 'border-[#e2d9f7] bg-white hover:border-[#a9c9bc] hover:bg-[#f3edff]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-extrabold text-[#25104a]">{p.nome}</span>
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-[#6315d9]"></span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5b4b86] leading-snug line-clamp-2">
                        {p.descricao}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Campo de Chave de API */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#25104a] uppercase tracking-wider flex items-center gap-2">
                <Key size={14} className="text-[#6315d9]" />
                2. Chave de API ({currentProv.nome})
              </label>
              {currentProv.keyHelpUrl && (
                <a
                  href={currentProv.keyHelpUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-[#6315d9] hover:underline flex items-center gap-1"
                >
                  <span>{currentProv.keyHelpText || 'Obter chave'}</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>

            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={currentProv.keyPlaceholder}
                className="w-full px-4 py-3 pr-12 rounded-2xl bg-white border border-[#e2d9f7] text-sm text-[#25104a] placeholder-[#6e5f94] focus:outline-none focus:ring-2 focus:ring-[#6315d9]/30 focus:border-[#6315d9] font-mono transition-all"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5b4b86] hover:text-[#25104a] p-1.5"
                title={showKey ? 'Ocultar chave' : 'Mostrar chave'}
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="text-[11px] text-[#5b4b86] flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-[#6315D9]" />
              No modo temporário: Novas abas da mesma conta recuperam a conexão de outra aba conectada. Ao sair, desconectar ou fechar todas as abas, reconecte. A chave não é salva no perfil nem no armazenamento permanente; configurações antigas precisam ser reconectadas.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2D9F7] bg-[#F3EDFF] p-4 text-xs text-[#25104A]">
            <label className="flex items-center gap-2 font-bold">
              <input type="checkbox" checked={manterConectada} onChange={e=>setManterConectada(e.target.checked)} />
              Manter minha IA conectada nesta conta
            </label>
            <p className="mt-2">Com esta opção, a chave fica criptografada no servidor e pode ser usada após encerrar o navegador e entrar novamente. O navegador recebe somente a identificação mascarada. Para excluir uma chave já salva, use Esquecer chave. Uma conexão temporária não altera a chave salva.</p>
          </div>

          {config?.mode!=='cofre'&&(
            <div className="rounded-2xl border border-[#E2D9F7] p-4 text-xs text-[#25104A]">
              {consultandoCofre?<p>Consultando chave salva na conta...</p>:cofreSalvo?(
                <>
                  <p>Chave salva na conta: <strong>{cofreSalvo.getMaskedKey()}</strong>. Ela é independente da conexão temporária atual.</p>
                  <button type="button" onClick={handleEsquecerSalva} className="mt-2 rounded-xl border border-[#E2D9F7] px-3 py-2 font-bold">Esquecer chave salva</button>
                </>
              ):<p>Nenhuma chave salva foi carregada nesta janela. A conexão temporária atual permanece independente.</p>}
            </div>
          )}

          {/* 3. Seleção de Modelo */}
          <div>
            <label className="block text-xs font-bold text-[#25104a] uppercase tracking-wider mb-2 flex items-center gap-2">
              <Zap size={14} className="text-[#6315d9]" />
              3. Modelo Padrão
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-white border border-[#e2d9f7] text-sm text-[#25104a] font-semibold focus:outline-none focus:ring-2 focus:ring-[#6315d9]/30 focus:border-[#6315d9] transition-all cursor-pointer"
            >
              {currentProv.modelos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
          </div>

          {/* Feedback de Teste */}
          {resultadoVisivel && (
            <div
              className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-3 ${
                resultadoVisivel.ok
                  ? 'bg-[#F3EDFF] text-[#25104A] border border-[#E2D9F7]'
                  : 'bg-[#F3EDFF] text-[#25104A] border border-[#E2D9F7]'
              }`}
            >
              {resultadoVisivel.ok ? (
                <CheckCircle2 size={18} className="text-[#6315D9] shrink-0" />
              ) : (
                <AlertCircle size={18} className="text-[#6315D9] shrink-0" />
              )}
              <span className="flex-1">{resultadoVisivel.message}</span>
            </div>
          )}

          {/* Banner de Autonomia */}
          <div className="p-4 rounded-2xl bg-[#f3edff] border border-[#e2d9f7] text-xs text-[#5b4b86] leading-relaxed">
            <strong className="text-[#25104a]">Transparência total:</strong> O consumo de tokens e custos é cobrado diretamente na sua conta do provedor (Google, OpenAI, Anthropic, Maritaca ou OpenRouter). A plataforma não retém nenhuma taxa sobre seu saldo de IA.
          </div>
        </div>

        {/* Rodapé com Ações */}
        <div className="bg-[#f3edff] border-t border-[#e2d9f7] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || (!apiKey.trim() && config?.mode!=='cofre')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl border border-[#25104a]/20 hover:border-[#25104a] text-xs font-bold text-[#25104a] hover:bg-white transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {testing ? (
              <>
                <Loader2 size={14} className="animate-spin text-[#6315d9]" />
                <span>Testando conexão...</span>
              </>
            ) : (
              <>
                <Zap size={14} className="text-[#6315d9]" />
                <span>Testar Conexão</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-2xl text-xs font-bold text-[#5b4b86] hover:text-[#25104a] hover:bg-[#f3edff] transition-all"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !apiKey.trim()}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-2xl bg-[#6315d9] hover:bg-[#5411b8] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : saveSuccess ? (
                <>
                  <CheckCircle2 size={14} />
                  <span>Chave Salva!</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>Salvar Chave</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
