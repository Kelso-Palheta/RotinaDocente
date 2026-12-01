'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { EstadoVazio } from '@/components/ui/EstadoVazio';
import { anoLetivoTurma } from '@/dominio/diario/evolucao';
import { RenderTextoSeguro } from './RenderTextoSeguro';
import { criarSala, gerarRequestId } from './api';
import { GerirSalaBotoes } from './GerirSalaBotoes';
import {
  FASES_ROTULO,
  MODALIDADES_PADRAO,
  classeDificuldade,
  mesclarModalidades,
  obterModalidadeInfo,
  questaoCompativelComModalidade,
  resolverRequestIdOperacao,
  rotuloDificuldade,
  rotuloTipoQuestao,
} from './constantes';

export function PrepararSala({
  modalidadesServidor = null,
  turmas = [],
  contextoAvaliacao = null,
  questoes = [],
  salas = [],
  modalidadeInicial = 'quiz',
  questaoIdsIniciais = [],
  planoInicial = null,
  obterToken,
  onSalaCriada,
}) {
  const formId = useId();
  const modalidades = useMemo(() => mesclarModalidades(modalidadesServidor), [modalidadesServidor]);

  const anosDisponiveis = useMemo(() => {
    if (Array.isArray(contextoAvaliacao?.anos) && contextoAvaliacao.anos.length > 0) {
      return contextoAvaliacao.anos;
    }
    const mapa = new Map();
    for (const t of turmas) {
      const ano = anoLetivoTurma(t);
      const id = ano ? String(ano) : 'legado';
      mapa.set(id, ano ? String(ano) : 'Legado (ano não informado)');
    }
    return [...mapa.entries()].map(([id, rotulo]) => ({ id, rotulo }));
  }, [contextoAvaliacao, turmas]);

  const turmasContexto = useMemo(() => {
    if (Array.isArray(contextoAvaliacao?.turmas) && contextoAvaliacao.turmas.length > 0) {
      return contextoAvaliacao.turmas;
    }
    return turmas;
  }, [contextoAvaliacao, turmas]);

  const [titulo, setTitulo] = useState(planoInicial?.titulo || '');
  const [trechosNatacao, setTrechosNatacao] = useState(5);
  const [semCronometro, setSemCronometro] = useState(false);
  const [plataforma, setPlataforma] = useState(planoInicial?.experiencia === 'plataforma');
  const [resgate, setResgate] = useState(planoInicial?.experiencia === 'resgate');
  const [desafioFinal, setDesafioFinal] = useState(false);
  const [modalidade, setModalidade] = useState(modalidadeInicial || MODALIDADES_PADRAO[0].id);
  const [formatoParticipacao, setFormatoParticipacao] = useState(() => {
    const info = obterModalidadeInfo(modalidadeInicial || MODALIDADES_PADRAO[0].id, modalidadesServidor);
    return info.formatoPadrao || 'individual';
  });
  const [modoRespostaGrupo, setModoRespostaGrupo] = useState('individual');
  const [dueloParticipantes, setDueloParticipantes] = useState(['', '']);
  const [criterioColetivo, setCriterioColetivo] = useState('somente_relatorio');
  const [finalidade, setFinalidade] = useState('revisao');
  const [modoAplicacao, setModoAplicacao] = useState('ao_vivo');
  const [prazoRemoto, setPrazoRemoto] = useState('');
  const [ocultas, setOcultas] = useState([]);
  const [tituloAtividade, setTituloAtividade] = useState('');
  const [disciplinaAval, setDisciplinaAval] = useState(planoInicial?.disciplina || '');
  const [conteudoAval, setConteudoAval] = useState(planoInicial?.conteudo || '');
  const [anoLetivo, setAnoLetivo] = useState(() => anosDisponiveis[0]?.id || 'legado');
  const [bimestre, setBimestre] = useState('1');
  const [valorMaximo, setValorMaximo] = useState(10);
  const [criterioHerois, setCriterioHerois] = useState('primeira_tentativa');
  const [colunaPorTurma, setColunaPorTurma] = useState({});
  const [turmaIds, setTurmaIds] = useState(planoInicial?.turmaIds || []);
  const [questaoIds, setQuestaoIds] = useState(() =>
    Array.isArray(questaoIdsIniciais) ? questaoIdsIniciais.map(String) : [],
  );
  const [tempoSegundos, setTempoSegundos] = useState(60);
  const [equipes, setEquipes] = useState([]);
  const [nomeNovaEquipe, setNomeNovaEquipe] = useState('');
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState(null);
  const [avisoIncompatibilidade, setAvisoIncompatibilidade] = useState(null);
  const [salaRecemCriada, setSalaRecemCriada] = useState(null);

  const montadoRef = useRef(true);
  const operacaoSalaRef = useRef(null);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  const infoModalidade = obterModalidadeInfo(modalidade, modalidadesServidor);

  // Preserva turma de cada aluno e usa o participanteId estável entregue pelo servidor (alunos[].id),
  // nunca deduplicando alunos de turmas distintas por alunoId local sozinho.
  const alunosDasTurmasSelecionadas = useMemo(() => {
    const lista = [];
    const vistos = new Set();
    for (const turma of turmas) {
      if (!turmaIds.includes(turma.id)) continue;
      for (const aluno of turma.alunos || []) {
        const participanteId = String(aluno.id ?? '');
        if (!participanteId) continue;
        const chaveComposta = `${turma.id}::${participanteId}`;
        if (vistos.has(chaveComposta)) continue;
        vistos.add(chaveComposta);
        lista.push({
          chave: chaveComposta,
          participanteId,
          alunoId: aluno.alunoId ? String(aluno.alunoId) : participanteId,
          nome: aluno.nome || participanteId,
          turmaId: String(turma.id),
          turmaNome: turma.nome || turma.titulo || String(turma.id),
        });
      }
    }
    return lista;
  }, [turmas, turmaIds]);

  const distribuirEquipesTabuleiro = (alunos = alunosDasTurmasSelecionadas) => {
    const azul = { id: 'eq_azul', nome: 'Equipe Azul', cor: 'azul', participanteIds: [] };
    const verde = { id: 'eq_verde', nome: 'Equipe Verde', cor: 'verde', participanteIds: [] };
    alunos.forEach((al, idx) => {
      (idx % 2 === 0 ? azul : verde).participanteIds.push(al.participanteId);
    });
    return [azul, verde];
  };

  const equipesEfetivas = useMemo(() => {
    if (formatoParticipacao !== 'grupos') return equipes;
    const base =
      modalidade !== 'tabuleiro'
        ? equipes
        : equipes.length >= 2 &&
            (equipes.reduce((s, e) => s + e.participanteIds.length, 0) > 0 ||
              alunosDasTurmasSelecionadas.length === 0)
          ? equipes
          : distribuirEquipesTabuleiro(alunosDasTurmasSelecionadas);
    if (modoRespostaGrupo !== 'compartilhada') return base;
    return base.map((eq) => {
      const membros = alunosDasTurmasSelecionadas.filter((a) =>
        eq.participanteIds.includes(a.participanteId),
      );
      const membroAtual =
        membros.find((m) => m.participanteId === eq.representanteParticipanteId) ||
        membros.find((m) => m.alunoId === eq.representanteAlunoId) ||
        membros[0] ||
        null;
      return {
        ...eq,
        representanteParticipanteId: membroAtual?.participanteId || '',
        representanteAlunoId: membroAtual?.alunoId || '',
      };
    });
  }, [formatoParticipacao, equipes, alunosDasTurmasSelecionadas, modoRespostaGrupo]);

  const trocarModalidade = (novaModalidade) => {
    setModalidade(novaModalidade);
    if (['equipes','tabuleiro'].includes(novaModalidade)) setModoAplicacao('ao_vivo');
    setAvisoIncompatibilidade(null);
    const novaInfo = obterModalidadeInfo(novaModalidade, modalidadesServidor);
    const formatosPermitidos = novaInfo.formatosParticipacao || ['individual'];
    if (!formatosPermitidos.includes(formatoParticipacao)) {
      setFormatoParticipacao(novaInfo.formatoPadrao || formatosPermitidos[0] || 'individual');
    }
    // Remove automaticamente questões incompatíveis já marcadas.
    setQuestaoIds((prev) =>
      prev.filter((id) => {
        const q = questoes.find((item) => item.id === id);
        return q && q.status === 'revisada' && questaoCompativelComModalidade(q, novaModalidade, modalidadesServidor);
      })
    );
  };

  const alternarTurma = (id) => {
    setTurmaIds((prev) => {
      const proximas = prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id];
      // Remove das equipes participantes pertencentes a uma turma recém-desmarcada.
      const permitidos = new Set();
      for (const turma of turmas) {
        if (!proximas.includes(turma.id)) continue;
        for (const al of turma.alunos || []) {
          if (al.id) permitidos.add(String(al.id));
        }
      }
      setEquipes((eqs) => {
        const filtradas = eqs.map((eq) => ({
          ...eq,
          participanteIds: eq.participanteIds.filter((pid) => permitidos.has(String(pid))),
        }));
        if (modalidade !== 'tabuleiro' || filtradas.length === 0) return filtradas;
        const jaAlocados = new Set(filtradas.flatMap((eq) => eq.participanteIds.map(String)));
        const novos = [...permitidos].filter((pid) => !jaAlocados.has(pid));
        if (novos.length === 0) return filtradas;
        const atualizadas = filtradas.map((eq) => ({ ...eq, participanteIds: [...eq.participanteIds] }));
        novos.forEach((pid, idx) => {
          atualizadas[idx % atualizadas.length].participanteIds.push(pid);
        });
        return atualizadas;
      });
      return proximas;
    });
  };

  const alternarQuestao = (questao) => {
    setAvisoIncompatibilidade(null);
    if (questao.status !== 'revisada') {
      setAvisoIncompatibilidade(
        'Esta questão está em rascunho. Aprove a revisão docente no Banco de Questões antes de incluí-la na sala.'
      );
      return;
    }
    if (!questaoCompativelComModalidade(questao, modalidade, modalidadesServidor)) {
      setAvisoIncompatibilidade(
        `Tipo incompatível: ${infoModalidade.nome} aceita apenas questões de ${infoModalidade.tiposQuestoes.map(rotuloTipoQuestao).join(', ')}.`
      );
      return;
    }
    setQuestaoIds((prev) =>
      prev.includes(questao.id) ? prev.filter((id) => id !== questao.id) : [...prev, questao.id]
    );
  };

  const adicionarEquipe = () => {
    const limpo = nomeNovaEquipe.trim();
    if (!limpo) return;
    if (modalidade === 'tabuleiro' && equipesEfetivas.length >= 4) {
      setErro('O Tabuleiro aceita no máximo quatro equipes.');
      return;
    }
    const base = equipes.length ? equipes : equipesEfetivas;
    setEquipes([
      ...base,
      { id: `eq_${Date.now().toString(36)}_${base.length + 1}`, nome: limpo, participanteIds: [] },
    ]);
    setNomeNovaEquipe('');
  };

  const alternarParticipanteEquipe = (equipeId, alunoId) => {
    setEquipes((prev) => {
      const base = prev.length ? prev : equipesEfetivas;
      return base.map((eq) => {
        if (eq.id === equipeId) {
          const existe = eq.participanteIds.includes(alunoId);
          return {
            ...eq,
            participanteIds: existe
              ? eq.participanteIds.filter((p) => p !== alunoId)
              : [...eq.participanteIds, alunoId],
          };
        }
        // Garante que um aluno pertença a no máximo uma equipe.
        return {
          ...eq,
          participanteIds: eq.participanteIds.filter((p) => p !== alunoId),
        };
      });
    });
  };

  const handleCriarSala = async (e) => {
    e.preventDefault();
    setErro(null);
    setAvisoIncompatibilidade(null);

    if (planoInicial && (modalidade !== planoInicial.modalidade || (resgate ? 'resgate' : plataforma ? 'plataforma' : 'padrao') !== planoInicial.experiencia || JSON.stringify(questaoIds) !== JSON.stringify(planoInicial.questaoIds))) { setErro('Jogo ou questões diferem do plano salvo. Volte ao planejamento, atualize e salve antes de preparar a partida.'); return; }
    if (!titulo.trim()) {
      setErro('Informe um título para a sala.');
      return;
    }
    if (turmaIds.length === 0) {
      setErro('Selecione pelo menos uma turma autorizada para participar.');
      return;
    }
    if (questaoIds.length === 0) {
      setErro('Selecione pelo menos uma questão revisada e compatível com a modalidade.');
      return;
    }
    if (modalidade === 'quiz' && resgate && questaoIds.length < 3) {
      setErro('Resgate do Rio precisa de pelo menos três questões revisadas.');
      return;
    }
    if (formatoParticipacao === 'duelo') {
      const [p1, p2] = dueloParticipantes;
      if (!p1 || !p2 || p1 === p2) {
        setErro('No Duelo 1×1, selecione dois estudantes distintos das turmas.');
        return;
      }
    }
    if (formatoParticipacao === 'grupos' && equipesEfetivas.length < 2) {
      setErro('Cadastre pelo menos duas equipes para este modo.');
      return;
    }
    if (modalidade === 'tabuleiro' && formatoParticipacao === 'grupos' && equipesEfetivas.length > 4) {
      setErro('O Tabuleiro aceita no máximo quatro equipes.');
      return;
    }

    if (modoAplicacao === 'remota' && (!prazoRemoto || new Date(prazoRemoto).getTime() <= Date.now())) { setErro('Informe um prazo futuro para a atividade remota.'); return; }
    const tempoValido = Math.max(15, Math.min(600, Number(tempoSegundos) || 60));

    const configuracao = {
      titulo: titulo.trim(),
      modoAplicacao,
      ...(modoAplicacao === 'remota' ? { prazoEmMs: new Date(prazoRemoto).getTime() } : {}),
      ...(planoInicial ? {planoId:planoInicial.id,planoRevision:planoInicial.revision} : {}),
      modalidade,
      ...(modalidade === 'quiz' && (plataforma || resgate) ? { experiencia: resgate ? 'resgate' : 'plataforma' } : {}),
      formatoParticipacao,
      ...(formatoParticipacao === 'grupos' ? { modoRespostaGrupo } : {}),
      ...(formatoParticipacao === 'duelo'
        ? {
            dueloParticipantes: dueloParticipantes.map((chave) => {
              const al = alunosDasTurmasSelecionadas.find((a) => a.chave === chave);
              return al ? { turmaId: al.turmaId, alunoId: al.alunoId } : chave;
            }),
          }
        : {}),
      finalidade,
      ...(finalidade === 'avaliativa'
        ? {
            avaliacao: {
              tituloAtividade: (tituloAtividade || titulo).trim(),
              disciplina: disciplinaAval.trim(),
              conteudo: conteudoAval.trim(),
              bimestre,
              anoLetivo,
              valorMaximo: Number(valorMaximo) || 10,
              criterioHerois,
              ...(formatoParticipacao === 'grupos' && modoRespostaGrupo === 'compartilhada'
                ? { criterioColetivo }
                : {}),
              colunaPorTurma,
            },
          }
        : {}),
      turmaIds,
      questaoIds,
      tempoSegundos: tempoValido,
      ...(modalidade === 'natacao' ? { trechosNatacao: Number(trechosNatacao) } : {}),
      ...(modalidade === 'acerte_perde' ? { semCronometro, desafioFinal } : {}),
      ...(formatoParticipacao === 'grupos' ? { equipes: equipesEfetivas } : {}),
    };

    const assinatura = JSON.stringify(configuracao);
    const requestId = resolverRequestIdOperacao(operacaoSalaRef, assinatura, () => gerarRequestId('criar_sala'));

    setCriando(true);
    try {
      const res = await criarSala({
        configuracao,
        requestId,
        obterToken,
      });
      if (!montadoRef.current) return;
      operacaoSalaRef.current = null;
      const salaCriada = res?.sala;
      if (salaCriada) {
        setSalaRecemCriada(salaCriada);
        onSalaCriada?.(salaCriada);
        setTitulo('');
        setQuestaoIds([]);
      }
    } catch (err) {
      if (!montadoRef.current) return;
      setErro(err?.message || 'Não foi possível criar a sala agora.');
    } finally {
      if (montadoRef.current) setCriando(false);
    }
  };

  return (
    <section aria-labelledby={`${formId}-titulo`} className="space-y-6">
      <form
        onSubmit={handleCriarSala}
        noValidate
        className="rounded-2xl border-2 border-[#E2D9F7] bg-white p-5 sm:p-6 space-y-6 shadow-xs"
      >
        <div className="border-b border-[#E2D9F7] pb-3">
          <h2 id={`${formId}-titulo`} className="font-head text-xl font-black text-[#25104A]">
            Preparar nova sala ao vivo
          </h2>
          <p className="text-xs text-[#5B4B86] mt-0.5">
            As salas congelam uma cópia revisada das questões selecionadas para preservar a partida mesmo se o banco for editado depois.
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#00DDEB] bg-white p-4 space-y-3">
          <label className="block font-extrabold">Como aplicar
            <select aria-label="Como aplicar" value={modoAplicacao} onChange={e=>{setModoAplicacao(e.target.value);if(e.target.value==='remota'){setFinalidade('avaliativa');setFormatoParticipacao('individual');if(['equipes','tabuleiro'].includes(modalidade))setModalidade('quiz');}}} className="mt-2 block w-full rounded-xl border p-3">
              <option value="ao_vivo">Ao vivo · professor conduz a sala</option><option value="remota">Remota · aluno faz pelo portal</option>
            </select>
          </label>
          {modoAplicacao==='remota'&&<><p className="text-sm">Cada aluno responde no próprio ritmo, sem professor conectado. O prazo vale para toda a atividade; progresso salvo permite continuar depois. Uma tentativa por aplicação. Equipes, Tabuleiro e respostas abertas exigem condução ao vivo.</p><label className="block font-bold">Prazo da atividade remota<input aria-label="Prazo da atividade remota" type="datetime-local" required value={prazoRemoto} onChange={e=>setPrazoRemoto(e.target.value)} className="block rounded-xl border p-3"/></label></>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1 md:col-span-2">
            <label htmlFor={`${formId}-nome`} className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C]">
              Título da sala
            </label>
            <input
              id={`${formId}-nome`}
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              required
              placeholder="Ex.: Revisão de Funções · 2º Ano B"
              className="min-h-12 rounded-xl border border-[#E2D9F7] bg-[#FFFDF7] px-3 py-2 text-base text-[#25104A]"
            />
          </div>

          <div className="flex flex-col gap-1" hidden={modoAplicacao === 'remota'}>
            <label htmlFor={`${formId}-tempo`} className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C]">
              Tempo por rodada (segundos)
            </label>
            <input
              id={`${formId}-tempo`}
              type="number"
              min={15}
              max={600}
              value={tempoSegundos}
              onChange={(e) => setTempoSegundos(Number(e.target.value))}
              className="min-h-12 rounded-xl border border-[#E2D9F7] bg-[#FFFDF7] px-3 py-2 text-base font-bold text-[#25104A]"
            />
          </div>
        </div>

        {modalidade === 'quiz' && <label className="block rounded-2xl border-2 border-[#00DDEB] bg-cyan-50 p-4 font-bold text-[#25104A]"><input type="checkbox" checked={plataforma} onChange={e => {setPlataforma(e.target.checked);setResgate(false);}} className="mr-3" />Jogar em plataforma (Quiz)<span className="mt-2 block text-sm font-normal">Cada rodada começa com um percurso até o portal. {modoAplicacao === 'remota' ? 'Na aplicação remota, o próprio aluno avança após responder. O prazo vale para toda a atividade.' : 'O professor revela a resposta e inicia a próxima fase. O tempo configurado inclui percurso e resposta; ofereça tempo suficiente.'} O modo acessível permite ir direto à questão.</span></label>}
        {modalidade === 'quiz' && <label className="block rounded-2xl border-2 border-[#309D82] bg-[#EBF5EA] p-4 font-bold text-[#25104A]"><input type="checkbox" checked={resgate} onChange={e => {setResgate(e.target.checked);setPlataforma(false);}} className="mr-3" />Resgate do Rio · investigação 2D<span className="mt-2 block text-sm font-normal">Três missões de exploração com pistas e ferramentas. Selecione pelo menos três questões da sua disciplina. O cenário é fictício; perguntas e pontuação continuam as do banco. O tempo inclui exploração: prefira sem cronômetro ou amplie o prazo. Professor revela e avança.</span></label>}
        {/* Seleção das modalidades */}
        {modalidade === 'natacao' && <label className="block rounded-xl bg-cyan-50 border border-cyan-200 p-4 font-bold text-[#25104A]">Trechos para chegar à borda
          <input aria-label="Trechos da piscina" type="number" min="1" max="50" value={trechosNatacao} onChange={e => setTrechosNatacao(e.target.value)} className="ml-3 w-24 rounded-lg border p-2" required />
          <span className="block text-sm font-normal mt-2">Um trecho por acerto. Em grupos com respostas individuais, o avanço é proporcional aos acertos, sem vantagem pelo tamanho da equipe.</span>
        </label>}
        {modalidade === 'acerte_perde' && <div className="rounded-xl bg-[#F3EDFF] border border-[#E2D9F7] p-4 space-y-3 text-[#25104A]">
          <label className="flex gap-3"><input type="checkbox" checked={semCronometro} onChange={e => setSemCronometro(e.target.checked)} />Sem cronômetro — o professor encerra cada questão</label>
          <label className="flex gap-3"><input type="checkbox" checked={desafioFinal} onChange={e => setDesafioFinal(e.target.checked)} />Última questão especial: 10000 pontos no jogo</label>
          <p className="text-sm">O bônus não muda a nota. Respostas abertas exigem correção do professor antes de avançar.</p>
        </div>}
        <fieldset className="space-y-2">
          <legend className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C]">
            Modalidade do jogo
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {modalidades.map((mod) => {
              const selecionada = modalidade === mod.id;
              return (
                <label
                  key={mod.id}
                  className={`flex flex-col gap-1 rounded-xl border-2 p-3 cursor-pointer transition ${
                    selecionada
                      ? 'border-[#6315D9] bg-[#F3EDFF] text-[#25104A] shadow-xs'
                      : 'border-[#E2D9F7] bg-[#FFFDF7] text-[#5B4B86] hover:bg-[#F3EDFF]/50'
                  }`}
                >
                  {mod.capa && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={mod.capa}
                      alt={mod.capaAlt || mod.nome}
                      width={320}
                      height={180}
                      className="aspect-video w-full rounded-lg object-cover border border-[#E2D9F7] mb-1"
                    />
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`${formId}-modalidade`}
                      value={mod.id}
                      checked={selecionada}
                      onChange={() => trocarModalidade(mod.id)}
                      className="accent-[#6315D9]"
                    />
                    <span className="text-sm font-black text-[#25104A]">{mod.nome}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#5B4B86]">
                    Aceita: {mod.tiposQuestoes.map(rotuloTipoQuestao).join(', ')}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Formato de disputa compatível */}
        <fieldset className="rounded-2xl border border-[#E2D9F7] bg-[#FFFDF7] p-4 space-y-3">
          <legend className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C] px-1">
            Formato de disputa
          </legend>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'individual', rotulo: 'Individual' },
              { id: 'duelo', rotulo: 'Duelo 1×1' },
              { id: 'grupos', rotulo: 'Grupos' },
            ]
              .filter((f) => (infoModalidade.formatosParticipacao || ['individual']).includes(f.id))
              .map((fmt) => {
                const ativo = formatoParticipacao === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => {setFormatoParticipacao(fmt.id);if(fmt.id !== 'individual')setModoAplicacao('ao_vivo');}}
                    className={`min-h-10 rounded-xl border-2 px-4 py-1.5 text-xs font-extrabold transition ${
                      ativo
                        ? 'border-[#6315D9] bg-[#6315D9] text-white'
                        : 'border-[#E2D9F7] bg-white text-[#25104A] hover:bg-[#F3EDFF]'
                    }`}
                  >
                    {fmt.rotulo}
                  </button>
                );
              })}
          </div>

          {formatoParticipacao === 'duelo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2D9F7]">
              {[0, 1].map((idx) => (
                <div key={idx} className="flex flex-col gap-1">
                  <label
                    htmlFor={`${formId}-duelo-${idx}`}
                    className="text-xs font-extrabold text-[#4A3B7C]"
                  >
                    Adversário {idx + 1}
                  </label>
                  <select
                    id={`${formId}-duelo-${idx}`}
                    value={dueloParticipantes[idx] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDueloParticipantes((prev) =>
                        idx === 0 ? [val, prev[1]] : [prev[0], val],
                      );
                    }}
                    className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                  >
                    <option value="">Selecione um estudante...</option>
                    {alunosDasTurmasSelecionadas.map((al) => (
                      <option
                        key={al.chave}
                        value={al.chave}
                        disabled={dueloParticipantes[idx === 0 ? 1 : 0] === al.chave}
                      >
                        {al.nome} ({al.turmaNome})
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {formatoParticipacao === 'grupos' && (
            <div className="space-y-3 pt-2 border-t border-[#E2D9F7]">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C]">
                Forma de resposta dos grupos
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'individual', rotulo: 'Respostas individuais por integrante' },
                  { id: 'compartilhada', rotulo: 'Resposta compartilhada pelo grupo' },
                ].map((m) => {
                  const ativo = modoRespostaGrupo === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={ativo}
                      onClick={() => setModoRespostaGrupo(m.id)}
                      className={`min-h-10 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                        ativo
                          ? 'border-[#25104A] bg-[#25104A] text-[#FFE500]'
                          : 'border-[#E2D9F7] bg-white text-[#25104A] hover:bg-[#F3EDFF]'
                      }`}
                    >
                      {m.rotulo}
                    </button>
                  );
                })}
              </div>
              {modoRespostaGrupo === 'compartilhada' && finalidade === 'avaliativa' && (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor={`${formId}-criterio-coletivo`}
                    className="text-xs font-extrabold text-[#4A3B7C]"
                  >
                    Critério avaliativo coletivo
                  </label>
                  <select
                    id={`${formId}-criterio-coletivo`}
                    value={criterioColetivo}
                    onChange={(e) => setCriterioColetivo(e.target.value)}
                    className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                  >
                    <option value="somente_relatorio">
                      Somente relatório coletivo (sem lançamento individual automático)
                    </option>
                    <option value="atribuir_presentes">
                      Atribuir mesma nota coletiva aos presentes confirmados
                    </option>
                  </select>
                </div>
              )}
            </div>
          )}
        </fieldset>

        {/* Finalidade da sala: revisão vs avaliativa */}
        <fieldset className="rounded-2xl border border-[#E2D9F7] bg-[#F8F5FF] p-4 space-y-3">
          <legend className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C] px-1">
            Finalidade da sala
          </legend>
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-bold text-[#25104A] cursor-pointer">
              <input
                type="radio"
                name={`${formId}-finalidade`}
                value="revisao"
                disabled={modoAplicacao === 'remota'}
                checked={finalidade === 'revisao'}
                onChange={() => setFinalidade('revisao')}
                className="accent-[#6315D9]"
              />
              Revisão (placar lúdico sem alterar notas)
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-bold text-[#25104A] cursor-pointer">
              <input
                type="radio"
                name={`${formId}-finalidade`}
                value="avaliativa"
                checked={finalidade === 'avaliativa'}
                onChange={() => setFinalidade('avaliativa')}
                className="accent-[#6315D9]"
              />
              Avaliativa (gera relatório de aproveitamento, revisão e sincronização com o Diário)
            </label>
          </div>

          {finalidade === 'avaliativa' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-atv-tit`} className="text-xs font-extrabold text-[#4A3B7C]">
                  Título da atividade avaliativa
                </label>
                <input
                  id={`${formId}-atv-tit`}
                  type="text"
                  required
                  value={tituloAtividade}
                  onChange={(e) => setTituloAtividade(e.target.value)}
                  placeholder="Ex.: Avaliação Arte Conceitual"
                  className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-atv-disc`} className="text-xs font-extrabold text-[#4A3B7C]">
                  Disciplina
                </label>
                <input
                  id={`${formId}-atv-disc`}
                  type="text"
                  required
                  value={disciplinaAval}
                  onChange={(e) => setDisciplinaAval(e.target.value)}
                  placeholder="Ex.: Arte"
                  className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-atv-cont`} className="text-xs font-extrabold text-[#4A3B7C]">
                  Conteúdo
                </label>
                <input
                  id={`${formId}-atv-cont`}
                  type="text"
                  value={conteudoAval}
                  onChange={(e) => setConteudoAval(e.target.value)}
                  placeholder="Opcional"
                  className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-atv-ano`} className="text-xs font-extrabold text-[#4A3B7C]">
                  Ano letivo (Diário)
                </label>
                <select
                  id={`${formId}-atv-ano`}
                  value={anoLetivo}
                  onChange={(e) => setAnoLetivo(e.target.value)}
                  className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                >
                  {anosDisponiveis.map((a) => (
                    <option key={a.id} value={a.id}>{a.rotulo}</option>
                  ))}
                  {anosDisponiveis.length === 0 && <option value="legado">Legado</option>}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-atv-bim`} className="text-xs font-extrabold text-[#4A3B7C]">
                  Bimestre
                </label>
                <select
                  id={`${formId}-atv-bim`}
                  value={bimestre}
                  onChange={(e) => setBimestre(e.target.value)}
                  className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                >
                  <option value="1">1º Bimestre</option>
                  <option value="2">2º Bimestre</option>
                  <option value="3">3º Bimestre</option>
                  <option value="4">4º Bimestre</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-atv-val`} className="text-xs font-extrabold text-[#4A3B7C]">
                  Valor máximo
                </label>
                <input
                  id={`${formId}-atv-val`}
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={valorMaximo}
                  onChange={(e) => setValorMaximo(Number(e.target.value))}
                  className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                />
              </div>
              {modalidade === 'herois' && (
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label htmlFor={`${formId}-atv-heroi`} className="text-xs font-extrabold text-[#4A3B7C]">
                    Critério de Heróis
                  </label>
                  <select
                    id={`${formId}-atv-heroi`}
                    value={criterioHerois}
                    onChange={(e) => setCriterioHerois(e.target.value)}
                    className="min-h-10 rounded-xl border border-[#E2D9F7] bg-white px-3 text-sm"
                  >
                    <option value="primeira_tentativa">Primeira tentativa (padrão)</option>
                    <option value="melhor_tentativa">Melhor tentativa (considera Tente novamente)</option>
                  </select>
                </div>
              )}
              {turmaIds.length > 0 && (
                <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
                  <span className="block text-xs font-extrabold text-[#4A3B7C]">
                    Coluna no Diário por turma ({bimestre}º Bimestre)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {turmaIds.map((tid) => {
                      const tCtx = turmasContexto.find((t) => String(t.id) === String(tid));
                      const cols = tCtx?.bimestres?.[bimestre]?.atividades || [];
                      return (
                        <label key={tid} className="flex flex-col gap-1 text-xs font-bold text-[#25104A]">
                          <span>{tCtx?.nome || tid}</span>
                          <select
                            value={colunaPorTurma[tid]?.atvId || ''}
                            onChange={(e) =>
                              setColunaPorTurma((prev) => ({
                                ...prev,
                                [tid]: e.target.value ? { atvId: e.target.value } : {},
                              }))
                            }
                            className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2 text-xs"
                          >
                            <option value="">Nova coluna automática ({valorMaximo} pts)</option>
                            {cols.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.nome} (máx: {c.max})
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </fieldset>

        {/* Regra explícita quando formato grupos estiver selecionado */}
        {formatoParticipacao === 'grupos' && (
          <div className="rounded-2xl border-2 border-[#6315D9] bg-[#F3EDFF] p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <span className="inline-block rounded-md bg-[#FFE500] px-2.5 py-0.5 text-[11px] font-black uppercase text-[#25104A]">
                  {modalidade === 'tabuleiro'
                    ? 'Equipes do Tabuleiro (prévia editável)'
                    : modoRespostaGrupo === 'compartilhada'
                      ? 'Grupos · Resposta compartilhada'
                      : 'Grupos · Resposta individual'}
                </span>
                <p className="text-sm font-bold text-[#25104A]">
                  {modoRespostaGrupo === 'compartilhada'
                    ? 'Cada grupo envia uma única resposta/progresso por meio do seu representante autorizado.'
                    : 'Uma resposta por aluno/rodada, pontuação da equipe pela soma dos resultados individuais (1000 pontos por acerto, sem bônus por tempo).'}
                </p>
              </div>
              {modalidade === 'tabuleiro' && (
                <button
                  type="button"
                  onClick={() => setEquipes(distribuirEquipesTabuleiro(alunosDasTurmasSelecionadas))}
                  className="min-h-10 rounded-xl border border-[#6315D9] bg-white px-3 py-1.5 text-xs font-extrabold text-[#6315D9] hover:bg-[#E7DBFD]"
                >
                  Distribuir automaticamente
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex-1 min-w-52 flex flex-col gap-1">
                <label htmlFor={`${formId}-nova-eq`} className="text-xs font-extrabold text-[#4A3B7C]">
                  Nome da nova equipe
                </label>
                <input
                  id={`${formId}-nova-eq`}
                  type="text"
                  value={nomeNovaEquipe}
                  onChange={(e) => setNomeNovaEquipe(e.target.value)}
                  placeholder="Ex.: Equipe Alfa"
                  className="min-h-11 rounded-xl border border-[#E2D9F7] bg-white px-3 py-2 text-sm text-[#25104A]"
                />
              </div>
              <button
                type="button"
                disabled={modalidade === 'tabuleiro' && equipesEfetivas.length >= 4}
                onClick={adicionarEquipe}
                className="min-h-11 rounded-xl bg-[#25104A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#180A30] disabled:opacity-45"
              >
                + Adicionar equipe
              </button>
            </div>

            {equipesEfetivas.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {equipesEfetivas.map((eq) => (
                  <div key={eq.id} className="rounded-xl border border-[#E2D9F7] bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        aria-label={`Nome da equipe ${eq.nome}`}
                        value={eq.nome}
                        onChange={(e) => {
                          const base = equipesEfetivas;
                          setEquipes(
                            base.map((item) =>
                              item.id === eq.id ? { ...item, nome: e.target.value } : item
                            )
                          );
                        }}
                        className="min-h-9 flex-1 rounded-lg border border-[#E2D9F7] bg-[#F8F5FF] px-2.5 py-1 text-sm font-black text-[#25104A]"
                      />
                      <span className="text-xs font-bold text-[#5B4B86]">
                        ({eq.participanteIds.length} integrantes)
                      </span>
                      <button
                        type="button"
                        onClick={() => setEquipes(equipesEfetivas.filter((item) => item.id !== eq.id))}
                        className="text-xs font-bold text-red-700 hover:underline"
                      >
                        Remover
                      </button>
                    </div>
                    {modoRespostaGrupo === 'compartilhada' && eq.participanteIds.length > 0 && (
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-extrabold text-[#4A3B7C]">
                          Representante:
                        </label>
                        <select
                          aria-label={`Representante de ${eq.nome}`}
                          value={eq.representanteParticipanteId || ''}
                          onChange={(e) => {
                            const repPartId = e.target.value;
                            const membroSel = alunosDasTurmasSelecionadas.find(
                              (al) => al.participanteId === repPartId,
                            );
                            setEquipes(
                              equipesEfetivas.map((item) =>
                                item.id === eq.id
                                  ? {
                                      ...item,
                                      representanteParticipanteId: repPartId,
                                      representanteAlunoId: membroSel?.alunoId || '',
                                    }
                                  : item,
                              ),
                            );
                          }}
                          className="min-h-8 flex-1 rounded-lg border border-[#E2D9F7] bg-[#F8F5FF] px-2 text-xs font-bold"
                        >
                          {alunosDasTurmasSelecionadas
                            .filter((al) => eq.participanteIds.includes(al.participanteId))
                            .map((al) => (
                              <option key={al.chave} value={al.participanteId}>
                                {al.nome}{turmaIds.length > 1 && al.turmaNome ? ` (${al.turmaNome})` : ''}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}
                    {alunosDasTurmasSelecionadas.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {alunosDasTurmasSelecionadas.map((al) => {
                          const naEquipe = eq.participanteIds.includes(al.participanteId);
                          return (
                            <label
                              key={al.chave}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold cursor-pointer ${
                                naEquipe
                                  ? 'border-[#6315D9] bg-[#E7DBFD] text-[#25104A]'
                                  : 'border-[#E2D9F7] bg-[#FFFDF7] text-[#5B4B86]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={naEquipe}
                                onChange={() => alternarParticipanteEquipe(eq.id, al.participanteId)}
                                className="accent-[#6315D9]"
                              />
                              <span>
                                {al.nome}
                                {turmaIds.length > 1 && (
                                  <>
                                    {' '}
                                    <span className="text-[10px] text-[#5B4B86]">({al.turmaNome})</span>
                                  </>
                                )}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#5B4B86]">
                        Selecione uma turma abaixo para distribuir estudantes nesta equipe (ou deixe para associação pela turma).
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Turmas autorizadas */}
        <fieldset className="space-y-2">
          <legend className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C]">
            Turmas autorizadas ({turmaIds.length} selecionadas)
          </legend>
          {turmas.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E2D9F7] bg-[#FFFDF7] p-3 text-xs text-[#5B4B86]">
              Nenhuma turma cadastrada encontrada no Diário Pedagógico. Cadastre uma turma no Diário para abrir salas aos estudantes.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {turmas.map((turma) => {
                const marcada = turmaIds.includes(turma.id);
                return (
                  <label
                    key={turma.id}
                    className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2.5 text-sm font-bold cursor-pointer transition ${
                      marcada
                        ? 'border-[#6315D9] bg-[#F3EDFF] text-[#25104A]'
                        : 'border-[#E2D9F7] bg-white text-[#5B4B86]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={marcada}
                      onChange={() => alternarTurma(turma.id)}
                      className="accent-[#6315D9]"
                    />
                    <span>{turma.nome || turma.titulo || turma.id}</span>
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>

        {/* Seleção de questões revisadas e compatíveis */}
        <fieldset className="space-y-3">
          <legend className="text-xs font-extrabold uppercase tracking-wider text-[#4A3B7C]">
            Questões da partida ({questaoIds.length} selecionadas) — apenas revisadas e compatíveis com {infoModalidade.nome}
          </legend>

          {avisoIncompatibilidade && (
            <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
              {avisoIncompatibilidade}
            </p>
          )}

          {questoes.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E2D9F7] bg-[#FFFDF7] p-4 text-xs text-[#5B4B86]">
              Nenhuma questão disponível no banco ainda. Crie ou gere questões e aprove a revisão primeiro.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {questoes.map((q) => {
                const revisada = q.status === 'revisada';
                const compativel = questaoCompativelComModalidade(q, modalidade, modalidadesServidor);
                const habilitada = revisada && compativel;
                const selecionada = questaoIds.includes(q.id);

                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                      selecionada
                        ? 'border-[#6315D9] bg-[#F3EDFF]'
                        : habilitada
                        ? 'border-[#E2D9F7] bg-white'
                        : 'border-[#E2D9F7]/70 bg-[#FFFDF7] opacity-75'
                    }`}
                  >
                    <label className="flex items-start gap-3 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selecionada}
                        aria-disabled={!habilitada}
                        onChange={() => alternarQuestao(q)}
                        className="mt-1 h-4 w-4 accent-[#6315D9]"
                      />
                      <span className="space-y-1 text-sm">
                        <span className="block font-bold text-[#25104A]">
                          <RenderTextoSeguro texto={q.enunciado} />
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#5B4B86]">
                          <span>{q.disciplina}</span>
                          <span>·</span>
                          <span>{q.anoEscolar}</span>
                          <span>·</span>
                          <span className={`rounded px-1.5 py-0.5 border ${classeDificuldade(q.dificuldade)}`}>
                            {rotuloDificuldade(q.dificuldade)}
                          </span>
                          <span className="rounded bg-[#E7DBFD] px-1.5 py-0.5 text-[#25104A]">
                            {rotuloTipoQuestao(q.tipo)}
                          </span>
                        </span>
                      </span>
                    </label>

                    {!revisada && (
                      <span className="shrink-0 rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                        Aguardando revisão docente
                      </span>
                    )}
                    {revisada && !compativel && (
                      <span className="shrink-0 rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] font-extrabold text-red-900">
                        Incompatível com esta modalidade
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </fieldset>

        {erro && (
          <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

        {salaRecemCriada && (
          <div role="status" className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-black text-emerald-950">
                Sala criada! Código: <span className="font-mono text-lg">{salaRecemCriada.codigo}</span>
              </p>
              <p className="text-xs text-emerald-900">
                {salaRecemCriada.modoAplicacao === 'remota' ? 'Atividade disponível em Atividades e Tarefas no Portal do Aluno. Cada estudante responde no próprio ritmo.' : 'Abra o painel docente para controlar a partida e o telão para projetar para a turma.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/aula-gamificada/sala/${encodeURIComponent(salaRecemCriada.codigo)}`}
                className="min-h-10 inline-flex items-center rounded-xl bg-[#6315D9] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#5411B8]"
              >
                Abrir painel docente →
              </Link>
              <Link
                href={`/aula-gamificada/projecao/${encodeURIComponent(salaRecemCriada.codigo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-10 inline-flex items-center rounded-xl bg-[#25104A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#180A30]"
              >
                Abrir telão ↗
              </Link>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={criando}
            className="min-h-12 rounded-xl bg-[#6315D9] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#5411B8] disabled:opacity-50"
          >
            {criando ? 'Criando...' : modoAplicacao === 'remota' ? 'Criar atividade remota' : 'Criar sala ao vivo'}
          </button>
        </div>
      </form>

      {/* Lista de salas existentes */}
      <div className="space-y-3">
        <h3 className="font-head text-lg font-black text-[#25104A]">
          Minhas salas ({salas.filter(s=>!ocultas.includes(s.codigo)).length})
        </h3>
        {salas.length === 0 ? (
          <EstadoVazio
            titulo="Nenhuma sala aberta ainda"
            descricao="Preencha o formulário acima com uma modalidade, turma e questões revisadas para gerar o código da turma."
            icone="🎮"
          />
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {salas.filter(s=>!ocultas.includes(s.codigo)).map((sala) => {
              const modInfo = obterModalidadeInfo(sala.modalidade, modalidadesServidor);
              return (
                <li
                  key={sala.codigo}
                  className="rounded-2xl border-2 border-[#E2D9F7] bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#FFE500] px-2.5 py-0.5 font-mono text-sm font-black text-[#25104A]">
                        {sala.codigo}
                      </span>
                      <span className="rounded-full bg-[#F3EDFF] border border-[#E2D9F7] px-2.5 py-0.5 text-xs font-bold text-[#4A3B7C]">
                        {FASES_ROTULO[sala.fase] || sala.fase}
                      </span>
                    </div>
                    <p className="text-xs font-bold">{sala.modoAplicacao === 'remota' ? 'Atividade remota · acesso pelo portal' : 'Sala ao vivo'}</p>
                    <h4 className="font-head text-lg font-black text-[#25104A]">{sala.titulo}</h4>
                    <p className="text-xs font-semibold text-[#5B4B86]">
                      {modInfo.nome} · {(sala.questaoIds || []).length} questões · {sala.tempoSegundos || 60}s/rodada
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2D9F7]">
                    <Link
                      href={`/aula-gamificada/sala/${encodeURIComponent(sala.codigo)}`}
                      className="flex-1 min-h-10 inline-flex items-center justify-center rounded-xl bg-[#6315D9] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#5411B8]"
                    >
                      Painel docente
                    </Link>
                    <Link
                      href={`/aula-gamificada/projecao/${encodeURIComponent(sala.codigo)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-10 inline-flex items-center justify-center rounded-xl border border-[#25104A] bg-[#25104A] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#180A30]"
                    >
                      Telão ↗
                    </Link>
                  </div>
                  <GerirSalaBotoes codigo={sala.codigo} modoAplicacao={sala.modoAplicacao} obterToken={obterToken} onSalaCriada={nova=>{setOcultas(prev=>[...prev,sala.codigo]);onSalaCriada?.(nova);}} onArquivada={id=>setOcultas(prev=>[...prev,id])} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
