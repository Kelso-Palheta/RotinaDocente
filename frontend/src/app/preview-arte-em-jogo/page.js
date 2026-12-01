'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CabecalhoPagina } from '@/components/ui/CabecalhoPagina';
import { CartaoSuperficie } from '@/components/ui/CartaoSuperficie';
import { BarraAcoes } from '@/components/ui/BarraAcoes';
import { RespostaForm } from '@/app/aluno/atividade/[id]/RespostaForm';
import { ConfirmacaoView } from '@/app/aluno/atividade/[id]/ConfirmacaoView';
import { FeedbackView } from '@/app/aluno/atividade/[id]/FeedbackView';
import { BimestreCard } from '@/components/aluno/BimestreCard';
import { TurmaView } from '@/components/diario/TurmaView';
import { BookOpen, Award, CheckCircle2, User, Clock, ArrowRight, Download, BarChart3, Layers } from 'lucide-react';

const DADOS_SINTETICOS_TURMA = {
  id: 'turma-3a',
  nome: '3º Ano A — Ensino Médio',
  anoLetivo: 2026,
  alunos: [
    { id: 'aluno-1', nome: 'Ana Beatriz da Silva', dataNascimento: '15/03/2008' },
    { id: 'aluno-2', nome: 'Bruno Henrique Oliveira', dataNascimento: '22/07/2008' },
    { id: 'aluno-3', nome: 'Carla Dias Mendonça', dataNascimento: '04/11/2007' },
    { id: 'aluno-4', nome: 'Diego Fernandes Lima', dataNascimento: '19/01/2008' },
  ],
  bimestres: {
    '1': {
      config: { mediaAprovacao: 6, maxSimulado: 10, pesoSimulado: 40, pesoAtividades: 60 },
      atividades: [
        { id: 'atv-1', nome: 'Vanguardas Europeias', max: 10 },
        { id: 'atv-2', nome: 'Semana de Arte Moderna', max: 10 },
      ],
      notas: {
        'aluno-1': { simulado: 8.5, 'atv-1': 9.0, 'atv-2': 9.5 },
        'aluno-2': { simulado: 6.0, 'atv-1': 7.0, 'atv-2': 6.5 },
        'aluno-3': { simulado: 9.5, 'atv-1': 10.0, 'atv-2': 9.0 },
        'aluno-4': { simulado: 4.5, 'atv-1': 5.0, 'atv-2': 5.5 },
      },
    },
    '2': {
      config: { mediaAprovacao: 6, maxSimulado: 10, pesoSimulado: 40, pesoAtividades: 60 },
      atividades: [{ id: 'atv-3', nome: 'Modernismo 2ª Fase', max: 10 }],
      notas: {
        'aluno-1': { simulado: 8.0, 'atv-3': 8.5 },
        'aluno-2': { simulado: 6.5, 'atv-3': 7.0 },
        'aluno-3': { simulado: 9.0, 'atv-3': 9.5 },
        'aluno-4': { simulado: 5.0, 'atv-3': 6.0 },
      },
    },
    '3': { config: { mediaAprovacao: 6 }, atividades: [], notas: {} },
    '4': { config: { mediaAprovacao: 6 }, atividades: [], notas: {} },
  },
};

const DADOS_SINTETICOS_ATIVIDADE = {
  id: 'atv-arte-1',
  titulo: 'Arte Moderna e Geometria: Ruptura e Sentido',
  notaMaxima: 10,
  dataEntrega: new Date(Date.now() + 86400000).toISOString(),
  questoes: [
    {
      id: 'q1',
      tipo: 'objetiva',
      enunciado: 'De que maneira as formas geométricas e a simplificação visual transformaram a representação artística no início do século XX?',
      notaMaxima: 5,
      scaffolding: 'Observe a relação entre forma abstrata e a intenção de romper com a cópia exata do real.',
      alternativas: [
        { id: 'A', texto: 'Simplificando as figuras para destacar ideias, ritmos e sensações visuais.' },
        { id: 'B', texto: 'Reproduzindo a realidade com detalhes fotográficos minuciosos.' },
        { id: 'C', texto: 'Substituindo a composição por ausência total de contraste cromático.' },
        { id: 'D', texto: 'Restringindo a criação à arte clássica do século XVII.' },
      ],
    },
    {
      id: 'q2',
      tipo: 'discursiva',
      enunciado: 'Explique a importância da Semana de Arte Moderna de 1922 para a construção de uma identidade artística brasileira.',
      notaMaxima: 5,
      scaffolding: 'Cite ao menos um artista participante e o conceito de assimilação crítica das correntes europeias.',
    },
  ],
};

