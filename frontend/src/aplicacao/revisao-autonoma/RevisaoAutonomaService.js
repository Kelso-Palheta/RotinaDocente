import { validarAvatar, AVATAR_PADRAO } from '@/dominio/revisao-autonoma/avatares';
import { executarComResponsavelConsumo, executarSemResponsavelAluno } from '@/infraestrutura/consumo/contextoServidor';
import { MODALIDADES, obterModalidade } from '@/dominio/aula-gamificada/modalidades';
import { criarSessaoJogos, projetarJogos, resumoJogos, aplicarAcaoJogos } from './sessaoJogos';
import { embaralhar, falha, idPadrao, inteiroFaixa, segmento, textoObrigatorio } from '@/dominio/aula-gamificada/comum';
import { validarParaRevisao } from '@/dominio/aula-gamificada/questoes';
import { resolverQuestaoParaModalidade } from '@/dominio/aula-gamificada/variantes';
import {
  configuracaoValida,
  distribuirReforco,
  planejarFasesPorQuantidade,
  MAX_QUESTOES_V2,
  MAX_FASES_V2,
} from '@/dominio/revisao-autonoma/plataformaV2';
import {
  MAX_QUESTOES_SESSAO,
  ORDEM_NIVEIS,
  contarPorNivel,
  ordenarQuestoesProgressivas,
  selecionarQuestoesProgressivas,
} from '@/dominio/revisao-autonoma/selecaoProgressiva';
import { LIMITE_BYTES_SESSAO, aplicarAcaoV2, assinaturaV2, montarFasesV2, projetarV2, resumoV2, tamanhoEmBytes } from './sessaoV2';

const raiz = key => `revisaoAutonomaAlunos/${key}`;
const sessaoPath = (key, id) => `${raiz(key)}/sessoes/${segmento(id, { max: 80 })}`;
const questoesPath = uid => `aulaGamificadaDocentes/${uid}/questoes`;
const publicada = (q, turmaId) => q?.status === 'revisada' && q.revisaoAutonomaLiberada === true && q.turmaIdsRevisaoAutonoma?.includes(String(turmaId));
const elegivel = (q, turmaId, modo = null) => {
  if (!publicada(q, turmaId)) return false;
  if (!modo) return !!resolverQuestaoParaModalidade(q, 'quiz', { exigirAprovada: true });
  const resolvida = resolverQuestaoParaModalidade(q, modo, { exigirAprovada: true });
  return !!resolvida && resolvida.questao.tipo !== 'resposta_aberta';
};

