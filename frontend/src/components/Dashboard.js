"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { auth } from "@/lib/firebase";
import { AcessoAulaGamificada } from "@/components/aula-gamificada/AcessoAulaGamificada";
import { HUB_MODULES, PLANEJAMENTO_MODULE } from "@/config/modules";
import { temAcessoAoModulo } from "@/utils/hasModule";
import { PLANOS_CONFIG } from "@/config/planos";
import {
  BookOpen,
  PenTool,
  MessageSquare,
  ClipboardList,
  Lock,
  LogOut,
  X,
  User,
  Calendar,
  BarChart3,
  ArrowRight,
  Sparkles,
  Clock,
  Key,
  CheckCircle2,
  AlertCircle,
  Cpu,
  HeartHandshake,
} from "lucide-react";
import { ProfileModal } from "@/components/diario/ProfileModal";
import { ModalConectarIA } from "@/components/ai/ModalConectarIA";
import { useAIConfig } from "@/hooks/useAIConfig";
import { AIProviders } from "@/dominio/ai/AIProviders";

const ICON_MAP = {
  BookOpen,
  PenTool,
  MessageSquare,
  ClipboardList,
  Calendar,
  BarChart3,
  Clock,
  HeartHandshake,
};

function Toast({ message, onClose }) {
  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-bounce"
      style={{ animationDuration: "0.4s" }}
    >
      <div className="flex items-center gap-3 px-5 py-3 rounded-2xl text-sm font-semibold shadow-2xl bg-[#25104a] text-white border border-white/10">
        <Lock size={16} className="text-[#B9A6EF]" />
        <span>{message}</span>
        <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100 transition-opacity">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

function BotaoConsumoAdmin({ user, onAbrir }) {
  const [estado, setEstado] = useState({ uid: null, ok: false });
  const uid = user?.uid;
  const autorizado = Boolean(uid && !user?.isDjango && estado.uid === uid && estado.ok);

  useEffect(() => {
    if (!uid || user?.isDjango) return;
    let ativo = true;
    const ctrl = new AbortController();
    (async () => {
      try {
        const atual = auth?.currentUser;
        if (!atual || atual.uid !== uid) return;
        const token = await atual.getIdToken();
        if (!ativo) return;
        const res = await fetch("/api/admin/consumo?verificar=1", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: ctrl.signal,
        });
        if (ativo) setEstado({ uid, ok: res.ok });
      } catch {
        if (ativo) setEstado({ uid, ok: false });
      }
    })();
    return () => {
      ativo = false;
      ctrl.abort();
    };
  }, [uid, user?.isDjango]);

  if (!autorizado) return null;
  return (
    <button
      onClick={onAbrir}
      className="rounded-xl px-3 py-2 text-sm font-semibold bg-white/10 text-white border border-white/15"
    >
      Consumo
    </button>
  );
}