const DADOS_SINTETICOS_ENTREGA = {
  activityId: 'atv-arte-1',
  alunoId: 'aluno-1',
  submittedAt: new Date().toISOString(),
  status: 'corrigido',
  notaFinal: 9.5,
  tipoCorrecao: 'ia',
  feedbackGeral: 'Excelente raciocínio e fundamentação teórica. Demonstrou pleno domínio sobre o movimento modernista e a renovação formal brasileira.',
  respostas: {
    q1: { tipo: 'objetiva', resposta: 'A' },
    q2: { tipo: 'discursiva', resposta: 'A Semana de 1922 propôs a antropofagia cultural: absorver as inovações das vanguardas europeias sem copiar passivamente, valorizando raízes e temas genuinamente nacionais.' },
  },
  resultados: {
    q1: { notaObtida: 5, notaMaxima: 5, correto: true, feedback: 'Alternativa correta! A simplificação geométrica priorizou o ritmo e o impacto sensorial.' },
    q2: { notaObtida: 4.5, notaMaxima: 5, feedback: 'Ótima articulação entre vanguardas e identidade cultural nacional. Argumentação sólida.' },
  },
};

function PreviewConteudo() {
  const searchParams = useSearchParams();
  const secao = searchParams.get('secao') || 'painel-docente';

  const abas = [
    { id: 'painel-docente', label: 'Painel Docente' },
    { id: 'tabela-diario', label: 'Tabela / Diário' },
    { id: 'atividade-abertura', label: '1. Atividade (Abertura)' },
    { id: 'atividade-confirmacao', label: '2. Envio Confirmado' },
    { id: 'atividade-devolutiva', label: '3. Devolutiva Aluno' },
    { id: 'relatorio-aluno', label: 'Relatório do Aluno' },
  ];

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#25104A] font-sans antialiased selection:bg-[#6315D9] selection:text-white">
      {/* Barra de Seleção de Telas */}
      <div className="bg-[#25104A] text-white px-4 py-3 border-b-2 border-[#6315D9]/40 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#FFE500]"></span>
            <span className="font-head font-extrabold text-sm tracking-wide text-white">
              Validação Visual — Design System &quot;Arte em Jogo&quot;
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {abas.map((a) => (
              <a
                key={a.id}
                href={`/preview-arte-em-jogo?secao=${a.id}`}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                  secao === a.id
                    ? 'bg-[#6315D9] text-white shadow-sm border border-[#FFE500]/50'
                    : 'bg-white/10 text-[#B9A6EF] hover:bg-white/20'
                }`}
              >
                {a.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* 1. PAINEL DOCENTE */}
      {secao === 'painel-docente' && (
        <div className="space-y-6">
          <CabecalhoPagina
            titulo="Hub Pedagógico"
            subtitulo="Planejamento, acompanhamento letivo e inteligência pedagógica em uma interface clara e organizada."
            badge="Painel do Docente"
            badgeCor="amarelo"
            acoes={
              <>
                <button className="btn-brand-ghost px-4 py-2 text-xs font-bold">Configurações</button>
                <button className="btn-brand-primary px-4 py-2 text-xs font-bold">+ Nova Atividade</button>
              </>
            }
          />
          <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <CartaoSuperficie titulo="Turmas Ativas" badge="2026" badgeCor="ciano" destaqueNumero="4">
                <p className="text-xs text-[#5B4B86]">128 alunos matriculados nas disciplinas regulares.</p>
              </CartaoSuperficie>
              <CartaoSuperficie titulo="Atividades do Bimestre" badge="2º Bim" badgeCor="amarelo" destaqueNumero="12">
                <p className="text-xs text-[#5B4B86]">3 aguardando correção ou devolutiva final.</p>
              </CartaoSuperficie>
              <CartaoSuperficie titulo="Média Geral" badge="Meta 6.0" badgeCor="lima" destaqueNumero="7.8">
                <p className="text-xs text-[#5B4B86]">Rendimento consolidado das 4 turmas do ciclo.</p>
              </CartaoSuperficie>
              <CartaoSuperficie titulo="Redações Corrigidas" badge="ENEM" badgeCor="rosa" destaqueNumero="64">
                <p className="text-xs text-[#5B4B86]">Devolutivas por competência disponíveis no portal.</p>
              </CartaoSuperficie>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-4">
                <CartaoSuperficie titulo="Próximas Entregas e Avaliações">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3.5 bg-[#FFFDF7] border border-[#E2D9F7] rounded-2xl hover:border-[#6315D9]/40 transition">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#6315D9]/10 text-[#6315D9] flex items-center justify-center font-bold">
                          <BookOpen size={18} />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-[#25104A]">Arte Moderna e Geometria</h4>
                          <p className="text-xs text-[#5B4B86]">3º Ano A — Prazo: amanhã, 23:59</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E7DBFD] text-[#25104A]">
                        28/32 entregues
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3.5 bg-[#FFFDF7] border border-[#E2D9F7] rounded-2xl hover:border-[#6315D9]/40 transition">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#00DDEB]/15 text-[#25104A] flex items-center justify-center font-bold">
                          <Layers size={18} />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-[#25104A]">Simulado ENEM — Linguagens</h4>
                          <p className="text-xs text-[#5B4B86]">Todas as turmas — 1º Bimestre</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#B9EF00] text-[#25104A]">
                        Concluído
                      </span>
                    </div>
                  </div>
                </CartaoSuperficie>
              </div>

              <CartaoSuperficie titulo="Atalhos Rápidos" superficie="suave">
                <div className="space-y-2">
                  <button className="w-full text-left p-3 rounded-xl bg-white border border-[#E2D9F7] hover:border-[#6315D9] font-bold text-xs flex items-center justify-between transition">
                    <span>Diário de Classe & Notas</span>
                    <ArrowRight size={14} className="text-[#6315D9]" />
                  </button>
                  <button className="w-full text-left p-3 rounded-xl bg-white border border-[#E2D9F7] hover:border-[#6315D9] font-bold text-xs flex items-center justify-between transition">
                    <span>Gerador de Atividades DUA</span>
                    <ArrowRight size={14} className="text-[#6315D9]" />
                  </button>
                  <button className="w-full text-left p-3 rounded-xl bg-white border border-[#E2D9F7] hover:border-[#6315D9] font-bold text-xs flex items-center justify-between transition">
                    <span>Aulão ao Vivo (Revisão)</span>
                    <ArrowRight size={14} className="text-[#6315D9]" />
                  </button>
                </div>
              </CartaoSuperficie>
            </div>
          </main>
        </div>
      )}

      {/* 2. TABELA / DIÁRIO */}
      {secao === 'tabela-diario' && (
        <div className="space-y-4">
          <CabecalhoPagina
            titulo="Diário de Classe"
            subtitulo="Turma 3º Ano A — Ensino Médio · Rendimento Bimestral e Frequência"
            badge="Tabela e Grade"
            badgeCor="ciano"
            acoes={
              <BarraAcoes
                acoesPrincipais={<button className="btn-brand-primary px-4 py-2 text-xs font-bold">+ Nova Atividade</button>}
                acoesSecundarias={<button className="btn-brand-ghost px-3 py-2 text-xs font-bold">Exportar PDF</button>}
              />
            }
          />
          <main className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
            <TurmaView
              turma={DADOS_SINTETICOS_TURMA}
              turmas={[DADOS_SINTETICOS_TURMA]}
              bimestre={1}
              user={{ uid: 'prof-demo' }}
              alunoInicialId="aluno-1"
              onSetNota={() => {}}
              onImportarSimulado={() => {}}
              onAddAtv={() => {}}
              onRemoveAtv={() => {}}
              onUpdateAtvMax={() => {}}
              onAddAlunos={() => {}}
              onRemoveAluno={() => {}}
              onRemoveAlunos={() => {}}
              onUpdateConfig={() => {}}
              onSetRecuperacao={() => {}}
              onClearAtividadesNota={() => {}}
              onClearAtividadesTurma={() => {}}
              onAddAlunoManual={() => {}}
              onUpdateAluno={() => {}}
              onRemoveTurma={() => {}}
              onClearSimuladoNota={() => {}}
              onClearSimuladoTurma={() => {}}
              onSalvarFrequencia={() => {}}
              onSalvarOcorrencias={() => {}}
              onPublicar={() => {}}
            />
          </main>
        </div>
      )}

      {/* 3. ATIVIDADE: ABERTURA & FORMULÁRIO */}
      {secao === 'atividade-abertura' && (
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          <div className="bg-[#FFFDF7] border border-[#E2D9F7] rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#E7DBFD] text-[#25104A] border border-[#B9A6EF]">
                Atividade Online · 3º Ano A
              </span>
              <span className="text-xs font-semibold text-[#5B4B86]">Prazo: 24h restantes</span>
            </div>
            <h1 className="font-head text-2xl font-extrabold text-[#25104A]">
              {DADOS_SINTETICOS_ATIVIDADE.titulo}
            </h1>
            <p className="text-xs text-[#5B4B86] mt-1">Estudante: Ana Beatriz da Silva</p>
          </div>

          <RespostaForm
            atividade={DADOS_SINTETICOS_ATIVIDADE}
            onSubmit={() => {}}
            loading={false}
            textos={[]}
          />
        </div>
      )}

      {/* 4. ATIVIDADE: ENVIO CONFIRMADO */}
      {secao === 'atividade-confirmacao' && (
        <div className="max-w-2xl mx-auto px-4 py-12">
          <ConfirmacaoView submittedAt={new Date().toISOString()} />
        </div>
      )}

      {/* 5. ATIVIDADE: DEVOLUTIVA / FEEDBACK */}
      {secao === 'atividade-devolutiva' && (
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          <CabecalhoPagina
            titulo="Devolutiva da Atividade"
            subtitulo="Confira suas respostas, pontuação e observações pedagógicas do professor."
            badge="Avaliação Concluída"
            badgeCor="lima"
            voltarUrl="/preview-arte-em-jogo?secao=atividade-abertura"
          />
          <FeedbackView
            entrega={DADOS_SINTETICOS_ENTREGA}
            atividade={DADOS_SINTETICOS_ATIVIDADE}
          />
        </div>
      )}

      {/* 6. RELATÓRIO DO ALUNO / BOLETIM */}
      {secao === 'relatorio-aluno' && (
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          <CabecalhoPagina
            titulo="Boletim de Rendimento"
            subtitulo="Estudante: Ana Beatriz da Silva · 3º Ano A"
            badge="Portal do Estudante"
            badgeCor="amarelo"
            acoes={
              <button className="btn-brand-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5">
                <Download size={14} />
                <span>Baixar Boletim em PDF</span>
              </button>
            }
          />

          {/* Cards dos Bimestres */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BimestreCard numero={1} turma={DADOS_SINTETICOS_TURMA} alunoId="aluno-1" />
            <BimestreCard numero={2} turma={DADOS_SINTETICOS_TURMA} alunoId="aluno-1" />
            <BimestreCard numero={3} turma={DADOS_SINTETICOS_TURMA} alunoId="aluno-1" />
            <BimestreCard numero={4} turma={DADOS_SINTETICOS_TURMA} alunoId="aluno-1" />
          </div>

          {/* Resumo Semestral e Anual */}
          <CartaoSuperficie titulo="Situação Acadêmica Anual" superficie="clara">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div className="p-3 bg-[#F3EDFF] rounded-2xl border border-[#E2D9F7]">
                <span className="text-[10px] font-bold text-[#5B4B86] uppercase tracking-wider block">1º Semestre</span>
                <p className="text-xl font-black font-mono text-green-600">17,40</p>
                <p className="text-xs font-bold text-green-600">Aprovado</p>
              </div>
              <div className="p-3 bg-[#F3EDFF] rounded-2xl border border-[#E2D9F7]">
                <span className="text-[10px] font-bold text-[#5B4B86] uppercase tracking-wider block">2º Semestre</span>
                <p className="text-xl font-black font-mono text-slate-500">—</p>
                <p className="text-xs font-bold text-slate-500">Em curso</p>
              </div>
              <div className="p-3 bg-[#F3EDFF] rounded-2xl border border-[#E2D9F7]">
                <span className="text-[10px] font-bold text-[#5B4B86] uppercase tracking-wider block">Total Anual</span>
                <p className="text-xl font-black font-mono text-green-600">17,40</p>
                <p className="text-xs font-bold text-slate-500">Meta: 50,00</p>
              </div>
            </div>
          </CartaoSuperficie>
        </div>
      )}
    </div>
  );
}

export default function PreviewArteEmJogoPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm font-bold">Carregando visualização...</div>}>
      <PreviewConteudo />
    </Suspense>
  );
}