export class RevisaoAutonomaService {
  constructor({ store, agora = Date.now, gerarId = idPadrao }) { this.store = store; this.agora = agora; this.gerarId = gerarId; }
  aluno(ator) {
    if (ator?.tipo !== 'aluno' || !/^[a-f0-9]{64}$/.test(ator.loginKey || '')) throw falha(401, 'Entre pelo Portal do Aluno.');
    return ator.loginKey;
  }
  async turmas(uid, reader = this.store) {
    for (const path of [`professores/${uid}/turmas/data`, `users/${uid}/turmas/data`, `professores/${uid}`]) {
      const data = await reader.get(path);
      if (Array.isArray(data?.turmas)) return data.turmas;
    }
    return [];
  }
  async autorizar(key, professorId, reader = this.store) {
    segmento(professorId, { max: 128 });
    return executarSemResponsavelAluno(async () => {
      const v = await reader.get(`alunoLogin/${key}/vinculos/${professorId}`);
      if (!v || v.revogado || v.professorUid !== professorId) throw falha(403, 'Sua matrícula não está ativa com este professor.');
      const turma = (await this.turmas(professorId, reader)).find(t => String(t.id) === String(v.turmaId) && !t.arquivada);
      if (!turma?.alunos?.some(a => String(a.id) === String(v.alunoId))) throw falha(403, 'Sua matrícula não está ativa nesta turma.');
      return turma;
    });
  }
  async publicar(ator, body) {
    if (ator?.tipo !== 'professor') throw falha(403, 'Apenas o professor pode liberar conteúdo.');
    const uid = segmento(ator.uid, { max: 128 });
    const id = segmento(body.questaoId, { max: 60 });
    if (!Array.isArray(body.turmaIds) || body.turmaIds.length > 30) throw falha(422, 'Escolha as turmas autorizadas.');
    const ids = [...new Set(body.turmaIds.map(String))];
    return this.store.transaction(async tx => {
      const q = await tx.get(`${questoesPath(uid)}/${id}`);
      if (!q) throw falha(404, 'Questão não encontrada no seu banco.');
      if (q.revision !== body.expectedRevision) throw falha(409, 'A questão mudou. Atualize antes de liberar.');
      if (!['multipla_escolha','pares','ordenacao'].includes(q.tipo)) throw falha(422, 'A revisão autônoma precisa de uma questão objetiva.');
      validarParaRevisao(q);
      if (q.status !== 'revisada') throw falha(422, 'Aprove a revisão da questão antes de liberar.');
      const turmas = await this.turmas(uid, tx);
      if (ids.some(id => !turmas.some(t => String(t.id) === id && !t.arquivada))) throw falha(403, 'Uma das turmas não pertence à sua conta.');
      const proximaRev = q.revision + 1;
      const variantesAtualizadas = q.variantes ? { ...q.variantes } : undefined;
      if (variantesAtualizadas) {
        for (const [fmt, v] of Object.entries(variantesAtualizadas)) {
          if (v && v.hashFonte === q.hashFonte) {
            variantesAtualizadas[fmt] = { ...v, revisaoFonte: proximaRev };
          }
        }
      }
      const questao = {
        ...q,
        ...(variantesAtualizadas ? { variantes: variantesAtualizadas } : {}),
        turmaIdsRevisaoAutonoma: ids,
        revisaoAutonomaLiberada: ids.length > 0,
        revision: proximaRev,
        atualizadoEmMs: this.agora(),
      };
      tx.set(`${questoesPath(uid)}/${id}`, questao);
      return { questao };
    });
  }
  async catalogo(ator) {
    const key = this.aluno(ator);
    const vinculos = await this.store.list(`alunoLogin/${key}/vinculos`);
    const grupos = new Map();
    const jogos = new Map();
    for (const v of vinculos) {
      if (!v.professorUid || v.revogado) continue;
      let turma;
      try { turma = await this.autorizar(key, v.professorUid); } catch (e) { if (e.status === 403) continue; throw e; }
      const banco = await executarComResponsavelConsumo(
        v.professorUid,
        () => this.store.list(questoesPath(v.professorUid), [['revisaoAutonomaLiberada', '==', true]]),
      );
      for (const q of banco.filter(q => publicada(q, turma.id))) {
        const anoEscolar = q.anoEscolar ? String(q.anoEscolar).trim() : '';
        const item = { professorId: v.professorUid, turma: turma.nome || 'Minha turma', disciplina: q.disciplina, anoEscolar, conteudo: q.conteudo, dificuldade: q.dificuldade };
        const id = JSON.stringify(item);
        const formas = [
          ['multipla_escolha', 'quiz'],
          ['pares', 'memoria'],
          ['ordenacao', 'ordenacao'],
        ];
        for (const [tipo, modoRef] of formas) {
          const resolvida = resolverQuestaoParaModalidade(q, modoRef, { exigirAprovada: true });
          if (!resolvida) continue;
          if (tipo === 'multipla_escolha') grupos.set(id, { ...item, quantidade: (grupos.get(id)?.quantidade || 0) + 1 });
          const chave = JSON.stringify([item, tipo]);
          jogos.set(chave, { ...item, tipo, modalidades: MODALIDADES.filter(m => m.tiposQuestoes.includes(tipo)).map(m => m.id), quantidade: (jogos.get(chave)?.quantidade || 0) + 1 });
        }
      }
    }
    return { conteudos: [...grupos.values()], jogos:[...jogos.values()] };
  }
  projetar(s) {
    if (s.schema === 3) return projetarJogos(s);
    if (s.schema === 2) return projetarV2(s);
    const q = s.questoes[s.indice];
    const r = s.respostas[s.indice];
    return { id: s.id, revision: s.revision, fase: s.fase, indice: s.indice, total: s.questoes.length, disciplina: s.disciplina, conteudo: s.conteudo, dificuldade: s.dificuldade,
      ...(s.estrategia ? { estrategia: s.estrategia } : {}),
      ...(s.composicao ? { composicao: s.composicao } : {}),
      ...(s.usarTodas ? { usarTodas: true } : {}),
      ...(s.anoEscolar !== undefined ? { anoEscolar: s.anoEscolar } : {}),
      acertos: s.respostas.filter(r => r.correta).length, erros: s.respostas.filter(r => !r.correta).length,
      questao: s.fase !== 'concluida' && q ? { id: q.id, enunciado: q.enunciado, alternativas: q.alternativas.map(({ id, texto }) => ({ id, texto })), ...(q.imagem ? { imagem: q.imagem } : {}) } : null,
      feedback: s.fase === 'feedback' && r ? { correta: r.correta, alternativaId: r.alternativaId, respostaCorreta: q.respostaCorreta, explicacao: q.explicacao } : null,
    };
  }
  resumo(s) {
    if (s.schema === 3) return resumoJogos(s);
    if (s.schema === 2) return resumoV2(s);
    return { id: s.id, professorId: s.professorId, turmaId: s.turmaId, disciplina: s.disciplina, conteudo: s.conteudo, dificuldade: s.dificuldade,
      ...(s.estrategia ? { estrategia: s.estrategia } : {}),
      ...(s.composicao ? { composicao: s.composicao } : {}),
      ...(s.usarTodas ? { usarTodas: true } : {}),
      ...(s.anoEscolar !== undefined ? { anoEscolar: s.anoEscolar } : {}),
      fase: s.fase, progresso: s.respostas.length, total: s.questoes.length, acertos: s.respostas.filter(r => r.correta).length, erros: s.respostas.filter(r => !r.correta).length, atualizadoEmMs: s.atualizadoEmMs };
  }
  async lerSessao(key, id, tx = this.store) {
    return executarSemResponsavelAluno(async () => {
      const s = await tx.get(sessaoPath(key, id));
      if (!s) throw falha(404, 'Revisão não encontrada na sua conta.');
      const turma = await this.autorizar(key, s.professorId, tx);
      if (String(turma.id) !== s.turmaId) throw falha(403, 'A matrícula desta revisão mudou.');
      if (s.fase !== 'concluida') {
        const ids = s.schema === 2
          ? s.fases[s.faseIndice].eventos.filter(e => e.estado === 'pendente' || e.estado === 'aberto').map(e => e.questaoId)
          : [s.questoes[s.indice].id];
        await executarComResponsavelConsumo(s.professorId, async () => {
          for (const qid of ids) {
            const q = await tx.get(`${questoesPath(s.professorId)}/${qid}`);
            if (!elegivel(q, turma.id, s.modalidade)) throw falha(403, 'Este conteúdo foi retirado da revisão. Escolha outro conteúdo.');
          }
        });
      }
      return s;
    });
  }
  async obterSessao(ator, id) { return { sessao: this.projetar(await this.lerSessao(this.aluno(ator), id)) }; }
  async criarSessao(ator, body) {
    const key = this.aluno(ator);
    const uid = segmento(body.professorId, { max: 128 });
    const req = segmento(body.requestId, { max: 80 });
    const disciplina = textoObrigatorio(body.disciplina, 'disciplina', { max: 120 });
    const temSerie = body.anoEscolar !== undefined && body.anoEscolar !== null;
    const anoEscolar = temSerie ? String(body.anoEscolar).trim() : null;
    const conteudo = textoObrigatorio(body.conteudo, 'conteúdo', { max: 300 });
    const estrategiaBruta = body.estrategia;
    if (estrategiaBruta !== undefined && estrategiaBruta !== null && estrategiaBruta !== '' && !['fixa', 'progressiva'].includes(estrategiaBruta)) {
      throw falha(422, 'Estratégia de seleção inválida.');
    }
    const estrategia = estrategiaBruta === 'progressiva' ? 'progressiva' : 'fixa';
    if (body.usarTodas !== undefined && typeof body.usarTodas !== 'boolean') {
      throw falha(422, 'Opção de usar todas as questões inválida.');
    }
    const usarTodas = body.usarTodas === true;
    let dificuldade = null;
    if (estrategia === 'fixa') {
      dificuldade = textoObrigatorio(body.dificuldade, 'dificuldade', { max: 20 });
    } else if (body.dificuldade !== undefined && body.dificuldade !== null && body.dificuldade !== '' && body.dificuldade !== 'progressiva') {
      throw falha(422, 'No modo progressivo, não envie uma dificuldade fixa.');
    }
    const modoJogo = body.modalidade ? obterModalidade(body.modalidade).id : null;
    if (body.experiencia != null && !['padrao', 'resgate'].includes(body.experiencia)) throw falha(422, 'Experiência de revisão inválida.');
    const experiencia = body.experiencia === 'resgate' ? 'resgate' : 'padrao';
    if (experiencia === 'resgate' && modoJogo !== 'quiz') throw falha(422, 'O Resgate do Rio precisa da modalidade Quiz.');
    const v2Pedido = !modoJogo && !body.repetirSessaoId && (body.fases !== undefined || estrategia === 'progressiva' || usarTodas);
    const v2ComFasesFixas = v2Pedido && body.fases !== undefined && !usarTodas;
    const v2PorQuantidade = v2Pedido && !v2ComFasesFixas;
    const avatarPedido = v2Pedido ? validarAvatar(body.avatarId) : null;
    const fasesPedidas = v2ComFasesFixas ? inteiroFaixa(body.fases, 'fases', { min: 1, max: MAX_FASES_V2 }) : null;
    const estrelasPedidas = v2ComFasesFixas
      ? inteiroFaixa(body.estrelasPorFase, 'estrelas por fase', { min: 0, max: 3 })
      : v2PorQuantidade
        ? (body.estrelasPorFase === undefined ? 3 : inteiroFaixa(body.estrelasPorFase, 'estrelas por fase', { min: 0, max: 3 }))
        : null;
    const minQtd = experiencia === 'resgate' ? 3 : 1;
    const quantidade = (v2ComFasesFixas || usarTodas) ? null : inteiroFaixa(body.quantidade, 'quantidade', { min: minQtd, max: MAX_QUESTOES_SESSAO });
    let assinatura = modoJogo
      ? JSON.stringify(['jogo', modoJogo, uid, disciplina, conteudo, dificuldade, quantidade, body.novaTentativa === true, body.repetirSessaoId || null])
      : v2ComFasesFixas
        ? JSON.stringify(['v2', uid, disciplina, conteudo, dificuldade, fasesPedidas, estrelasPedidas, body.novaTentativa === true])
        : JSON.stringify([uid, disciplina, conteudo, dificuldade, quantidade, body.repetirSessaoId || null, body.novaTentativa === true]);
    if (temSerie) assinatura = JSON.stringify([...JSON.parse(assinatura), 'anoEscolar', anoEscolar]);
    if (experiencia === 'resgate') assinatura = JSON.stringify([...JSON.parse(assinatura), 'experiencia', experiencia]);
    if (v2Pedido && body.avatarId !== undefined) assinatura = JSON.stringify([...JSON.parse(assinatura), 'avatar', avatarPedido]);
    if (estrategia !== 'fixa' || usarTodas || v2PorQuantidade) {
      assinatura = JSON.stringify([
        ...JSON.parse(assinatura),
        'estrategia', estrategia,
        'usarTodas', usarTodas,
        ...(v2PorQuantidade ? ['v2Qtd', quantidade, estrelasPedidas] : []),
      ]);
    }
    const reqPath = `${raiz(key)}/requisicoes/criar_${req}`;
    return this.store.transaction(async tx => {
      const turma = await this.autorizar(key, uid, tx);
      return executarComResponsavelConsumo(uid, async () => {
        const anterior = await tx.get(reqPath);
        if (anterior) {
          if (anterior.assinatura !== assinatura) throw falha(409, 'Este pedido já foi usado com outra configuração.');
          return { sessao: this.projetar(await this.lerSessao(key, anterior.sessaoId, tx)) };
        }
        const perfil = await tx.get(raiz(key)) || { historico: [] };
        const criacoesRecentes = (perfil.criacoesRecentes || []).filter(t => t > this.agora() - 3600000);
        if (criacoesRecentes.length >= 30) throw falha(429, 'Limite de novas revisões por hora atingido. Retome uma revisão existente.');
        if (perfil.ativaId && !body.novaTentativa && !body.repetirSessaoId) {
          const ativa = await tx.get(sessaoPath(key, perfil.ativaId));
          if (ativa && ativa.fase !== 'concluida') throw falha(409, 'Você tem uma revisão em andamento. Retome-a ou escolha iniciar outra.');
        }
        let questoes = (await tx.list(questoesPath(uid), [['revisaoAutonomaLiberada', '==', true]])).filter(q =>
          elegivel(q, turma.id, modoJogo) &&
          q.disciplina === disciplina &&
          q.conteudo === conteudo &&
          (estrategia === 'progressiva' ? ORDEM_NIVEIS.includes(q.dificuldade) : q.dificuldade === dificuldade) &&
          (!temSerie || String(q.anoEscolar ?? '').trim() === anoEscolar),
        ).map(q => resolverQuestaoParaModalidade(q, modoJogo || 'quiz', { exigirAprovada: true })?.questao || q);
        let v2 = v2Pedido;
        let avatarOrigem = AVATAR_PADRAO;
        let estrategiaFinal = estrategia;
        if (body.repetirSessaoId) {
          const origem = await this.lerSessao(key, body.repetirSessaoId, tx);
          if (origem.professorId !== uid || origem.fase !== 'concluida') throw falha(422, 'Conclua a revisão original antes de praticar seus erros.');
          if (origem.schema === 3 && origem.modalidade !== modoJogo) throw falha(422, 'Mantenha o jogo original para revisar os erros.');
          if (origem.estrategia === 'progressiva' && estrategia !== 'progressiva') {
            throw falha(422, 'Use a estratégia progressiva para revisar os erros desta atividade.');
          }
          v2 = origem.schema === 2;
          if (v2) avatarOrigem = validarAvatar(origem.avatarId);
          if (origem.estrategia === 'progressiva') estrategiaFinal = 'progressiva';
          const erros = new Set(v2 ? origem.fases.flatMap(f => f.eventos).filter(e => e.estado === 'concluido' && !e.correta).map(e => e.questaoId) : origem.respostas.filter(r => !r.correta).map(r => r.questaoId));
          questoes = questoes.filter(q => erros.has(q.id));
          if (estrategiaFinal === 'progressiva') questoes = ordenarQuestoesProgressivas(questoes);
        }
        if (!questoes.length) throw falha(422, 'Não há questões liberadas para esta seleção.');
        if (!body.repetirSessaoId && usarTodas && questoes.length > MAX_QUESTOES_SESSAO) {
          throw falha(422, `Este conteúdo possui ${questoes.length} questões disponíveis, acima do limite máximo de ${MAX_QUESTOES_SESSAO} por sessão.`);
        }
        if (!body.repetirSessaoId && !v2ComFasesFixas && !usarTodas && quantidade > questoes.length) {
          throw falha(422, `Há somente ${questoes.length} questões disponíveis.`);
        }
        const id = segmento(this.gerarId(), { max: 80 });
        if (await tx.get(sessaoPath(key, id))) throw falha(409, 'Não foi possível criar a revisão. Tente novamente.');
        const extrasSessao = {
          ...(temSerie ? { anoEscolar } : {}),
          ...(estrategiaFinal === 'progressiva' ? { estrategia: 'progressiva' } : {}),
          ...(usarTodas ? { usarTodas: true } : {}),
        };
        if (modoJogo) {
          let escolhidas;
          let composicao = null;
          if (body.repetirSessaoId) {
            if (usarTodas && questoes.length > MAX_QUESTOES_SESSAO) {
              throw falha(422, `Há ${questoes.length} erros, acima do limite de ${MAX_QUESTOES_SESSAO} questões por sessão.`);
            }
            escolhidas = usarTodas ? questoes : questoes.slice(0, quantidade);
            if (!escolhidas.length) throw falha(422, 'Não há questões liberadas para esta seleção.');
            if (estrategiaFinal === 'progressiva') composicao = contarPorNivel(escolhidas);
          } else if (estrategiaFinal === 'progressiva') {
            const sel = selecionarQuestoesProgressivas(questoes, { quantidade, usarTodas, seed: id });
            escolhidas = sel.questoes;
            composicao = sel.composicao;
          } else {
            const embaralhadas = embaralhar(questoes, id);
            escolhidas = usarTodas ? embaralhadas : embaralhadas.slice(0, quantidade);
          }
          if (experiencia === 'resgate' && escolhidas.length < 3) throw falha(422, 'O Resgate do Rio precisa de pelo menos três questões distintas.');
          const s = criarSessaoJogos({
            id, modalidade: modoJogo, ...(experiencia === 'resgate' ? { experiencia } : {}), professorId: uid, turmaId: String(turma.id),
            disciplina, conteudo, dificuldade, ...extrasSessao, ...(composicao ? { composicao } : {}),
            questoes: escolhidas, criadoEmMs: this.agora(), atualizadoEmMs: this.agora(),
          });
          if (tamanhoEmBytes(s) > LIMITE_BYTES_SESSAO) throw falha(422,'Treino grande demais. Escolha menos desafios.');
          tx.set(sessaoPath(key,id),s);
          tx.set(raiz(key),{ ...perfil, criacoesRecentes:[...criacoesRecentes,this.agora()], ativaId:id, historico:[this.resumo(s),...(perfil.historico || [])].slice(0,50) });
          tx.set(reqPath,{ assinatura,sessaoId:id });
          return { sessao:this.projetar(s) };
        }
        if (v2) {
          let escolhidasBrutas;
          let composicao = null;
          let contagens;
          if (body.repetirSessaoId) {
            if (questoes.length > MAX_QUESTOES_SESSAO) {
              throw falha(422, `Há ${questoes.length} erros, acima do limite de ${MAX_QUESTOES_SESSAO} questões por sessão.`);
            }
            contagens = questoes.length > MAX_QUESTOES_V2
              ? planejarFasesPorQuantidade(questoes.length, { estrelasPorFase: 3 })
              : distribuirReforco(questoes.length);
            const total = contagens.reduce((a, b) => a + b, 0);
            escolhidasBrutas = (estrategiaFinal === 'progressiva' ? questoes : embaralhar(questoes, id)).slice(0, total);
            if (estrategiaFinal === 'progressiva') composicao = contarPorNivel(escolhidasBrutas);
          } else if (v2ComFasesFixas) {
            const necessarias = fasesPedidas * (estrelasPedidas + 1);
            if (!configuracaoValida(questoes.length, fasesPedidas, estrelasPedidas)) {
              throw falha(422, necessarias > questoes.length
                ? `Esta aventura precisa de ${necessarias} questões e há somente ${questoes.length} liberadas. Escolha uma configuração menor.`
                : `Configuração inválida. Máximo de ${MAX_QUESTOES_V2} questões por aventura.`);
            }
            contagens = Array(fasesPedidas).fill(estrelasPedidas + 1);
            const total = contagens.reduce((a, b) => a + b, 0);
            if (estrategiaFinal === 'progressiva') {
              const sel = selecionarQuestoesProgressivas(questoes, { quantidade: total, usarTodas: false, seed: id });
              escolhidasBrutas = sel.questoes;
              composicao = sel.composicao;
            } else {
              escolhidasBrutas = embaralhar(questoes, id).slice(0, total);
            }
          } else {
            const totalAlvo = usarTodas ? questoes.length : quantidade;
            if (estrategiaFinal === 'progressiva') {
              const sel = selecionarQuestoesProgressivas(questoes, { quantidade: totalAlvo, usarTodas, seed: id });
              escolhidasBrutas = sel.questoes;
              composicao = sel.composicao;
            } else {
              escolhidasBrutas = embaralhar(questoes, id).slice(0, totalAlvo);
            }
            contagens = planejarFasesPorQuantidade(escolhidasBrutas.length, { estrelasPorFase: estrelasPedidas });
          }
          if (!escolhidasBrutas.length) throw falha(422, 'Não há questões liberadas para esta seleção.');
          const escolhidas = escolhidasBrutas.map(q => ({ ...q, alternativas: embaralhar(q.alternativas, `${id}:${q.id}`) }));
          for (const q of escolhidas) validarParaRevisao(q);
          const s = {
            schema: 2, avatarId: avatarPedido || avatarOrigem, layoutVersao: 3, id, professorId: uid, turmaId: String(turma.id),
            disciplina, conteudo, dificuldade, ...extrasSessao, ...(composicao ? { composicao } : {}),
            questoes: escolhidas, fases: montarFasesV2(escolhidas, contagens), faseIndice: 0, abertoId: null, pontosJogo: 0, revision: 1, fase: 'jogando', criadoEmMs: this.agora(), atualizadoEmMs: this.agora(),
          };
          if (tamanhoEmBytes(s) > LIMITE_BYTES_SESSAO) throw falha(422, 'A aventura ficou grande demais. Escolha uma configuração menor.');
          tx.set(sessaoPath(key, id), s);
          tx.set(raiz(key), { ...perfil, criacoesRecentes: [...criacoesRecentes, this.agora()], ativaId: id, historico: [this.resumo(s), ...(perfil.historico || [])].slice(0, 50) });
          tx.set(reqPath, { assinatura, sessaoId: id });
          return { sessao: this.projetar(s) };
        }
        if (body.repetirSessaoId && usarTodas && questoes.length > MAX_QUESTOES_SESSAO) {
          throw falha(422, `Há ${questoes.length} erros, acima do limite de ${MAX_QUESTOES_SESSAO} questões por sessão.`);
        }
        const selecionadasV1 = estrategiaFinal === 'progressiva' && !body.repetirSessaoId
          ? selecionarQuestoesProgressivas(questoes, { quantidade, usarTodas, seed: id }).questoes
          : usarTodas
            ? (estrategiaFinal === 'progressiva' ? questoes : embaralhar(questoes, id))
            : (estrategiaFinal === 'progressiva' ? questoes : embaralhar(questoes, id)).slice(0, quantidade);
        if (!selecionadasV1.length) throw falha(422, 'Não há questões liberadas para esta seleção.');
        questoes = selecionadasV1.map(q => ({ ...q, alternativas: embaralhar(q.alternativas, `${id}:${q.id}`) }));
        for (const q of questoes) validarParaRevisao(q);
        const s = { id, professorId: uid, turmaId: String(turma.id), disciplina, conteudo, dificuldade, ...extrasSessao, questoes, respostas: [], indice: 0, revision: 1, fase: 'jogando', criadoEmMs: this.agora(), atualizadoEmMs: this.agora() };
        if (tamanhoEmBytes(s) > LIMITE_BYTES_SESSAO) throw falha(422, 'A revisão ficou grande demais. Escolha menos questões.');
        tx.set(sessaoPath(key, id), s);
        tx.set(raiz(key), { ...perfil, criacoesRecentes: [...criacoesRecentes, this.agora()], ativaId: id, historico: [this.resumo(s), ...(perfil.historico || [])].slice(0, 50) });
        tx.set(reqPath, { assinatura, sessaoId: id });
        return { sessao: this.projetar(s) };
      });
    });
  }
  async alterar(ator, id, body, acao) {
    const key = this.aluno(ator);
    const req = segmento(body.requestId, { max: 80 });
    const reqPath = `${raiz(key)}/requisicoes/${acao}_${segmento(id, { max: 80 })}_${req}`;
    return this.store.transaction(async tx => {
      const s = await this.lerSessao(key, id, tx);
      return executarComResponsavelConsumo(s.professorId, async () => {
        const assinatura = s.schema === 3 ? JSON.stringify([acao,body.expectedRevision,body.questaoId || null,body.resposta || null]) : s.schema === 2 ? assinaturaV2(acao, body) : JSON.stringify([acao, body.expectedRevision, body.questaoId || null, body.alternativaId || null]);
        const anterior = await tx.get(reqPath);
        if (anterior) {
          if (anterior.assinatura !== assinatura) throw falha(409, 'Este pedido já foi utilizado com outra resposta.');
          return { sessao: this.projetar(s) };
        }
        if (s.revision !== body.expectedRevision) throw falha(409, 'A revisão mudou em outra aba. Retome o progresso atualizado.');
        const perfil = await tx.get(raiz(key)) || { historico: [] };
        if (s.schema === 3) {
          if (acao === 'avancar' && s.indice+1 < s.questoes.length) {
            const proxima = await tx.get(`${questoesPath(s.professorId)}/${s.questoes[s.indice+1].id}`);
            if (!elegivel(proxima,s.turmaId,s.modalidade)) throw falha(403,'O próximo desafio foi retirado pelo professor.');
          }
          const nova = aplicarAcaoJogos(s,body,acao,this.agora());
          if (tamanhoEmBytes(nova) > LIMITE_BYTES_SESSAO) throw falha(422,'Treino grande demais para salvar.');
          tx.set(sessaoPath(key,id),nova);
          tx.set(raiz(key),{ ...perfil,ativaId:nova.fase === 'concluida' ? null : id,historico:[this.resumo(nova),...(perfil.historico || []).filter(r => r.id!==id)].slice(0,50) });
          tx.set(reqPath,{ assinatura });
          return { sessao:this.projetar(nova) };
        }
        if (s.schema === 2) {
          const nova = aplicarAcaoV2(s, body, acao, this.agora());
          if (nova.semMudanca) return { sessao: this.projetar(s) };
          if (tamanhoEmBytes(nova) > LIMITE_BYTES_SESSAO) throw falha(422, 'Sessão grande demais para salvar.');
          tx.set(sessaoPath(key, id), nova);
          tx.set(raiz(key), { ...perfil, ativaId: nova.fase === 'concluida' ? null : id, historico: [this.resumo(nova), ...(perfil.historico || []).filter(r => r.id !== id)].slice(0, 50) });
          tx.set(reqPath, { assinatura });
          return { sessao: this.projetar(nova) };
        }
        if (acao === 'abrir' || acao === 'confirmar') throw falha(409, 'Esta revisão não usa desafios no percurso.');
        const atual = { ...s, revision: s.revision + 1, atualizadoEmMs: this.agora() };
        if (acao === 'responder') {
          const q = s.questoes[s.indice];
          if (s.fase !== 'jogando' || body.questaoId !== q.id) throw falha(409, 'Esta questão já foi respondida ou não é a atual.');
          if (!q.alternativas.some(a => a.id === body.alternativaId)) throw falha(422, 'Escolha uma alternativa válida.');
          atual.respostas = [...s.respostas, { questaoId: q.id, alternativaId: body.alternativaId, correta: body.alternativaId === q.respostaCorreta, respondidoEmMs: this.agora() }];
          atual.fase = 'feedback';
        } else {
          if (s.fase !== 'feedback') throw falha(409, 'Responda e leia a explicação antes de avançar.');
          if (s.indice + 1 === s.questoes.length) atual.fase = 'concluida';
          else {
            const seguinte = await tx.get(`${questoesPath(s.professorId)}/${s.questoes[s.indice + 1].id}`);
            if (!elegivel(seguinte, s.turmaId)) throw falha(403, 'O próximo conteúdo foi retirado pelo professor.');
            atual.indice++;
            atual.fase = 'jogando';
          }
        }
        tx.set(sessaoPath(key, id), atual);
        tx.set(raiz(key), { ...perfil, ativaId: atual.fase === 'concluida' ? null : id, historico: [this.resumo(atual), ...(perfil.historico || []).filter(r => r.id !== id)].slice(0, 50) });
        tx.set(reqPath, { assinatura });
        return { sessao: this.projetar(atual) };
      });
    });
  }
  responder(ator, id, body) { return this.alterar(ator, id, body, 'responder'); }
  avancar(ator, id, body) { return this.alterar(ator, id, body, 'avancar'); }
  abrir(ator, id, body) { return this.alterar(ator, id, body, 'abrir'); }
  confirmar(ator, id, body) { return this.alterar(ator, id, body, 'confirmar'); }
  async historico(ator) {
    const key = this.aluno(ator);
    const perfil = await this.store.get(raiz(key));
    const permitidos = new Map();
    const sessoes = [];
    for (const resumo of perfil?.historico || []) {
      if (!permitidos.has(resumo.professorId)) {
        try { permitidos.set(resumo.professorId, String((await this.autorizar(key, resumo.professorId)).id)); }
        catch (e) { if (e.status !== 403) throw e; permitidos.set(resumo.professorId, null); }
      }
      const turmaAtiva = permitidos.get(resumo.professorId);
      if (turmaAtiva && (!resumo.turmaId || resumo.turmaId === turmaAtiva)) sessoes.push(resumo);
    }
    return { sessoes, ativaId: sessoes.some(s => s.id === perfil?.ativaId) ? perfil.ativaId : null };
  }
}
