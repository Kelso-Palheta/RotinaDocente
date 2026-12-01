"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { db } from "@/lib/firebase";
import { useAIConfig } from "@/hooks/useAIConfig";
import { obterHeadersAutenticadosIA } from "@/utils/aiHeaders";
import {criarDocumentoVisual} from "@/dominio/adaptacoes/documentoVisual";
import { AlunoAdaptadoRepository } from "@/infraestrutura/adaptacoes/AlunoAdaptadoRepository";
import { AtividadeAdaptadaRepository } from "@/infraestrutura/adaptacoes/AtividadeAdaptadaRepository";
import { QuestaoAdaptadaRepository } from "@/infraestrutura/adaptacoes/QuestaoAdaptadaRepository";
import { ProvaAdaptadaRepository } from "@/infraestrutura/adaptacoes/ProvaAdaptadaRepository";
import { SeletorNecessidades } from "@/components/adaptacoes/SeletorNecessidades";
import { ModalAlunoPEI } from "@/components/adaptacoes/ModalAlunoPEI";
import { ModalBancoAtividades } from "@/components/adaptacoes/ModalBancoAtividades";
import { ModalImportarAtividadeTurma } from "@/components/adaptacoes/ModalImportarAtividadeTurma";
import { VisualizadorAtividadeAdaptada } from "@/components/adaptacoes/VisualizadorAtividadeAdaptada";
import { PainelBancoQuestoes } from "@/components/adaptacoes/PainelBancoQuestoes";
import { PainelMontadorProvas } from "@/components/adaptacoes/PainelMontadorProvas";
import { ModalConectarIA } from "@/components/ai/ModalConectarIA";
import { PainelRevisaoConteudoIA } from "@/components/ai/PainelRevisaoConteudoIA";
import PainelRevisaoArquivoIA from "@/components/ai/PainelRevisaoArquivoIA";
import {
  criarRascunhoRevisaoAdaptacoes,
  atualizarCampoCopiaRevisao,
  atualizarOpcoesRevisao,
  definirConfirmacaoRevisao,
  contextoBasePermaneceCompativel,
  construirPedidoExternoAdaptacoesRevisado,
  detectarAlertasLocaisIdentificacao,
} from "@/dominio/ai/revisaoConteudoIA";
import {
  adicionarRetanguloPagina,
  desfazerUltimoRetanguloPagina,
  removerRetanguloPagina,
  limparRetangulosPagina,
  definirZoomPagina,
  definirConfirmacaoPagina,
  solicitarRegeneracaoBitmapPagina,
  todasPaginasVisaoConfirmadas,
} from "@/dominio/ai/revisaoArquivoIA";
import {
  prepararArquivoLocalParaRevisao,
  liberarRecursosPreparacao,
} from "@/infraestrutura/documentos/preparacaoLocalArquivo";
import { enviarPaginasRevisadasParaOCR } from "@/aplicacao/ai/orquestradorOCRRevisado";
import { executarEdicaoERegeneracaoBitmap } from "@/aplicacao/ai/revisaoArquivoEdicao";
import { BadgeNecessidades } from "@/components/diario/SeletorNecessidadesDiario";
import { doc, getDoc } from "@/infraestrutura/consumo/firestoreCliente";
import { paraPerfilInclusivo, listarAlunosParaSeletor, filtrarAlunosComNecessidades } from "@/dominio/diario/AlunoDiario";
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Users,
  Key,
  BookOpen,
  FileEdit,
  Wand2,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Cpu,
  Layers,
  HeartHandshake,
  FolderOpen,
  ListOrdered,
  CheckSquare,
  Paperclip,
  Upload,
  FileText,
  X,
  Loader2,
  FileSpreadsheet,
} from "lucide-react";