export default function Dashboard() {
  const { user, perfil, creditos, logout } = useAuth();
  const router = useRouter();
  const [toast, setToast] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);

  const { config, temChave } = useAIConfig();

  const planoAtivoId = perfil?.plano || creditos?.tipo_plano || "gratuito";
  const planoInfo = PLANOS_CONFIG[planoAtivoId] || PLANOS_CONFIG.gratuito;

  const handleCardClick = (mod) => {
    const temAcesso = mod.id === PLANEJAMENTO_MODULE.id || temAcessoAoModulo(perfil, mod.id);
    if (temAcesso) {
      router.push(mod.path);
    } else {
      setToast(
        `O módulo "${mod.nome}" não faz parte do seu plano atual. Faça upgrade para desbloquear.`
      );
    }
  };

  const provAtivo = config?.provider ? AIProviders[config.provider] : null;

  return (
    <div className="arte-pagina min-h-screen text-[#25104a] font-sans flex flex-col selection:bg-[#6315d9] selection:text-white">
      {/* Header Superior Navy */}
      <header className="arte-barra-roxa px-4 sm:px-8 py-4 shadow-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto w-full flex flex-wrap items-center justify-between gap-2">
          {/* Logo Rotina Docente */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#6315d9] flex items-center justify-center text-white shadow-md">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c0 1.1 2.7 2 6 2s6-.9 6-2v-5" />
              </svg>
            </div>
            <div>
              <h1 className="font-head text-xl font-extrabold tracking-tight text-white leading-none">
                Rotina<span className="text-[#B9A6EF]">Docente</span>
              </h1>
              <p className="text-xs text-white/60 mt-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6315D9]"></span>
                Olá, {perfil?.nome || "Professor(a)"}
              </p>
            </div>
          </div>

          {/* Ações de Usuário & Botão Conectar IA */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
            {/* Botão Conectar IA / Status da Chave */}
            <button
              onClick={() => setShowAIModal(true)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                temChave
                  ? "bg-[#6315D9]/15 text-[#B9A6EF] border border-[#6315D9]/30 hover:bg-[#6315D9]/25"
                  : "bg-[#6315d9] text-white hover:bg-[#5411b8] shadow-md hover:shadow-lg animate-pulse"
              }`}
              title="Configurar Chave de Inteligência Artificial"
            >
              <Key size={15} />
              <span className="hidden sm:inline">
                {temChave ? `IA: ${provAtivo?.nome || "Conectada"}` : "Conectar IA"}
              </span>
              <span className="sm:hidden">
                {temChave ? "IA Ativa" : "Conectar IA"}
              </span>
            </button>

            {!user?.isDjango && <BotaoConsumoAdmin user={user} onAbrir={() => router.push("/admin/consumo")} />}
            <button
              onClick={() => setShowProfile(true)}
              aria-label="Perfil"
              className="flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white/10 text-white border border-white/15 hover:bg-white/15 transition-all"
            >
              <User size={15} className="text-[#B9A6EF]" />
              <span className="hidden sm:inline">Perfil</span>
            </button>
            <button
              onClick={logout}
              aria-label="Sair"
              className="flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white/10 text-white border border-white/15 hover:bg-[#5411b8] hover:border-[#5411b8] transition-all"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal do Hub */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-8 py-8 space-y-8">
        {/* Banner de Boas-Vindas com Status de IA & Plano */}
        <div className="arte-banner-festival arte-cartaz p-6 sm:p-8 text-white shadow-xl border border-[#25104a]/20 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 relative z-10 max-w-2xl">
            <div className="arte-selo inline-flex items-center gap-1.5">
              <Sparkles size={12} />
              <span>Painel do Docente</span>
            </div>
            <h2 className="arte-titulo-cartaz font-head text-2xl sm:text-4xl text-white">
              Seu Hub Pedagógico com Inteligência Artificial
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">
              Toda a sua rotina letiva em 1 clique. Planeje aulas, gere atividades e corrija redações com a sua própria API de IA de preferência.
            </p>

            {/* Aviso de Chave BYOK */}
            <div className="pt-1">
              {temChave ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#6315D9]/15 border border-[#6315D9]/30 text-xs text-[#B9A6EF] font-semibold">
                  <CheckCircle2 size={14} />
                  <span>
                    Chave própria conectada: <strong className="text-white">{provAtivo?.nome}</strong> ({config?.getMaskedKey()})
                  </span>
                  <button
                    onClick={() => setShowAIModal(true)}
                    className="ml-2 text-white/80 hover:text-white underline text-[11px]"
                  >
                    Gerenciar
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#6315d9]/20 border border-[#6315d9]/40 text-xs text-white font-semibold">
                  <AlertCircle size={15} className="text-[#B9A6EF]" />
                  <span>
                    Nenhuma chave de IA conectada.
                  </span>
                  <button
                    onClick={() => setShowAIModal(true)}
                    className="ml-2 px-2.5 py-1 rounded-lg bg-[#6315d9] hover:bg-[#5411b8] text-white font-extrabold text-[11px] shadow-sm transition-all cursor-pointer"
                  >
                    Conectar agora
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="relative z-10 shrink-0 w-full md:w-auto">
            <div className="px-5 py-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md space-y-2.5 min-w-[240px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-white/60 font-bold uppercase tracking-wider">
                  Plano Ativo
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[#6315d9]/20 text-[#B9A6EF] border border-[#6315d9]/30">
                  {planoInfo.tag}
                </span>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="text-white/80">Provedor de IA</span>
                  <span className="text-white font-extrabold text-sm">
                    {temChave ? provAtivo?.nome : "Desconectado"}
                  </span>
                </div>

                <div className="text-[11px] text-white/60">
                  {temChave ? (
                    <span className="flex items-center gap-1 text-[#B9A6EF]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6315D9]"></span>
                      Operando com cota própria
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[#B9A6EF]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6315D9]"></span>
                      Requer chave para recursos IA
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <AcessoAulaGamificada />
        {(temAcessoAoModulo(perfil, "atividades") || temAcessoAoModulo(perfil, "planejamento")) && (
          <div className="rounded-2xl border border-[#e2d9f7] bg-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div>
              <h3 className="font-head font-bold text-sm text-[#25104a]">Central de Avaliações e Formulários</h3>
              <p className="text-xs text-[#5b4b86]">Crie formulários pedagógicos, escalas e autoavaliações sem nota oficial.</p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/avaliacoes')}
              className="btn-brand-primary px-4 py-2 rounded-xl text-xs font-bold"
            >
              Abrir Central de Avaliações
            </button>
          </div>
        )}

        {/* Seção de Módulos */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-head text-base font-bold text-[#25104a] uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-4 bg-[#6315d9] rounded-full"></span>
              Ferramentas Disponíveis
            </h3>
            <span className="text-xs font-semibold text-[#5b4b86]">
              {HUB_MODULES.length} módulos ativos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {HUB_MODULES.map((mod, indice) => {
              const temAcesso = mod.id === PLANEJAMENTO_MODULE.id || temAcessoAoModulo(perfil, mod.id);
              const Icon = ICON_MAP[mod.icon] || BookOpen;

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleCardClick(mod)}
                  data-acento={indice % 4}
                  className={`arte-ferramenta p-5 rounded-2xl text-left bg-white border border-[#e2d9f7] shadow-sm transition-all duration-300 relative group flex flex-col justify-between min-h-[175px] ${
                    temAcesso
                      ? "hover:shadow-xl hover:border-[#6315d9]/40 hover:-translate-y-1 cursor-pointer"
                      : "opacity-50 cursor-not-allowed bg-[#f3edff]"
                  }`}
                >
                  {/* Badge de Cadeado */}
                  {!temAcesso && (
                    <div className="absolute top-4 right-4 p-2 rounded-xl bg-[#f3edff] text-[#5b4b86]">
                      <Lock size={16} />
                    </div>
                  )}

                  <div className="space-y-4">
                    {/* Ícone com Fundo Rosa Suave */}
                    <div className="w-12 h-12 rounded-2xl bg-[#f3edff] border border-[#e7dbfd] text-[#6315d9] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                      <Icon size={24} />
                    </div>

                    {/* Título e Descrição */}
                    <div>
                      <h4 className="font-head font-bold text-lg text-[#25104a] group-hover:text-[#6315d9] transition-colors">
                        {mod.nome}
                      </h4>
                      <p className="text-xs text-[#5b4b86] mt-1.5 leading-relaxed">
                        {mod.descricao}
                      </p>
                    </div>
                  </div>

                  {/* Ação Inferior */}
                  {temAcesso && (
                    <div className="pt-4 border-t border-[#e2d9f7]/60 flex items-center justify-between text-xs font-bold text-[#6315d9]">
                      <span>Abrir ferramenta</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Toast */}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Modal de Perfil */}
      {showProfile && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfile(false)}
          onOpenAIModal={() => {
            setShowProfile(false);
            setShowAIModal(true);
          }}
        />
      )}

      {/* Modal de Conectar Chave de IA (BYOK) */}
      <ModalConectarIA
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
      />
    </div>
  );
}