export default function AdaptacoesPage() {
  const {user}=useAuth();
  if(!user)return <div className="p-8 text-[#25104a]">Faça login para abrir suas atividades adaptadas.</div>;
  return <AdaptacoesDaConta key={user.uid}/>;
}
function AdaptacoesDaConta() {
  const router = useRouter();
  const { user } = useAuth();
  const { temChave, provider, getAIHeaders } = useAIConfig();

  const repository = useMemo(() => {
    return new AlunoAdaptadoRepository({ firestoreDb: db });
  }, []);

  const atividadeRepo = useMemo(() => {
    return new AtividadeAdaptadaRepository({ firestoreDb: db });
  }, []);

  const questaoRepo = useMemo(() => {
    return new QuestaoAdaptadaRepository({ firestoreDb: db });
  }, []);

  const provaRepo = useMemo(() => {
    return new ProvaAdaptadaRepository({ firestoreDb: db });
  }, []);

  // Navegação por Abas Principais (RN-42)
  const [abaPrincipal, setAbaPrincipal] = useState("gerador"); // 'gerador' | 'banco_questoes' | 'montador_provas'
  const [questoesBanco, setQuestoesBanco] = useState([]);
  const [provasSalvas, setProvasSalvas] = useState([]);
  const [alunosPEI, setAlunosPEI] = useState([]);
  const [provaEmConstrucao, setProvaEmConstrucao] = useState({
    id: "",
    documentoVisualId:crypto.randomUUID(),
    titulo: "Avaliação Adaptada",
    disciplina: "Língua Portuguesa",
    anoEscolar: "8º Ano",
    instrucoes: "Leia com atenção cada questão. Utilize os apoios visuais quando necessário.",
    questoes: [],
    alunoId: "",
    alunoNome: "",
    necessidades: [],
    nivelSuporte: 1,
  });

  // Modais
  const [modalPEIAberto, setModalPEIAberto] = useState(false);
  const [modalPEIAbaInicial, setModalPEIAbaInicial] = useState("lista");
  const [modalBancoAberto, setModalBancoAberto] = useState(false);
  const [modalIAAberto, setModalIAAberto] = useState(false);
  const [modalImportarAtividadeTurmaAberto, setModalImportarAtividadeTurmaAberto] = useState(false);
  const [apenasAlunosComNecessidades, setApenasAlunosComNecessidades] = useState(true);
  const [atividadeTurmaImportadaAviso, setAtividadeTurmaImportadaAviso] = useState("");

  // Estado do formulário
  const [modo, setModo] = useState("adaptar"); // 'adaptar' | 'criar'
  const [conteudoBase, setConteudoBase] = useState("");
  const [tema, setTema] = useState("");
  const [disciplina, setDisciplina] = useState("Língua Portuguesa");
  const [anoEscolar, setAnoEscolar] = useState("8º Ano");
  const [habilidadeBNCC, setHabilidadeBNCC] = useState("");

  // Configuração de Questões (RN-37)
  const [quantidadeQuestoes, setQuantidadeQuestoes] = useState(5);
  const [adaptarTodasQuestoes, setAdaptarTodasQuestoes] = useState(true);
  const [tiposQuestoes, setTiposQuestoes] = useState([
    "multipla_escolha",
    "associacao",
    "verdadeiro_falso",
  ]);

  // Perfil do estudante selecionado ou avulso
  const [estudantePEI, setEstudantePEI] = useState(null);
  const [estudanteDiario, setEstudanteDiario] = useState(null);
  const [modalDiarioAberto, setModalDiarioAberto] = useState(false);
  const [turmasDiario, setTurmasDiario] = useState(null);
  const [turmaDiarioId, setTurmaDiarioId] = useState("");
  const [carregandoDiario, setCarregandoDiario] = useState(false);
  const [erroDiario, setErroDiario] = useState("");
  const [nomeAluno, setNomeAluno] = useState("");
  const [necessidades, setNecessidades] = useState([]);
  const [nivelSuporte, setNivelSuporte] = useState(1);
  const [hiperfoco, setHiperfoco] = useState("");
  const [observacoes, setObservacoes] = useState("");

  // Estado de execução
  const [gerando, setGerando] = useState(false);
  const [progressoMsg, setProgressoMsg] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);
  const [salvoNoBanco, setSalvoNoBanco] = useState(false);
  const [avisoRascunho,setAvisoRascunho]=useState("");
  const [revisaoIA, setRevisaoIA] = useState(null);
  const [copiaEnviadaMemoria, setCopiaEnviadaMemoria] = useState(null);
  const [arquivoAnexado, setArquivoAnexado] = useState(null);
  const [extraindoArquivo, setExtraindoArquivo] = useState(false);
  const [dragAtivo, setDragAtivo] = useState(false);
  const fileInputRef = useRef(null);
  const [revisaoArquivo, setRevisaoArquivo] = useState(null);
  const [enviandoOCR, setEnviandoOCR] = useState(false);
  const [erroOCR, setErroOCR] = useState("");
  const [progressoOCR, setProgressoOCR] = useState(null);
  const operacaoIARef = useRef(0);
  const operacaoEmVooRef = useRef(0);
  const operacaoArquivoSeqRef = useRef(0);
  const ocrArquivoEmVooRef = useRef(0);
  const edicaoArquivoSeqRef = useRef(0);
  const sessaoRevisaoRef = useRef(null);
  const abortArquivoRef = useRef(null);
  const contextoArquivoLocalRef = useRef(null);
  const timersProgressoRef = useRef([]);
  const uidAtualRef = useRef(user?.uid || null);

  const limparTimersProgressoIA = React.useCallback(() => {
    for (const timerId of timersProgressoRef.current) {
      clearTimeout(timerId);
    }
    timersProgressoRef.current = [];
  }, []);

  const limparRevisaoArquivo = React.useCallback(() => {
    operacaoArquivoSeqRef.current += 1;
    ocrArquivoEmVooRef.current = 0;
    edicaoArquivoSeqRef.current += 1;
    sessaoRevisaoRef.current = null;
    abortArquivoRef.current?.abort();
    abortArquivoRef.current = null;
    liberarRecursosPreparacao(contextoArquivoLocalRef.current);
    contextoArquivoLocalRef.current = null;
    setExtraindoArquivo(false);
    setRevisaoArquivo(null);
    setEnviandoOCR(false);
    setErroOCR("");
    setProgressoOCR(null);
  }, []);

  const invalidarOperacaoIA = React.useCallback(() => {
    operacaoIARef.current += 1;
    limparTimersProgressoIA();
    if (operacaoEmVooRef.current !== 0) {
      operacaoEmVooRef.current = 0;
      setGerando(false);
      setProgressoMsg("");
    }
    limparRevisaoArquivo();
    setRevisaoIA(null);
    setCopiaEnviadaMemoria(null);
  }, [limparTimersProgressoIA, limparRevisaoArquivo]);

  React.useEffect(() => {
    uidAtualRef.current = user?.uid || null;
    return () => {
      uidAtualRef.current = null;
      operacaoIARef.current += 1;
      operacaoEmVooRef.current = 0;
      operacaoArquivoSeqRef.current += 1;
      ocrArquivoEmVooRef.current = 0;
      edicaoArquivoSeqRef.current += 1;
      sessaoRevisaoRef.current = null;
      abortArquivoRef.current?.abort();
      abortArquivoRef.current = null;
      liberarRecursosPreparacao(contextoArquivoLocalRef.current);
      contextoArquivoLocalRef.current = null;
      limparTimersProgressoIA();
    };
  }, [user?.uid, limparTimersProgressoIA]);
  const contaRascunho=useRef(null);
  React.useEffect(()=>{
    const timer=setTimeout(()=>{
    if(!user?.uid || contaRascunho.current===user.uid)return;
    const trocouConta=Boolean(contaRascunho.current);
    contaRascunho.current=user.uid;
    if(trocouConta)invalidarOperacaoIA();
    setResultado(null);setTurmasDiario(null);setEstudantePEI(null);setEstudanteDiario(null);
    try{const raw=localStorage.getItem(`rd_adaptacoes_visual_v2_${user.uid}`);if(raw){const v=JSON.parse(raw);if(v?.versaoVisual===2){setResultado(v);setAvisoRascunho("Rascunho visual recuperado desta conta. Confira antes de publicar.");}}}catch{setAvisoRascunho("Não foi possível recuperar o rascunho local.");}
    },0);return()=>clearTimeout(timer);
  },[user?.uid, invalidarOperacaoIA]);
  React.useEffect(()=>{
    if(!user?.uid || resultado?.versaoVisual!==2)return;
    const timer=setTimeout(()=>{try{localStorage.setItem(`rd_adaptacoes_visual_v2_${user.uid}`,JSON.stringify(resultado));setAvisoRascunho("Rascunho visual salvo neste navegador.");}catch{setAvisoRascunho("Espaço local insuficiente. Mantenha a tela aberta e salve no banco ou baixe o rascunho.");}},750);
    return()=>clearTimeout(timer);
  },[user?.uid,resultado]);


  // Upload e extração de documentos PDF e Word (RN-40)
  const handleProcessarArquivo = async (file) => {
    if (!file) return;
    invalidarOperacaoIA();
    const tokenArquivo = ++operacaoArquivoSeqRef.current;
    const uidSnapshot = user?.uid || null;
    const mesmoArquivo = () =>
      tokenArquivo === operacaoArquivoSeqRef.current &&
      uidAtualRef.current === uidSnapshot;

    setExtraindoArquivo(true);
    setErro("");

    try {
      const prep = await prepararArquivoLocalParaRevisao(file, {
        finalidade: "documento",
      });
      if (!mesmoArquivo()) {
        liberarRecursosPreparacao(prep.contextoLocal);
        return;
      }

      if (prep.tipoResultado === "texto_local") {
        setConteudoBase(prep.textoLocal);
        setArquivoAnexado({
          nome: prep.fonte.nome,
          tamanhoBytes: prep.fonte.tamanhoBytes,
          tipo: prep.fonte.tipo,
          totalCaracteres: prep.fonte.totalCaracteres,
        });
      } else {
        contextoArquivoLocalRef.current = prep.contextoLocal;
        sessaoRevisaoRef.current = prep.sessao;
        setRevisaoArquivo({
          sessao: prep.sessao,
          contextoLocal: prep.contextoLocal,
          fonteArquivo: {
            nome: file.name || "documento",
            tamanhoBytes: file.size || 0,
            tipo: file.name?.split(".").pop()?.toLowerCase() || "imagem",
          },
        });
      }
    } catch (err) {
      if (mesmoArquivo()) {
        setErro(err.message || "Erro ao ler o documento anexado.");
      }
    } finally {
      if (tokenArquivo === operacaoArquivoSeqRef.current) {
        setExtraindoArquivo(false);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const atualizarEstadoLocalSessao = (transformar) => {
    const base = sessaoRevisaoRef.current || revisaoArquivo?.sessao;
    if (!base) return;
    const proxima = transformar(base);
    sessaoRevisaoRef.current = proxima;
    setRevisaoArquivo((atual) =>
      atual && atual.sessao.idSessao === base.idSessao
        ? { ...atual, sessao: proxima }
        : atual
    );
  };

  const handleEdicaoRevisaoArquivo = async (paginaId, transformar) => {
    if (!revisaoArquivo) return;
    const tokenOpSnapshot = operacaoArquivoSeqRef.current;
    const uidSnapshot = uidAtualRef.current || user?.uid || null;
    const contextoLocalSnapshot = revisaoArquivo.contextoLocal;

    await executarEdicaoERegeneracaoBitmap({
      baseSessao: sessaoRevisaoRef.current || revisaoArquivo.sessao,
      paginaId,
      transformar,
      contextoLocal: contextoLocalSnapshot,
      iniciarEdicao: () => ++edicaoArquivoSeqRef.current,
      obterSessaoAtual: () => sessaoRevisaoRef.current,
      aplicarSessao: (sessaoNova) => {
        sessaoRevisaoRef.current = sessaoNova;
        setRevisaoArquivo((atual) =>
          atual && atual.sessao.idSessao === sessaoNova.idSessao
            ? { ...atual, sessao: sessaoNova }
            : atual
        );
      },
      onErro: setErroOCR,
      ehEdicaoAtual: (tokenEdicao, idSessao) =>
        tokenEdicao === edicaoArquivoSeqRef.current &&
        operacaoArquivoSeqRef.current === tokenOpSnapshot &&
        uidAtualRef.current === uidSnapshot &&
        sessaoRevisaoRef.current?.idSessao === idSessao,
    });
  };

  const handleConfirmarOCR = async () => {
    const sessaoParaEnvio = sessaoRevisaoRef.current || revisaoArquivo?.sessao;
    if (
      !revisaoArquivo ||
      !sessaoParaEnvio ||
      !todasPaginasVisaoConfirmadas(sessaoParaEnvio) ||
      enviandoOCR ||
      ocrArquivoEmVooRef.current !== 0
    ) {
      return;
    }

    const tokenOp = ++operacaoArquivoSeqRef.current;
    ocrArquivoEmVooRef.current = tokenOp;
    const uidSnapshot = user?.uid || null;
    const controller = new AbortController();
    abortArquivoRef.current = controller;
    const mesmaOperacao = () =>
      ocrArquivoEmVooRef.current === tokenOp &&
      operacaoArquivoSeqRef.current === tokenOp &&
      uidAtualRef.current === uidSnapshot;

    const { fonteArquivo } = revisaoArquivo;
    setEnviandoOCR(true);
    setErroOCR("");
    setErro("");
    setProgressoOCR(null);

    try {
      const res = await enviarPaginasRevisadasParaOCR(sessaoParaEnvio, {
        signal: controller.signal,
        contaEsperada: uidSnapshot,
        onProgresso: (p) => {
          if (mesmaOperacao()) setProgressoOCR(p);
        },
      });
      if (!mesmaOperacao()) return;

      if (res.abortado) return;

      if (!res.concluido) {
        sessaoRevisaoRef.current = res.sessaoAtualizada;
        setRevisaoArquivo((atual) =>
          atual && atual.sessao.idSessao === sessaoParaEnvio.idSessao
            ? { ...atual, sessao: res.sessaoAtualizada }
            : atual
        );
        setErroOCR(
          res.erro ||
            "Falha parcial na extração OCR. Apenas as páginas pendentes serão reenviadas."
        );
        return;
      }

      const textoExtraido = res.textoFinal;
      if (!textoExtraido?.trim()) {
        throw new Error(
          "Nenhum texto pôde ser extraído do documento. Tente outra foto ou arquivo."
        );
      }

      setConteudoBase(textoExtraido);
      setArquivoAnexado({
        nome: fonteArquivo.nome,
        tamanhoBytes: fonteArquivo.tamanhoBytes,
        tipo: fonteArquivo.tipo,
        totalCaracteres: textoExtraido.trim().length,
      });
      limparRevisaoArquivo();
    } catch (err) {
      if (mesmaOperacao()) {
        setErroOCR(err.message || "Falha ao extrair texto das imagens revisadas.");
      }
    } finally {
      if (ocrArquivoEmVooRef.current === tokenOp) {
        ocrArquivoEmVooRef.current = 0;
        if (abortArquivoRef.current === controller) {
          abortArquivoRef.current = null;
        }
        setEnviandoOCR(false);
        setProgressoOCR(null);
      }
    }
  };

  const handleRemoverArquivo = () => {
    invalidarOperacaoIA();
    setArquivoAnexado(null);
    setConteudoBase("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Toggle de formato de questão
  const handleToggleTipoQuestao = (tipoId) => {
    setTiposQuestoes((prev) => {
      const proximos = prev.includes(tipoId)
        ? prev.filter((t) => t !== tipoId)
        : [...prev, tipoId];
      setRevisaoIA((atual) =>
        atual ? atualizarOpcoesRevisao(atual, { tiposQuestoes: proximos }) : null
      );
      return proximos;
    });
  };

  // Salvar no repositório persistente do professor (RN-38)
  const handleSalvarNoBanco = async (resultadoAtiv) => {
    try {
      const aSalvar = {
        ...resultadoAtiv,
        necessidades: resultadoAtiv.aluno?.necessidades || necessidades,
        alunoNome: resultadoAtiv.aluno?.nome || nomeAluno || estudantePEI?.nome || "Estudante",
        alunoId: estudantePEI?.id || estudanteDiario?.id || "",
        disciplina: resultadoAtiv.disciplina || disciplina,
        anoEscolar: resultadoAtiv.anoEscolar || anoEscolar,
        quantidadeQuestoes: Array.isArray(resultadoAtiv.atividadeAdaptada?.questoes)
          ? resultadoAtiv.atividadeAdaptada.questoes.length
          : quantidadeQuestoes,
      };
      if(!user?.uid)throw new Error("Faça login para salvar a atividade.");
      const salva=await atividadeRepo.salvarAtividade(user.uid, aSalvar);
      setResultado(salva);
      setSalvoNoBanco(true);
    } catch (err) {
      console.error("Erro ao salvar no banco:", err);
      throw err;
    }
  };

  // Carregamento de Questões, Provas e Alunos PEI (RN-42)
  React.useEffect(() => {
    const carregarDados = async () => {
      if(!user?.uid)return;
      try {
        const userId = user?.uid || "anonimo";
        const [qList, pList, aList] = await Promise.all([
          questaoRepo.listarQuestoes(userId),
          provaRepo.listarProvas(userId),
          repository.listarAlunos(userId),
        ]);
        setQuestoesBanco(qList);
        setProvasSalvas(pList);
        setAlunosPEI(aList);
      } catch (err) {
        console.warn("[AdaptacoesPage] Erro ao carregar dados do banco:", err);
      }
    };
    carregarDados();
  }, [user?.uid, questaoRepo, provaRepo, repository]);

  // Salvar / atualizar questão no banco
  const handleSalvarQuestaoNoBanco = async (questaoData) => {
    try {
      const userId = user?.uid || "anonimo";
      const salva = await questaoRepo.salvarQuestao(userId, questaoData);
      setQuestoesBanco((prev) => {
        const idx = prev.findIndex((q) => q.id === salva.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = salva;
          return copy;
        }
        return [salva, ...prev];
      });
    } catch (err) {
      console.error("Erro ao salvar questão:", err);
      alert("Erro ao salvar questão: " + err.message);
    }
  };

  // Salvar todas as questões de uma atividade gerada pela IA no banco de questões
  const handleSalvarQuestoesGeradasNoBanco = async (resultadoAtiv) => {
    try {
      const userId = user?.uid || "anonimo";
      const questoes = resultadoAtiv.atividadeAdaptada?.questoes || [];
      const formatadas = questoes.map((q, idx) => ({
        ...q,
        id: q.id || `q_ia_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        enunciado: q.enunciado || `Questão ${idx + 1}`,
        tipo: q.alternativas && q.alternativas.length > 0 ? "multipla_escolha" : "discursiva",
        alternativas: q.alternativas || [],
        gabarito: q.gabarito || "",
        apoioVisualDescricao: q.apoioVisualDescricao || "",
        imagemUrl: q.imagemUrl || "",
        scaffolding: q.dicaScaffolding || "",
        disciplina: resultadoAtiv.disciplina || disciplina,
        anoEscolar: resultadoAtiv.anoEscolar || anoEscolar,
        tema: resultadoAtiv.tema || tema,
        habilidadeBNCC: resultadoAtiv.habilidadeBNCC || habilidadeBNCC,
        necessidades: resultadoAtiv.aluno?.necessidades || necessidades,
        nivelSuporte: resultadoAtiv.aluno?.nivelSuporte || nivelSuporte,
        origem: "ia",
      }));

      const salvas = await questaoRepo.salvarQuestoesEmLote(userId, formatadas);
      setQuestoesBanco((prev) => [...salvas, ...prev]);
    } catch (err) {
      console.error("Erro ao salvar lote de questões:", err);
      throw err;
    }
  };

  // Salvar questão individual a partir do visualizador de atividade
  const handleSalvarQuestaoIndividualDoGerador = async (q, resultadoAtiv) => {
    try {
      const userId = user?.uid || "anonimo";
      const formatada = {
        ...q,
        id: q.id || `q_ia_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        enunciado: q.enunciado,
        tipo: q.alternativas && q.alternativas.length > 0 ? "multipla_escolha" : "discursiva",
        alternativas: q.alternativas || [],
        gabarito: q.gabarito || "",
        apoioVisualDescricao: q.apoioVisualDescricao || "",
        imagemUrl: q.imagemUrl || "",
        scaffolding: q.dicaScaffolding || "",
        disciplina: resultadoAtiv.disciplina || disciplina,
        anoEscolar: resultadoAtiv.anoEscolar || anoEscolar,
        tema: resultadoAtiv.tema || tema,
        habilidadeBNCC: resultadoAtiv.habilidadeBNCC || habilidadeBNCC,
        necessidades: resultadoAtiv.aluno?.necessidades || necessidades,
        nivelSuporte: resultadoAtiv.aluno?.nivelSuporte || nivelSuporte,
        origem: "ia",
      };
      const salva = await questaoRepo.salvarQuestao(userId, formatada);
      setQuestoesBanco((prev) => [salva, ...prev]);
    } catch (err) {
      console.error("Erro ao salvar questão individual:", err);
      throw err;
    }
  };

  // Excluir questão do banco
  const handleExcluirQuestao = async (questaoId) => {
    try {
      const userId = user?.uid || "anonimo";
      await questaoRepo.removerQuestao(userId, questaoId);
      setQuestoesBanco((prev) => prev.filter((q) => q.id !== questaoId));
      setProvaEmConstrucao((prev) => ({
        ...prev,
        questoes: (prev.questoes || []).filter((q) => q.id !== questaoId),
      }));
    } catch (err) {
      console.error("Erro ao excluir questão:", err);
    }
  };

  // Adicionar questão à prova
  const handleAdicionarQuestaoAProva = (questao) => {
    setProvaEmConstrucao((prev) => {
      const jaExiste = (prev.questoes || []).some((q) => q.id === questao.id);
      if (jaExiste) return prev;
      return {
        ...prev,
        disciplina: prev.questoes.length === 0 ? questao.disciplina || prev.disciplina : prev.disciplina,
        anoEscolar: prev.questoes.length === 0 ? questao.anoEscolar || prev.anoEscolar : prev.anoEscolar,
        questoes: [...(prev.questoes || []), {...questao,visual:{...questao.visual,aprovacao:null}}],
      };
    });
  };

  // Remover questão da prova
  const handleRemoverQuestaoDaProva = (questaoId) => {
    setProvaEmConstrucao((prev) => ({
      ...prev,
      questoes: (prev.questoes || []).filter((q) => q.id !== questaoId),
    }));
  };

  // Mover questão na prova (reordenação)
  const handleMoverQuestaoNaProva = (origemIdx, destinoIdx) => {
    setProvaEmConstrucao((prev) => {
      const lista = [...(prev.questoes || [])];
      if (origemIdx < 0 || origemIdx >= lista.length || destinoIdx < 0 || destinoIdx >= lista.length) {
        return prev;
      }
      const [removida] = lista.splice(origemIdx, 1);
      lista.splice(destinoIdx, 0, removida);
      return { ...prev, questoes: lista };
    });
  };

  // Salvar prova montada
  const handleSalvarProva = async (provaData) => {
    const userId = user?.uid || "anonimo";
    const salva = await provaRepo.salvarProva(userId, provaData);
    setProvasSalvas((prev) => {
      const idx = prev.findIndex((p) => p.id === salva.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = salva;
        return copy;
      }
      return [salva, ...prev];
    });
    setProvaEmConstrucao(salva);
  };

  // Carregar prova salva
  const handleCarregarProva = (provaData) => {
    invalidarOperacaoIA();
    setProvaEmConstrucao(provaData);
    setAbaPrincipal("montador_provas");
  };

  // Excluir prova salva
  const handleExcluirProva = async (provaId) => {
    const userId = user?.uid || "anonimo";
    await provaRepo.removerProva(userId, provaId);
    setProvasSalvas((prev) => prev.filter((p) => p.id !== provaId));
  };

  // Toggle de categoria no Seletor
  const handleToggleNecessidade = (id) => {
    setNecessidades((prev) => {
      const proximas = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (proximas.length === 0) {
        invalidarOperacaoIA();
      } else {
        setRevisaoIA((atual) =>
          atual ? atualizarOpcoesRevisao(atual, { necessidades: proximas }) : null
        );
      }
      return proximas;
    });
  };


  // Quando o professor escolhe um aluno do banco PEI
  const handleSelectAlunoPEI = (aluno) => {
    invalidarOperacaoIA();
    if (aluno.origem === "diario") {
      setEstudanteDiario({
        id: aluno.id || "",
        nome: aluno.nome || "",
        turmaNome: aluno.turmaNome || "",
      });
      setEstudantePEI(null);
    } else {
      setEstudantePEI(aluno);
      setEstudanteDiario(null);
    }
    setNomeAluno(aluno.nome || "");
    setNecessidades(aluno.necessidades || []);
    setNivelSuporte(aluno.nivelSuporte || 1);
    setHiperfoco(aluno.hiperfoco || "");
    setObservacoes(aluno.observacoes || "");
  };

  const handleLimparAlunoPEI = () => {
    invalidarOperacaoIA();
    setEstudantePEI(null);
    setEstudanteDiario(null);
    setNomeAluno("");
    setNecessidades([]);
    setNivelSuporte(1);
    setHiperfoco("");
    setObservacoes("");
  };

  // Ponte "Carregar do Diário" (RN-46): leitura única do doc de turmas
  const carregarTurmasDiario = React.useCallback(async () => {
    if (!user?.uid) {
      setErroDiario("Faça login para carregar as turmas do Diário.");
      return;
    }
    setCarregandoDiario(true);
    setErroDiario("");
    try {
      const snap = await getDoc(doc(db, "professores", user.uid, "turmas", "data"));
      if(contaRascunho.current!==user.uid)return;
      const turmas = snap.exists() && Array.isArray(snap.data()?.turmas) ? snap.data().turmas : [];
      setTurmasDiario(turmas);
      setTurmaDiarioId((prev) =>
        prev && turmas.some((t) => t.id === prev) ? prev : turmas[0]?.id || ""
      );
    } catch {
      setTurmasDiario(null);
      setErroDiario("Não foi possível carregar as turmas do Diário.");
    } finally {
      setCarregandoDiario(false);
    }
  },[user]);

  const handleAbrirDiario = () => {
    setModalDiarioAberto(true);
    if (turmasDiario === null || erroDiario) carregarTurmasDiario();
  };

  // Alunos do Diário unificados à lista do Banco de Alunos (RN-46)
  const alunosDiario = useMemo(
    () => listarAlunosParaSeletor(turmasDiario),
    [turmasDiario]
  );

  const handleAbrirBancoPEI = (aba) => {
    if (aba) setModalPEIAbaInicial(aba);
    setModalPEIAberto(true);
    if (turmasDiario === null && !erroDiario && !carregandoDiario) carregarTurmasDiario();
  };

  const handleSelecionarAlunoDiario = (opcao) => {
    const perfil = paraPerfilInclusivo(opcao.aluno);
    if (!perfil) return;
    invalidarOperacaoIA();
    setEstudantePEI(null);
    setEstudanteDiario({
      id: opcao.aluno.id || "",
      nome: perfil.nome,
      turmaNome: opcao.turmaNome,
    });
    setNomeAluno(perfil.nome);
    setNecessidades(perfil.necessidades);
    setNivelSuporte(perfil.nivelSuporte);
    setHiperfoco(perfil.hiperfoco);
    setObservacoes(perfil.observacoes);
    setModalDiarioAberto(false);
  };

  React.useEffect(()=>{const timer=setTimeout(()=>{if(user?.uid)carregarTurmasDiario();},0);return()=>clearTimeout(timer);},[user?.uid,carregarTurmasDiario]);

  const obterContextoBaseAdaptacoes = () => ({
    contaId: user?.uid || "",
    alunoId: estudanteDiario?.id || estudantePEI?.id || "",
    turmaId: turmaDiarioId || "",
    vinculoOrigem: estudanteDiario ? "diario" : estudantePEI ? "pei" : "avulso",
    arquivoNome: arquivoAnexado?.nome || "",
    modo,
  });

  const calcularQtdQuestoesEfetiva = (modoAlvo = modo, adaptarTodasAlvo = adaptarTodasQuestoes, qtdAlvo = quantidadeQuestoes) =>
    modoAlvo === "adaptar" && adaptarTodasAlvo
      ? "todas"
      : Math.max(1, Math.min(15, Number(qtdAlvo) || 5));

  // Abre prévia de revisão da cópia externa (sem chamadas externas)
  const handleGerar = (e) => {
    e.preventDefault();
    if (operacaoEmVooRef.current !== 0 || gerando) return;
    setErro("");

    if (extraindoArquivo) {
      setErro("Aguarde a leitura do material antes de gerar.");
      return;
    }
    if (!temChave) {
      setModalIAAberto(true);
      return;
    }

    if (necessidades.length === 0) {
      setErro("Selecione ao menos 1 necessidade específica ou deficiência para adaptar a atividade.");
      return;
    }

    if (modo === "adaptar" && !conteudoBase.trim()) {
      setErro("Insira ou cole o conteúdo da atividade original que deseja adaptar.");
      return;
    }

    if (modo === "criar" && !tema.trim()) {
      setErro("Informe o tema ou conteúdo para a criação da atividade adaptada.");
      return;
    }

    const qtdFinal = calcularQtdQuestoesEfetiva();
    setRevisaoIA(
      criarRascunhoRevisaoAdaptacoes({
        ...obterContextoBaseAdaptacoes(),
        versaoVisual: 2,
        conteudoBase,
        tema,
        habilidadeBNCC,
        disciplina,
        anoEscolar,
        quantidadeQuestoes: qtdFinal,
        tiposQuestoes,
        necessidades,
      })
    );
  };

  // Submissão efetiva somente da cópia revisada após confirmação explícita
  const handleConfirmarEnvioIA = async () => {
    if (operacaoEmVooRef.current !== 0 || gerando || extraindoArquivo) return;
    setErro("");

    if (!revisaoIA || !revisaoIA.confirmado) {
      setErro("Confirme a revisão da cópia textual antes de enviar ao provedor de IA.");
      return;
    }
    if (!contextoBasePermaneceCompativel(revisaoIA, obterContextoBaseAdaptacoes())) {
      invalidarOperacaoIA();
      setErro("O contexto ou modo da adaptação foi alterado. Revise novamente a cópia antes de enviar.");
      return;
    }

    const snapshotRevisao = revisaoIA;
    const contaOrigem = user?.uid || null;
    const alunoIdOrigem = estudanteDiario?.id || estudantePEI?.id || "";
    const turmaIdOrigem = turmaDiarioId || "";
    const nomeLocalOrigem = nomeAluno || (estudantePEI ? estudantePEI.nome : "Estudante");
    const necessidadesOrigem = [...necessidades];

    const opAtual = ++operacaoIARef.current;
    operacaoEmVooRef.current = opAtual;
    const operacaoAtiva = () =>
      operacaoEmVooRef.current === opAtual &&
      operacaoIARef.current === opAtual &&
      (uidAtualRef.current || null) === contaOrigem;

    limparTimersProgressoIA();
    setGerando(true);
    setProgressoMsg("Harmonizando diretrizes pedagógicas DUA...");

    let t1;
    let t2;
    try {
      const authHeaders = await obterHeadersAutenticadosIA({ contaEsperada: contaOrigem });
      if (!operacaoAtiva()) return;
      const headers = {
        "Content-Type": "application/json",
        ...authHeaders,
      };

      t1 = setTimeout(() => {
        if (operacaoAtiva()) {
          setProgressoMsg("Construindo apoios visuais, linguagem acessível e scaffolding...");
        }
      }, 1200);

      t2 = setTimeout(() => {
        if (operacaoAtiva()) {
          setProgressoMsg("Estruturando o Guia de Mediação Docente (RN-35)...");
        }
      }, 2500);
      timersProgressoRef.current = [t1, t2];

      const corpoExterno = construirPedidoExternoAdaptacoesRevisado(snapshotRevisao, {
        alunoLocal: {
          nome: nomeLocalOrigem,
          necessidades: necessidadesOrigem,
        },
        necessidades: necessidadesOrigem,
      });

      const res = await fetch("/api/adaptacoes/gerar", {
        method: "POST",
        headers,
        body: JSON.stringify(corpoExterno),
      });

      const data = await res.json();
      if (!operacaoAtiva()) return;

      if (!res.ok) {
        throw new Error(data.error || data.message || "Erro ao gerar adaptação.");
       }

      setCopiaEnviadaMemoria(snapshotRevisao.copiaExterna);
      setRevisaoIA(null);
      setResultado({
        ...criarDocumentoVisual(data),
        aluno: { ...data.aluno, id: alunoIdOrigem },
        turmaId: turmaIdOrigem,
      });
      setSalvoNoBanco(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (operacaoAtiva()) {
        setErro(err.message || "Falha na comunicação com o assistente de IA.");
      }
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      if (operacaoEmVooRef.current === opAtual) {
        operacaoEmVooRef.current = 0;
        timersProgressoRef.current = [];
        if ((uidAtualRef.current || null) === contaOrigem) {
          setGerando(false);
          setProgressoMsg("");
        }
      }
    }
  };

  return (
    <div className="arte-pagina min-h-screen text-[#25104a]">
      {/* Barra Superior / Header */}
      <header className="arte-barra-roxa sticky top-0 z-40 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-xl border border-[#e2d9f7] hover:border-[#6315d9]/40 hover:bg-[#f3edff] text-white hover:text-[#5411b8] transition-colors"
              title="Voltar ao Painel Principal"
            >
              <ArrowLeft size={18} />
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#f3edff] border border-[#e7dbfd] text-[#6315d9] flex items-center justify-center shadow-xs">
                <HeartHandshake size={20} />
              </div>
              <div>
                <h1 className="arte-titulo-cartaz text-base sm:text-lg leading-tight">
                  Atividades Adaptadas & Educação Inclusiva
                </h1>
                <p className="text-[11px] text-white/90">
                  Desenho Universal para a Aprendizagem (DUA) • LBI nº 13.146/2015
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Botão Banco de Atividades Adaptadas (RN-38) */}
            <button
              id="btn-abrir-banco-atividades"
              type="button"
              onClick={() => setModalBancoAberto(true)}
              className="px-3.5 py-1.5 rounded-xl border border-[#e2d9f7] hover:border-[#6315d9]/40 bg-white hover:bg-[#f3edff] text-xs font-bold text-[#25104a] hover:text-[#5411b8] transition-all flex items-center gap-1.5 shadow-2xs"
              title="Acessar o Banco de Atividades salvas e reaproveitar para novos alunos"
            >
              <FolderOpen size={15} className="text-[#6315d9]" />
              <span className="hidden sm:inline">Banco de</span> Atividades
            </button>

            {/* Botão Banco de Estudantes PEI */}
            <button
              id="btn-abrir-banco-pei"
              type="button"
              onClick={() => handleAbrirBancoPEI()}
              className="px-3.5 py-1.5 rounded-xl border border-[#e2d9f7] hover:border-[#6315d9]/40 bg-white hover:bg-[#f3edff] text-xs font-bold text-[#25104a] hover:text-[#5411b8] transition-all flex items-center gap-1.5 shadow-2xs"
            >
              <Users size={15} />
              <span className="hidden sm:inline">Banco de Alunos</span> PEI
            </button>

            {/* Status da Chave de IA */}
            <button
              id="btn-conectar-ia"
              type="button"
              onClick={() => setModalIAAberto(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                temChave
                  ? "bg-[#F3EDFF] border-[#E2D9F7] text-[#5411B8] hover:bg-[#E7DBFD]"
                  : "bg-[#F3EDFF] border-[#E2D9F7] text-[#25104A] hover:bg-[#E7DBFD]"
              }`}
            >
              <Cpu size={14} />
              <span className="hidden md:inline">
                {temChave ? `IA Conectada (${provider})` : "Conectar IA (BYOK)"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Barra de Abas Principais (RN-42) */}
      <div className="bg-white border-b border-[#e2d9f7] md:sticky md:top-16 z-30 print:hidden shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-2 py-2.5 overflow-x-auto">
          <div className="flex items-center gap-1.5 p-1 bg-[#f3edff] border border-[#e2d9f7] rounded-2xl">
            <button
              type="button"
              id="tab-nav-gerador"
              onClick={() => {
                if (abaPrincipal !== "gerador") {
                  invalidarOperacaoIA();
                  setAbaPrincipal("gerador");
                }
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                abaPrincipal === "gerador"
                  ? "bg-white text-[#6315d9] shadow-xs"
                  : "text-[#5b4b86] hover:text-[#25104a]"
              }`}
            >
              <Sparkles size={15} />
              Gerador DUA (IA)
            </button>

            <button
              type="button"
              id="tab-nav-banco-questoes"
              onClick={() => {
                if (abaPrincipal !== "banco_questoes") {
                  invalidarOperacaoIA();
                  setAbaPrincipal("banco_questoes");
                }
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                abaPrincipal === "banco_questoes"
                  ? "bg-white text-[#25104A] shadow-xs"
                  : "text-[#5b4b86] hover:text-[#25104a]"
              }`}
            >
              <BookOpen size={15} />
              Banco de Questões
              <span className="ml-1 px-1.5 py-0.5 rounded-md bg-[#E7DBFD] text-[#25104A] text-[10px] font-black">
                {questoesBanco.length}
              </span>
            </button>

            <button
              type="button"
              id="tab-nav-montador-provas"
              onClick={() => {
                if (abaPrincipal !== "montador_provas") {
                  invalidarOperacaoIA();
                  setAbaPrincipal("montador_provas");
                }
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                abaPrincipal === "montador_provas"
                  ? "bg-white text-[#5411B8] shadow-xs"
                  : "text-[#5b4b86] hover:text-[#25104a]"
              }`}
            >
              <FileText size={15} />
              Montador de Provas
              <span className="ml-1 px-1.5 py-0.5 rounded-md bg-[#E7DBFD] text-[#25104A] text-[10px] font-black">
                {(provaEmConstrucao.questoes || []).length}
              </span>
            </button>
          </div>

          {abaPrincipal === "gerador" && (provaEmConstrucao.questoes || []).length > 0 && (
            <button
              type="button"
              onClick={() => {
                invalidarOperacaoIA();
                setAbaPrincipal("montador_provas");
              }}
              className="text-xs font-bold text-[#5411B8] bg-[#F3EDFF] hover:bg-[#E7DBFD] border border-[#E2D9F7] px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 shrink-0"
            >
              <span>Ver Prova em Montagem ({provaEmConstrucao.questoes.length})</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Conteúdo Principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {avisoRascunho&&<div className="mb-4 text-xs p-3 rounded-xl border bg-[#F3EDFF] print:hidden" role="status">{avisoRascunho}{resultado&&<button type="button" className="ml-3 underline font-bold" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(resultado,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='rascunho-atividade-adaptada.json';link.click();URL.revokeObjectURL(url);}}>Baixar rascunho</button>}</div>}

        {abaPrincipal === "banco_questoes" && (
          <PainelBancoQuestoes
            questoes={questoesBanco}
            questoesNaProva={provaEmConstrucao.questoes || []}
            onAdicionarAProva={handleAdicionarQuestaoAProva}
            onRemoverDaProva={handleRemoverQuestaoDaProva}
            onSalvarQuestao={handleSalvarQuestaoNoBanco}
            onExcluirQuestao={handleExcluirQuestao}
            onNavegarParaMontador={() => setAbaPrincipal("montador_provas")}
          />
        )}

        {abaPrincipal === "montador_provas" && (
          <PainelMontadorProvas
            prova={provaEmConstrucao}
            onAtualizarProva={setProvaEmConstrucao}
            onMoverQuestao={handleMoverQuestaoNaProva}
            onRemoverQuestao={handleRemoverQuestaoDaProva}
            onSalvarProva={handleSalvarProva}
            onCarregarProva={handleCarregarProva}
            onExcluirProva={handleExcluirProva}
            provasSalvas={provasSalvas}
            alunosPEI={alunosPEI}
            configVisual={{professorId:user?.uid,temChave,getAIHeaders}}
            onNavegarParaBanco={() => setAbaPrincipal("banco_questoes")}
          />
        )}

        {abaPrincipal === "gerador" && (
          resultado ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between print:hidden">
                <button
                  id="btn-nova-adaptacao"
                  type="button"
                  onClick={() => {
                    setResultado(null);
                    setCopiaEnviadaMemoria(null);
                  }}
                  className="px-4 py-2 border border-[#e2d9f7] hover:border-[#6315d9]/40 bg-white text-[#25104a] rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-2xs"
                >
                  ← Fazer Nova Adaptação / Voltar ao Formulário
                </button>
                <span className="text-xs font-semibold text-[#5b4b86]">
                  Adaptação gerada com sucesso via DUA
                </span>
              </div>

              {copiaEnviadaMemoria && (
                <details className="rounded-2xl border border-[#e2d9f7] bg-[#f3edff]/60 p-3.5 text-xs print:hidden">
                  <summary className="cursor-pointer font-bold text-[#25104a]">
                    Cópia textual revisada enviada nesta geração (somente em memória)
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-[#25104a]">
                    {copiaEnviadaMemoria.conteudoBase || copiaEnviadaMemoria.tema}
                  </pre>
                </details>
              )}

              <VisualizadorAtividadeAdaptada
                resultado={resultado}
                onAtualizarResultado={novo=>{setResultado(novo);setSalvoNoBanco(false);}}
                onVoltar={() => setResultado(null)}
                onSalvarNoBanco={handleSalvarNoBanco}
                salvoNoBanco={salvoNoBanco}
                onAbrirBanco={() => setModalBancoAberto(true)}
                onSalvarQuestoesNoBanco={handleSalvarQuestoesGeradasNoBanco}
                onSalvarQuestaoIndividual={handleSalvarQuestaoIndividualDoGerador}
                onConectarIA={() => setModalIAAberto(true)}
                turmas={turmasDiario || []}
                user={user}
              />
            </div>
          ) : (
          <div className="space-y-8">
            {/* Banner Institucional DUA */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-[#25104a] to-[#3a1a73] text-white shadow-md relative overflow-hidden">
              <div className="relative z-10 max-w-2xl space-y-2">
                <span className="px-3 py-1 rounded-full bg-white/10 text-white/90 text-[11px] font-bold uppercase tracking-wider backdrop-blur-xs">
                  Inclusão Sem Rebaixamento Curricular (RN-31)
                </span>
                <h2 className="text-xl sm:text-2xl font-black leading-snug">
                  Crie atividades que potencializam as habilidades de cada estudante
                </h2>
                <p className="text-xs sm:text-sm text-[#B9A6EF] leading-relaxed">
                  O Desenho Universal para a Aprendizagem (DUA) adapta o formato de apresentação, os meios de expressão e os estímulos de engajamento, mantendo intacto o rigor conceitual exigido pela BNCC.
                </p>
              </div>
              <div className="absolute right-4 bottom-2 text-white/5 font-black text-9xl pointer-events-none select-none">
                DUA
              </div>
            </div>

            {/* Mensagem de Erro se houver */}
            {erro && (
              <div className="p-4 bg-[#F3EDFF] border border-[#E2D9F7] text-[#5411B8] text-xs rounded-2xl flex items-center gap-2.5 font-medium shadow-2xs animate-fadeIn">
                <AlertCircle size={18} className="flex-shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            <form onSubmit={handleGerar} className="space-y-8">
              {/* Card 1: Modo de Entrada (Adaptar existente vs Criar do zero) */}
              <div className="p-6 bg-white border border-[#e2d9f7] rounded-3xl shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e2d9f7]">
                  <div>
                    <h3 className="text-base font-bold text-[#25104a] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#6315d9]"></span>
                      1. Conteúdo da Atividade
                    </h3>
                    <p className="text-xs text-[#5b4b86]">
                      Escolha se deseja transformar uma atividade já existente ou criar uma nova do zero
                    </p>
                  </div>

                  {/* Tabs de Modo */}
                  <div className="flex bg-[#f3edff] p-1 rounded-2xl border border-[#e2d9f7]">
                    <button
                      id="tab-modo-adaptar"
                      type="button"
                      onClick={() => {
                        if (modo !== "adaptar") {
                          invalidarOperacaoIA();
                          setModo("adaptar");
                        }
                      }}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                        modo === "adaptar"
                          ? "bg-white text-[#5411b8] shadow-xs"
                          : "text-[#5b4b86] hover:text-[#25104a]"
                      }`}
                    >
                      <FileEdit size={14} />
                      Adaptar Existente
                    </button>
                    <button
                      id="tab-modo-criar"
                      type="button"
                      onClick={() => {
                        if (modo !== "criar") {
                          invalidarOperacaoIA();
                          setModo("criar");
                        }
                      }}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                        modo === "criar"
                          ? "bg-white text-[#5411b8] shadow-xs"
                          : "text-[#5b4b86] hover:text-[#25104a]"
                      }`}
                    >
                      <Wand2 size={14} />
                      Criar do Zero
                    </button>
                  </div>
                </div>

                {/* Campos Gerais: Disciplina e Ano */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#25104a] block mb-1">
                      Disciplina *
                    </label>
                    <input
                      type="text"
                      required
                      value={disciplina}
                      onChange={(e) => {
                        setDisciplina(e.target.value);
                        setRevisaoIA((atual) => (atual ? definirConfirmacaoRevisao(atual, false) : null));
                      }}
                      placeholder="Ex: Ciências, História, Matemática..."
                      className="w-full bg-[#f3edff] border border-[#e2d9f7] focus:bg-white focus:border-[#6315d9] rounded-xl px-3.5 py-2 text-xs text-[#25104a] outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#25104a] block mb-1">
                      Ano / Série Escolar *
                    </label>
                    <input
                      type="text"
                      required
                      value={anoEscolar}
                      onChange={(e) => {
                        setAnoEscolar(e.target.value);
                        setRevisaoIA((atual) => (atual ? definirConfirmacaoRevisao(atual, false) : null));
                      }}
                      placeholder="Ex: 6º Ano, 1º Ano EM..."
                      className="w-full bg-[#f3edff] border border-[#e2d9f7] focus:bg-white focus:border-[#6315d9] rounded-xl px-3.5 py-2 text-xs text-[#25104a] outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#25104a] block mb-1">
                      Habilidade BNCC (Opcional)
                    </label>
                    <input
                      type="text"
                      value={habilidadeBNCC}
                      onChange={(e) => {
                        setHabilidadeBNCC(e.target.value);
                        setRevisaoIA((atual) => (atual ? definirConfirmacaoRevisao(atual, false) : null));
                      }}
                      placeholder="Ex: EF07CI07, EM13LP01..."
                      className="w-full bg-[#f3edff] border border-[#e2d9f7] focus:bg-white focus:border-[#6315d9] rounded-xl px-3.5 py-2 text-xs text-[#25104a] outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Conteúdo específico por Modo */}
                {modo === "adaptar" ? (
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <label className="text-xs font-bold text-[#25104a] block">
                        Cole ou anexe a atividade original (textos, enunciados, questões): *
                      </label>

                      {/* Botões de Importação e Anexo de Documento */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          id="btn-importar-atividade-turma"
                          onClick={() => {
                            if (!turmasDiario) carregarTurmasDiario();
                            setModalImportarAtividadeTurmaAberto(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#f3edff] text-[#25104a] hover:bg-[#f3edff] hover:text-[#5411b8] border border-[#e2d9f7] hover:border-[#e7dbfd] transition-all cursor-pointer shadow-2xs"
                          title="Importar questões de uma atividade já cadastrada na turma"
                        >
                          <FolderOpen size={13} className="text-[#5b4b86]" />
                          Puxar da Turma
                        </button>

                        <input
                          ref={fileInputRef}
                          type="file"
                          id="upload-documento-atividade"
                          accept=".pdf,.docx,.doc,.txt,.md,.jpg,.jpeg,.png,.webp,.heic,.heif"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleProcessarArquivo(e.target.files[0]);
                            }
                          }}
                        />
                        <button
                          type="button"
                          id="btn-anexar-documento"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={extraindoArquivo}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#f3edff] text-[#5411b8] hover:bg-[#e7dbfd] border border-[#e7dbfd] transition-all cursor-pointer disabled:opacity-50 shadow-2xs"
                          title="Importar prova ou lista a partir de PDF, Word ou imagem"
                        >
                          {extraindoArquivo ? (
                            <>
                              <Loader2 size={13} className="animate-spin text-[#5411b8]" />
                              Extraindo texto...
                            </>
                          ) : (
                            <>
                              <Paperclip size={13} />
                              Anexar PDF, Word ou imagem
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {atividadeTurmaImportadaAviso && (
                      <div className="mb-3 p-3 rounded-2xl bg-[#F3EDFF] border border-[#E2D9F7] text-[#25104A] text-xs flex items-center justify-between gap-2 animate-fadeIn">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 size={16} className="text-[#6315D9] shrink-0" />
                          <span>{atividadeTurmaImportadaAviso}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAtividadeTurmaImportadaAviso("")}
                          className="text-[#6315D9] hover:text-[#25104A] p-1"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}


                    {/* Card de Documento Anexado com Sucesso */}
                    {arquivoAnexado && (
                      <div className="mb-3 p-3.5 rounded-2xl bg-gradient-to-r from-[#F3EDFF]/90 to-[#F3EDFF]/70 border border-[#E2D9F7]/80 flex items-center justify-between gap-3 shadow-2xs animate-fadeIn">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shadow-xs flex-shrink-0 ${
                              arquivoAnexado.tipo === "pdf"
                                ? "bg-[#6315D9] text-white"
                                : arquivoAnexado.tipo === "docx" || arquivoAnexado.tipo === "doc"
                                ? "bg-[#6315D9] text-white"
                                : "bg-[#6315D9] text-white"
                            }`}
                          >
                            {arquivoAnexado.tipo.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#25104a] truncate flex items-center gap-1.5">
                              <span>{arquivoAnexado.nome}</span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#E7DBFD] text-[#25104A]">
                                Extraído com sucesso
                              </span>
                            </p>
                            <p className="text-[11px] text-[#475569] mt-0.5">
                              {(arquivoAnexado.tamanhoBytes / 1024).toFixed(1)} KB •{" "}
                              {arquivoAnexado.totalCaracteres.toLocaleString()} caracteres lidos
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[11px] font-semibold text-[#5411B8] hover:text-[#25104A] underline px-2 py-1 rounded hover:bg-[#E7DBFD]/50 transition-colors"
                          >
                            Trocar
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoverArquivo}
                            className="p-1.5 rounded-xl hover:bg-white text-slate-400 hover:text-[#6315D9] transition-colors"
                            title="Remover anexo e limpar texto"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </div>
                    )}

                    {revisaoArquivo && (
                      <div className="mb-4">
                        <PainelRevisaoArquivoIA
                          revisao={revisaoArquivo.sessao}
                          contextoLocal={revisaoArquivo.contextoLocal}
                          ocupado={gerando}
                          enviandoOCR={enviandoOCR}
                          progressoOCR={progressoOCR}
                          erroOCR={erroOCR}
                          onAdicionarRetangulo={(pagId, rect) =>
                            handleEdicaoRevisaoArquivo(pagId, (s) =>
                              adicionarRetanguloPagina(s, pagId, rect)
                            )
                          }
                          onDesfazerRetangulo={(pagId) =>
                            handleEdicaoRevisaoArquivo(pagId, (s) =>
                              desfazerUltimoRetanguloPagina(s, pagId)
                            )
                          }
                          onRemoverRetangulo={(pagId, rectId) =>
                            handleEdicaoRevisaoArquivo(pagId, (s) =>
                              removerRetanguloPagina(s, pagId, rectId)
                            )
                          }
                          onLimparRetangulos={(pagId) =>
                            handleEdicaoRevisaoArquivo(pagId, (s) =>
                              limparRetangulosPagina(s, pagId)
                            )
                          }
                          onAlterarZoom={(pagId, z) =>
                            atualizarEstadoLocalSessao((s) =>
                              definirZoomPagina(s, pagId, z)
                            )
                          }
                          onAlternarConfirmacaoPagina={(pagId, conf) =>
                            atualizarEstadoLocalSessao((s) =>
                              definirConfirmacaoPagina(s, pagId, conf)
                            )
                          }
                          onRegerarBitmapPagina={(pagId) =>
                            handleEdicaoRevisaoArquivo(pagId, (s) =>
                              solicitarRegeneracaoBitmapPagina(s, pagId)
                            )
                          }
                          onConfirmarOCR={handleConfirmarOCR}
                          onCancelar={limparRevisaoArquivo}
                        />
                      </div>
                    )}


                    {/* Feedback de Carregamento / Extração */}
                    {extraindoArquivo && (
                      <div className="mb-3 p-3 rounded-2xl bg-[#F3EDFF] border border-[#E2D9F7] text-[#25104A] text-xs flex items-center gap-2.5 animate-pulse">
                        <Loader2 size={16} className="animate-spin text-[#6315D9] flex-shrink-0" />
                        <span className="font-medium">
                          Processando documento e extraindo questões (PDF/Word/imagem)... Aguarde um instante.
                        </span>
                      </div>
                    )}


                    {/* Dropzone discreta quando ainda não há arquivo nem texto */}
                    {!arquivoAnexado && !conteudoBase && !extraindoArquivo && (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragAtivo(true);
                        }}
                        onDragLeave={() => setDragAtivo(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragAtivo(false);
                          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                            handleProcessarArquivo(e.dataTransfer.files[0]);
                          }
                        }}
                        onClick={() => fileInputRef.current?.click()}
                        className={`mb-3 p-4 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
                          dragAtivo
                            ? "border-[#6315d9] bg-[#f3edff]"
                            : "border-[#e2d9f7] bg-[#f3edff] hover:bg-[#f3edff] hover:border-[#a9c9bc]"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-[#5b4b86]">
                          <Upload size={16} className="text-[#6315d9]" />
                          <span>
                            Arraste uma prova/lista em <strong>PDF</strong> ou <strong>Word (.docx)</strong> ou <strong>imagem</strong> aqui, ou clique para anexar
                          </span>
                        </div>
                      </div>
                    )}


                    <textarea
                      id="input-conteudo-base"
                      rows={6}
                      required={modo === "adaptar"}
                      value={conteudoBase}
                      onChange={(e) => {
                        setConteudoBase(e.target.value);
                        setRevisaoIA((atual) => (atual ? definirConfirmacaoRevisao(atual, false) : null));
                      }}
                      placeholder="Cole aqui o enunciado original da prova, lista de exercícios ou texto didático, ou anexe seu arquivo PDF, Word ou imagem no botão acima..."
                      className="w-full bg-[#f3edff] border border-[#e2d9f7] focus:bg-white focus:border-[#6315d9] rounded-2xl p-4 text-xs sm:text-sm text-[#25104a] outline-none resize-y transition-all leading-relaxed"
                    />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-[#5b4b86] mt-1.5">
                      <span>
                        {conteudoBase.trim()
                          ? `${conteudoBase.length.toLocaleString()} caracteres no editor • Você pode revisar ou editar o texto antes de enviar para a IA.`
                          : "PDF, Word, TXT (até 15MB) e JPG/PNG/WebP (até 7MB). Páginas escaneadas e imagens usam sua chave de IA."}
                      </span>
                      {conteudoBase.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            invalidarOperacaoIA();
                            setConteudoBase("");
                            setArquivoAnexado(null);
                          }}
                          className="text-[#5411b8] hover:underline self-start sm:self-auto"
                        >
                          Limpar campo
                        </button>
                      )}
                    </div>
                  </div>
                ) : (

                  <div>
                    <label className="text-xs font-bold text-[#25104a] block mb-1">
                      Tema / Conteúdo Central da Atividade *
                    </label>
                    <textarea
                      id="input-tema"
                      rows={3}
                      required={modo === "criar"}
                      value={tema}
                      onChange={(e) => {
                        setTema(e.target.value);
                        setRevisaoIA((atual) => (atual ? definirConfirmacaoRevisao(atual, false) : null));
                      }}
                      placeholder="Ex: Fontes renováveis de energia, Revolução Industrial, Operações com frações no cotidiano..."
                      className="w-full bg-[#f3edff] border border-[#e2d9f7] focus:bg-white focus:border-[#6315d9] rounded-2xl p-4 text-xs sm:text-sm text-[#25104a] outline-none resize-none transition-all leading-relaxed"
                    />
                  </div>
                )}

                {/* Composição da Prova / Quantidade de Questões (RN-37) */}
                <div className="pt-4 border-t border-[#e2d9f7] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-bold text-[#25104a] flex items-center gap-2">
                      <ListOrdered size={16} className="text-[#6315d9]" />
                      Quantidade de Questões da Atividade / Prova Completa (RN-37)
                    </label>
                    <span className="text-[11px] text-[#5b4b86]">
                      Monte listas de exercícios ou avaliações completas
                    </span>
                  </div>

                  {modo === "adaptar" ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-xs font-semibold text-[#25104a] cursor-pointer">
                          <input
                            type="radio"
                            name="adaptar_qtd"
                            checked={adaptarTodasQuestoes}
                            onChange={() => {
                              setAdaptarTodasQuestoes(true);
                              setRevisaoIA((atual) =>
                                atual
                                  ? atualizarOpcoesRevisao(atual, { quantidadeQuestoes: "todas" })
                                  : null
                              );
                            }}
                            className="text-[#6315d9] focus:ring-[#6315d9]"
                          />
                          <span>Adaptar todas as questões do conteúdo original</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs font-semibold text-[#25104a] cursor-pointer">
                          <input
                            type="radio"
                            name="adaptar_qtd"
                            checked={!adaptarTodasQuestoes}
                            onChange={() => {
                              setAdaptarTodasQuestoes(false);
                              setRevisaoIA((atual) =>
                                atual
                                  ? atualizarOpcoesRevisao(atual, {
                                      quantidadeQuestoes: calcularQtdQuestoesEfetiva("adaptar", false, quantidadeQuestoes),
                                    })
                                  : null
                              );
                            }}
                            className="text-[#6315d9] focus:ring-[#6315d9]"
                          />
                          <span>Definir quantidade específica de questões</span>
                        </label>
                      </div>

                      {!adaptarTodasQuestoes && (
                        <div className="flex items-center gap-2 pl-4">
                          {[1, 3, 5, 8, 10].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => {
                                setQuantidadeQuestoes(num);
                                setRevisaoIA((atual) =>
                                  atual ? atualizarOpcoesRevisao(atual, { quantidadeQuestoes: num }) : null
                                );
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                quantidadeQuestoes === num
                                  ? "bg-[#6315d9] text-white shadow-xs"
                                  : "bg-[#f3edff] border border-[#e2d9f7] text-[#5b4b86] hover:text-[#25104a]"
                              }`}
                            >
                              {num} {num === 1 ? "questão" : "questões"}
                            </button>
                          ))}
                          <input
                            type="number"
                            min="1"
                            max="15"
                            value={quantidadeQuestoes}
                            onChange={(e) => {
                              const novaQtd = Number(e.target.value) || 1;
                              setQuantidadeQuestoes(novaQtd);
                              setRevisaoIA((atual) =>
                                atual
                                  ? atualizarOpcoesRevisao(atual, {
                                      quantidadeQuestoes: calcularQtdQuestoesEfetiva("adaptar", false, novaQtd),
                                    })
                                  : null
                              );
                            }}
                            className="w-16 bg-[#f3edff] border border-[#e2d9f7] rounded-xl px-2 py-1.5 text-xs font-bold text-center text-[#25104a] outline-none"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {[1, 3, 5, 8, 10].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            setQuantidadeQuestoes(num);
                            setRevisaoIA((atual) =>
                              atual ? atualizarOpcoesRevisao(atual, { quantidadeQuestoes: num }) : null
                            );
                          }}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            quantidadeQuestoes === num
                              ? "bg-[#6315d9] text-white shadow-xs"
                              : "bg-[#f3edff] border border-[#e2d9f7] text-[#5b4b86] hover:text-[#25104a]"
                          }`}
                        >
                          {num} {num === 1 ? "questão" : "questões"}
                        </button>
                      ))}
                      <div className="flex items-center gap-1.5 ml-1">
                        <span className="text-[11px] text-[#5b4b86]">Outro:</span>
                        <input
                          type="number"
                          min="1"
                          max="15"
                          value={quantidadeQuestoes}
                          onChange={(e) => {
                            const novaQtd = Number(e.target.value) || 1;
                            setQuantidadeQuestoes(novaQtd);
                            setRevisaoIA((atual) =>
                              atual
                                ? atualizarOpcoesRevisao(atual, {
                                    quantidadeQuestoes: calcularQtdQuestoesEfetiva("criar", false, novaQtd),
                                  })
                                : null
                            );
                          }}
                          className="w-16 bg-[#f3edff] border border-[#e2d9f7] rounded-xl px-2 py-1.5 text-xs font-bold text-center text-[#25104a] outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Formatos / Tipos de Questões Aceitos */}
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-bold text-[#25104a] block">
                      Formatos Pedagógicos Priorizados (Ação & Expressão DUA):
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {[
                        { id: "multipla_escolha", label: "Múltipla Escolha (3 itens)", desc: "Distratores calibrados" },
                        { id: "associacao", label: "Associação / Colunas", desc: "Ligação direta de pares" },
                        { id: "verdadeiro_falso", label: "Verdadeiro ou Falso", desc: "Afirmações curtas (V/F)" },
                        { id: "discursiva_curta", label: "Discursiva com Apoio", desc: "Com início de resposta" },
                      ].map((tipo) => {
                        const ativo = tiposQuestoes.includes(tipo.id);
                        return (
                          <button
                            key={tipo.id}
                            type="button"
                            onClick={() => handleToggleTipoQuestao(tipo.id)}
                            className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2 ${
                              ativo
                                ? "bg-[#f3edff] border-[#6315d9]/40 text-[#25104a]"
                                : "bg-[#f3edff] border-[#e2d9f7] text-[#5b4b86] hover:border-[#B9A6EF]"
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-md border mt-0.5 flex items-center justify-center flex-shrink-0 transition-colors ${
                                ativo ? "bg-[#6315d9] border-[#6315d9] text-white" : "border-[#e2d9f7] bg-white"
                              }`}
                            >
                              {ativo && <CheckCircle2 size={12} />}
                            </div>
                            <div className="space-y-0.5">
                              <span className="text-xs font-bold block leading-tight">{tipo.label}</span>
                              <span className="text-[10px] text-[#5b4b86] block leading-tight">{tipo.desc}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Perfil do Estudante & Seletor de Necessidades DUA */}
              <div className="p-6 bg-white border border-[#e2d9f7] rounded-3xl shadow-2xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e2d9f7]">
                  <div>
                    <h3 className="text-base font-bold text-[#25104a] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#6315d9]"></span>
                      2. Perfil Inclusivo & Necessidades Específicas
                    </h3>
                    <p className="text-xs text-[#5b4b86]">
                      Selecione um estudante cadastrado ou monte a combinação de categorias desejada
                    </p>
                  </div>

                  {estudantePEI ? (
                    <div className="flex items-center gap-2 bg-[#f3edff] border border-[#e7dbfd] px-3 py-1.5 rounded-xl">
                      <span className="text-xs font-bold text-[#5411b8]">
                        PEI: {estudantePEI.nome}
                      </span>
                      <button
                        type="button"
                        onClick={handleLimparAlunoPEI}
                        className="text-[11px] text-[#5b4b86] hover:text-[#6315D9] underline font-semibold ml-1"
                      >
                        Desvincular
                      </button>
                    </div>
                  ) : estudanteDiario ? (
                    <div className="flex items-center gap-2 bg-[#f3edff] border border-[#e7dbfd] px-3 py-1.5 rounded-xl">
                      <span className="text-xs font-bold text-[#5411b8]">
                        Diário: {estudanteDiario.nome}
                      </span>
                      <button
                        type="button"
                        onClick={handleLimparAlunoPEI}
                        className="text-[11px] text-[#5b4b86] hover:text-[#6315D9] underline font-semibold ml-1"
                      >
                        Desvincular
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        id="btn-importar-alunos-card2"
                        onClick={() => handleAbrirBancoPEI("importacao")}
                        className="px-3 py-1.5 border border-[#e2d9f7] hover:border-[#6315d9]/40 bg-[#f3edff] hover:bg-white rounded-xl text-xs font-bold text-[#25104a] transition-colors flex items-center gap-1.5 shadow-2xs"
                        title="Fazer upload de planilha Excel ou CSV com nome dos alunos, turma e deficiências"
                      >
                        <FileSpreadsheet size={14} className="text-[#6315d9]" />
                        Importar Lista (Excel/CSV)
                      </button>
                      <button
                        type="button"
                        id="btn-carregar-banco-pei-card2"
                        onClick={() => handleAbrirBancoPEI("lista")}
                        className="px-3 py-1.5 border border-[#e2d9f7] hover:border-[#6315d9]/40 bg-[#f3edff] hover:bg-white rounded-xl text-xs font-bold text-[#25104a] transition-colors flex items-center gap-1.5 shadow-2xs"
                      >
                        <Users size={14} className="text-[#6315d9]" />
                        Carregar do Banco PEI
                      </button>
                      <button
                        type="button"
                        id="btn-carregar-diario-card2"
                        onClick={handleAbrirDiario}
                        className="px-3 py-1.5 border border-[#e2d9f7] hover:border-[#6315d9]/40 bg-[#f3edff] hover:bg-white rounded-xl text-xs font-bold text-[#25104a] transition-colors flex items-center gap-1.5 shadow-2xs"
                        title="Carregar o perfil inclusivo de um aluno já cadastrado no Diário Pedagógico (RN-46)"
                      >
                        <BookOpen size={14} className="text-[#6315d9]" />
                        Carregar do Diário
                      </button>
                    </div>
                  )}
                </div>


                {/* Nome do Estudante (opcional / pseudônimo) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#25104a] block mb-1">
                      Identificação do Estudante (Nome ou Iniciais LGPD)
                    </label>
                    <input
                      id="input-nome-aluno"
                      type="text"
                      value={nomeAluno}
                      onChange={(e) => {
                        setNomeAluno(e.target.value);
                        invalidarOperacaoIA();
                      }}
                      placeholder="Ex: Lucas S. (ou deixe em branco para Estudante)"
                      className="w-full bg-[#f3edff] border border-[#e2d9f7] focus:bg-white focus:border-[#6315d9] rounded-xl px-3.5 py-2 text-xs text-[#25104a] outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#25104a] block mb-1">
                      Observação Pedagógica Pontual (Opcional)
                    </label>
                    <input
                      type="text"
                      value={observacoes}
                      onChange={(e) => setObservacoes(e.target.value)}
                      placeholder="Ex: Apresenta sensibilidade a ruídos, prefere apoio visual..."
                      className="w-full bg-[#f3edff] border border-[#e2d9f7] focus:bg-white focus:border-[#6315d9] rounded-xl px-3.5 py-2 text-xs text-[#25104a] outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Seletor Multi-Select de Categorias, Nível de Suporte e Hiperfoco */}
                <SeletorNecessidades
                  selecionadas={necessidades}
                  onToggle={handleToggleNecessidade}
                  nivelSuporte={nivelSuporte}
                  onChangeNivelSuporte={setNivelSuporte}
                  hiperfoco={hiperfoco}
                  onChangeHiperfoco={setHiperfoco}
                />
              </div>

              {revisaoIA && (
                <PainelRevisaoConteudoIA
                  revisao={revisaoIA}
                  alertasLocais={detectarAlertasLocaisIdentificacao(revisaoIA.copiaExterna, {
                    nomeAluno: nomeAluno || estudantePEI?.nome || estudanteDiario?.nome || "",
                  })}
                  ocupado={gerando}
                  onEditarCampo={(campo, valor) =>
                    setRevisaoIA((atual) => atualizarCampoCopiaRevisao(atual, campo, valor))
                  }
                  onAlternarConfirmacao={(confirmado) =>
                    setRevisaoIA((atual) => definirConfirmacaoRevisao(atual, confirmado))
                  }
                  onConfirmarEnvio={handleConfirmarEnvioIA}
                  onCancelar={() => setRevisaoIA(null)}
                />
              )}

              {/* Botão de Disparo */}
              <div className="p-6 bg-white border border-[#e2d9f7] rounded-3xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-[#5b4b86] flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[#6315D9] flex-shrink-0" />
                  <span>
                    A atividade virá acompanhada automaticamente do{" "}
                    <strong className="text-[#25104a]">Guia de Mediação Docente</strong> para sua condução.
                  </span>
                </div>

                <button
                  id="btn-submeter-geracao"
                  type="submit"
                  disabled={gerando||extraindoArquivo}
                  className="w-full sm:w-auto px-8 py-3.5 bg-[#6315d9] hover:bg-[#5411b8] disabled:bg-[#6315d9]/60 text-white rounded-2xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {gerando ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{progressoMsg || "Processando..."}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      Gerar Atividade Adaptada DUA
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ))}
      </main>

      {/* Modal PEI */}
      <ModalAlunoPEI
        isOpen={modalPEIAberto}
        abaInicial={modalPEIAbaInicial}
        onClose={() => setModalPEIAberto(false)}
        repository={repository}
        userId={user?.uid || "anonimo"}
        onSelectAluno={handleSelectAlunoPEI}
        alunosDiario={alunosDiario}
      />

      {/* Seletor "Carregar do Diário" (RN-46) */}
      {modalDiarioAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#25104a]/40 backdrop-blur-sm"
          onClick={() => setModalDiarioAberto(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Carregar aluno do Diário Pedagógico"
        >
          <div
            className="bg-white rounded-2xl border border-[#e2d9f7] shadow-xl p-5 w-full max-w-lg max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-extrabold text-[#25104a]">Carregar do Diário</h3>
              <button
                type="button"
                onClick={() => setModalDiarioAberto(false)}
                aria-label="Fechar seletor do Diário"
                className="text-[#5b4b86] hover:text-[#5411b8] p-1 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-[11px] text-[#5b4b86] mb-4 leading-relaxed">
              Selecione a turma e o aluno: necessidades, nível de suporte, âncora de engajamento e
              observações serão preenchidos automaticamente (RN-46).
            </p>

            {carregandoDiario ? (
              <div className="flex items-center gap-2 text-xs text-[#5b4b86] py-6 justify-center">
                <Loader2 size={14} className="animate-spin" /> Carregando turmas do Diário...
              </div>
            ) : erroDiario ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-xs text-[#5411b8] font-semibold">{erroDiario}</p>
                <button
                  type="button"
                  onClick={carregarTurmasDiario}
                  className="px-4 py-2 btn-brand-primary rounded-xl text-white text-xs font-bold transition-all"
                >
                  Tentar novamente
                </button>
              </div>
            ) : !turmasDiario || turmasDiario.length === 0 ? (
              <p className="text-xs text-[#5b4b86] py-6 text-center">
                Nenhuma turma cadastrada no Diário.
              </p>
            ) : (
              <>
                <label
                  htmlFor="select-turma-diario"
                  className="block text-[11px] font-semibold text-[#6E5F94] uppercase tracking-wider mb-1"
                >
                  Turma
                </label>
                <select
                  id="select-turma-diario"
                  value={turmaDiarioId}
                  onChange={(e) => {
                    invalidarOperacaoIA();
                    setTurmaDiarioId(e.target.value);
                  }}
                  className="w-full bg-[#f3edff] border border-[#e2d9f7] rounded-xl px-3 py-2 text-xs text-[#25104a] outline-none focus:border-[#6315d9] focus:ring-2 focus:ring-[#6315d9]/25 transition-all mb-3"
                >
                  {turmasDiario.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome || t.id}
                    </option>
                  ))}
                </select>
                {(() => {
                  const opcoesTurma = listarAlunosParaSeletor(turmasDiario).filter(
                    (o) => o.turmaId === turmaDiarioId
                  );
                  const opcoesFiltradas = filtrarAlunosComNecessidades(
                    opcoesTurma.map((o) => o.aluno),
                    { apenasComNecessidades: apenasAlunosComNecessidades }
                  ).map((alunoFiltrado) =>
                    opcoesTurma.find((o) => o.aluno.id === alunoFiltrado.id || o.aluno.nome === alunoFiltrado.nome)
                  ).filter(Boolean);

                  return (
                    <div className="space-y-2">
                      {/* Filtro de AEE / Necessidades Específicas / CID (RN-61) */}
                      <div className="flex items-center justify-between px-3 py-2 bg-[#f3edff] border border-[#e2d9f7] rounded-xl">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#25104a] select-none">
                          <input
                            type="checkbox"
                            id="checkbox-filtro-necessidades"
                            checked={apenasAlunosComNecessidades}
                            onChange={(e) => setApenasAlunosComNecessidades(e.target.checked)}
                            className="rounded border-[#e2d9f7] text-[#6315d9] focus:ring-[#6315d9]"
                          />
                          <span>Mostrar apenas alunos com necessidades / CID</span>
                        </label>
                        <span className="text-[10px] font-semibold text-[#5b4b86]">
                          {opcoesFiltradas.length} aluno(s)
                        </span>
                      </div>

                      {opcoesFiltradas.length === 0 ? (
                        <div className="py-6 px-4 text-center space-y-2 bg-[#f3edff] rounded-2xl border border-dashed border-[#e2d9f7]">
                          <p className="text-xs font-bold text-[#25104a]">
                            {apenasAlunosComNecessidades
                              ? "Nenhum aluno com necessidades ou CID cadastrado nesta turma."
                              : "Nenhum aluno nesta turma."}
                          </p>
                          {apenasAlunosComNecessidades && opcoesTurma.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setApenasAlunosComNecessidades(false)}
                              className="text-xs text-[#5411b8] hover:underline font-bold"
                            >
                              Ver todos os {opcoesTurma.length} alunos da turma
                            </button>
                          )}
                        </div>
                      ) : (
                        <ul className="overflow-y-auto space-y-1.5 pr-1 max-h-[300px]">
                          {opcoesFiltradas.map((o) => (
                            <li key={o.aluno.id || o.aluno.nome}>
                              <button
                                type="button"
                                onClick={() => handleSelecionarAlunoDiario(o)}
                                className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#e2d9f7] hover:border-[#6315d9] hover:bg-[#f3edff] transition-all text-xs font-bold text-[#25104a] flex items-center justify-between gap-3 group"
                              >
                                <div className="space-y-1 min-w-0">
                                  <span className="group-hover:text-[#5411b8] transition-colors truncate block">
                                    {o.aluno.nome}
                                  </span>
                                  {Array.isArray(o.aluno.necessidades) && o.aluno.necessidades.length > 0 && (
                                    <div className="pt-0.5">
                                      <BadgeNecessidades necessidades={o.aluno.necessidades} />
                                    </div>
                                  )}
                                </div>
                                <span className="text-[10px] font-medium text-[#5b4b86] shrink-0">
                                  {Array.isArray(o.aluno.necessidades) && o.aluno.necessidades.length > 0
                                    ? `${o.aluno.necessidades.length} necessidade(s)`
                                    : "perfil regular"}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal Banco de Atividades Adaptadas (RN-38) */}
      <ModalBancoAtividades
        isOpen={modalBancoAberto}
        onClose={() => setModalBancoAberto(false)}
        repository={atividadeRepo}
        alunoRepository={repository}
        userId={user?.uid || "anonimo"}
        onCarregarAtividade={(ativ) => {
          invalidarOperacaoIA();
          setResultado(ativ);
          setSalvoNoBanco(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      {/* Modal Puxar Atividade da Turma (RN-60) */}
      <ModalImportarAtividadeTurma
        isOpen={modalImportarAtividadeTurmaAberto}
        onClose={() => setModalImportarAtividadeTurmaAberto(false)}
        turmas={turmasDiario || []}
        turmaSelecionadaId={turmaDiarioId}
        user={user}
        onImportarAtividade={({ tema: t, disciplina: d, anoEscolar: a, conteudoBase: c }) => {
          invalidarOperacaoIA();
          if (t) setTema(t);
          if (d) setDisciplina(d);
          if (a) setAnoEscolar(a);
          if (c) {
            setConteudoBase(c);
            setAtividadeTurmaImportadaAviso(
              `Atividade "${t || 'da turma'}" importada com sucesso! Selecione agora o estudante com deficiência para gerar a versão adaptada DUA.`
            );
          }
        }}
      />

      {/* Modal Conectar IA */}
      <ModalConectarIA
        isOpen={modalIAAberto}
        onClose={() => setModalIAAberto(false)}
      />
    </div>
  );
}
