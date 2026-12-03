import { createHash, randomUUID } from 'node:crypto';
import {
  ehObjeto,
  falha,
  idPadrao,
  idRequisicao,
  segmento,
} from '@/dominio/aula-gamificada/comum';
import { normalizarQuestao, validarQuestao } from '@/dominio/aula-gamificada/questoes';
import {
  FORMATOS_OBJETIVOS_JOGOS,
  gerarVariantesDeterministicas,
  hashFonteQuestao,
  prepararPreviaRetroativaAcervo,
  validarPadraoQuatroAlternativas,
} from '@/dominio/aula-gamificada/variantes';

const questoesCol = (uid) => `aulaGamificadaDocentes/${uid}/questoes`;
const questaoPath = (uid, id) => `${questoesCol(uid)}/${id}`;
const reqPath = (uid, chave) => `aulaGamificadaDocentes/${uid}/requisicoes/${chave}`;
const copia = (v) => structuredClone(v);
const hashOp = (...partes) =>
  createHash('sha256').update(partes.map(String).join('::')).digest('hex').slice(0, 32);
const TTL_RESERVA_MS = 120_000;

const emVooPorStore = new WeakMap();
function mapaEmVoo(store) {
  if (!store || typeof store !== 'object') return new Map();
  let mapa = emVooPorStore.get(store);
  if (!mapa) {
    mapa = new Map();
    emVooPorStore.set(store, mapa);
  }
  return mapa;
}

function hashConteudoVariante(dados) {
  return dados ? hashOp(JSON.stringify(dados)) : null;
}

function possuiReservaAtual(opAtual, tentativaId, fencingToken) {
  return Boolean(
    opAtual &&
      opAtual.estado === 'em_andamento' &&
      opAtual.tentativaId === tentativaId &&
      Number(opAtual.fencingToken) === fencingToken
  );
}

function varianteVistaCompativel(esperada, v) {
  if (!v || (v.versaoVariante === undefined && v.hashVariante === undefined)) return true;
  if (esperada === undefined || esperada === null) return false;
  if (typeof esperada === 'number' || typeof esperada === 'string') {
    if (v.versaoVariante !== undefined && Number(esperada) !== Number(v.versaoVariante)) {
      return false;
    }
    return true;
  }
  if (!ehObjeto(esperada)) return false;
  if (
    v.versaoVariante !== undefined &&
    Number(esperada.versaoVariante) !== Number(v.versaoVariante)
  ) {
    return false;
  }
  if (
    esperada.hashVariante !== undefined &&
    v.hashVariante !== undefined &&
    esperada.hashVariante !== v.hashVariante
  ) {
    return false;
  }
  return true;
}

function validarVarianteGerada(questaoOrigem, formato, bruto) {
  if (!ehObjeto(bruto)) throw falha(422, `Variante ${formato} inválida.`);
  const {
    alternativas: _a,
    pares: _p,
    itens: _i,
    respostaCorreta: _r,
    variantes: _v,
    ...metaOrigem
  } = questaoOrigem;
  const entrada = {
    ...metaOrigem,
    tipo: formato,
    ...bruto,
  };
  if (formato === 'ordenacao') {
    if (!String(entrada.criterioOrdenacao || '').trim()) {
      throw falha(422, 'Variante de ordenação exige critério explícito.');
    }
    if (Array.isArray(entrada.itens) && entrada.itens.some((it) => Number.isFinite(Number(it?.ordem)))) {
      entrada.itens = [...entrada.itens].sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));
    }
  }
  const normalizada = normalizarQuestao(entrada, { gerarId: idPadrao });
  validarQuestao(normalizada);
  if (formato === 'multipla_escolha') {
    validarPadraoQuatroAlternativas(normalizada, { exigirQuatro: true });
    return {
      enunciado: normalizada.enunciado,
      alternativas: normalizada.alternativas.map((a) => ({ id: a.id, texto: a.texto })),
      respostaCorreta: normalizada.respostaCorreta,
      explicacao: normalizada.explicacao || questaoOrigem.explicacao || '',
    };
  }
  if (formato === 'pares') {
    return {
      enunciado: normalizada.enunciado,
      pares: normalizada.pares,
      respostaCorreta: normalizada.respostaCorreta,
      explicacao: normalizada.explicacao || questaoOrigem.explicacao || '',
    };
  }
  if (formato === 'ordenacao') {
    return {
      enunciado: normalizada.enunciado,
      criterioOrdenacao: String(entrada.criterioOrdenacao).trim(),
      itens: normalizada.itens,
      respostaCorreta: normalizada.respostaCorreta,
      explicacao: normalizada.explicacao || questaoOrigem.explicacao || '',
    };
  }
  return {
    enunciado: normalizada.enunciado,
    respostaEsperada: bruto.respostaEsperada || '',
    explicacao: normalizada.explicacao || questaoOrigem.explicacao || '',
  };
}

export class AdaptacaoVariantesService {
  constructor({ store, ia = null, agora = Date.now, gerarId = idPadrao }) {
    this.store = store;
    this.ia = ia;
    this.agora = agora;
    this.gerarId = gerarId;
  }

  docente(ator) {
    if (ator?.tipo !== 'professor') throw falha(403, 'Acesso exclusivo do professor.');
    return segmento(String(ator.uid ?? ''), { campo: 'UID do professor', max: 128 });
  }

  async prepararVariantes(
    ator,
    { questaoId, formatos = FORMATOS_OBJETIVOS_JOGOS, configIA = null, requestId, signal } = {}
  ) {
    const uid = this.docente(ator);
    const id = segmento(String(questaoId ?? ''), { campo: 'ID da questão', max: 60 });
    const reqId = idRequisicao(requestId || this.gerarId());
    const chaveOp = hashOp('adaptar', uid, id, reqId);
    const formatosSolicitados = [...new Set(formatos)]
      .filter((f) => FORMATOS_OBJETIVOS_JOGOS.includes(f))
      .sort();
    const assinaturaBase = hashOp(id, formatosSolicitados.join(','));
    const tentativaId = randomUUID();
    const agoraChamada = this.agora();

    const voo = mapaEmVoo(this.store);
    const existenteVoo = voo.get(chaveOp);
    if (existenteVoo) {
      if (existenteVoo.assinaturaBase !== assinaturaBase) {
        throw falha(409, 'Este pedido já foi usado com outra configuração ou revisão da questão.');
      }
      const expirouVoo = agoraChamada - Number(existenteVoo.iniciadoEmMs || 0) >= TTL_RESERVA_MS;
      if (!expirouVoo) {
        if (!existenteVoo.assinaturaReq) {
          return existenteVoo.promessa;
        }
        const origemAtual = await this.store.get(questaoPath(uid, id));
        if (origemAtual) {
          const assAtual = hashOp(
            id,
            Number(origemAtual.revision || 1),
            hashFonteQuestao(origemAtual),
            formatosSolicitados.join(',')
          );
          if (assAtual !== existenteVoo.assinaturaReq) {
            throw falha(409, 'Este pedido já foi usado com outra configuração ou revisão da questão.');
          }
        }
        return existenteVoo.promessa;
      }
    }

    const registroVoo = {
      assinaturaBase,
      assinaturaReq: null,
      iniciadoEmMs: agoraChamada,
      tentativaId,
      promessa: null,
    };

    const execucao = (async () => {
      const agoraReserva = this.agora();
      const reserva = await this.store.transaction(async (tx) => {
        const origem = await tx.get(questaoPath(uid, id));
        if (!origem) throw falha(404, 'Questão não encontrada no seu banco.');

        const revInicial = Number(origem.revision || 1);
        const hashInicial = hashFonteQuestao(origem);
        const assinaturaReq = hashOp(id, revInicial, hashInicial, formatosSolicitados.join(','));
        registroVoo.assinaturaReq = assinaturaReq;
        const baseDet = gerarVariantesDeterministicas(origem);
        const variantesAtuais = { ...baseDet.variantes, ...(origem.variantes || {}) };

        const opAnterior = await tx.get(reqPath(uid, chaveOp));
        if (opAnterior) {
          if (
            (opAnterior.assinatura && opAnterior.assinatura !== assinaturaReq) ||
            (opAnterior.assinaturaBase && opAnterior.assinaturaBase !== assinaturaBase)
          ) {
            throw falha(409, 'Este pedido já foi usado com outra configuração ou revisão da questão.');
          }
          if (opAnterior.estado === 'concluida') {
            return { imediato: true, resultado: { questao: origem, faltantes: [], replay: true } };
          }
          if (
            opAnterior.estado === 'em_andamento' &&
            agoraReserva - Number(opAnterior.iniciadoEmMs || 0) < TTL_RESERVA_MS
          ) {
            return { imediato: true, resultado: { questao: origem, faltantes: [], emAndamento: true } };
          }
        }

        const faltantes = formatosSolicitados.filter((fmt) => {
          const v = variantesAtuais[fmt];
          if (!v || Number(v.revisaoFonte) !== revInicial || v.hashFonte !== hashInicial) return true;
          return !['pronta', 'aguardando_revisao'].includes(v.status);
        });

        if (!faltantes.length) {
          return { imediato: true, resultado: { questao: origem, faltantes: [], pendentePorChave: false } };
        }

        if (!this.ia?.gerarVariantesAgrupadas || !configIA?.apiKey) {
          return {
            imediato: true,
            resultado: {
              questao: origem,
              faltantes,
              pendentePorChave: true,
              mensagem: 'Origem preservada. Conecte uma chave IA para preparar os formatos faltantes.',
            },
          };
        }

        const fencingToken = Number(opAnterior?.fencingToken || 0) + 1;
        tx.set(reqPath(uid, chaveOp), {
          tipo: 'adaptar',
          estado: 'em_andamento',
          requestId: reqId,
          tentativaId,
          fencingToken,
          assinatura: assinaturaReq,
          assinaturaBase,
          revisaoFonte: revInicial,
          hashFonte: hashInicial,
          iniciadoEmMs: agoraReserva,
          atualizadoEmMs: agoraReserva,
        });

        return {
          imediato: false,
          origem,
          revInicial,
          hashInicial,
          assinaturaReq,
          fencingToken,
          baseDet,
          faltantes,
        };
      });

      if (reserva.imediato) {
        return reserva.resultado;
      }

      const {
        origem,
        revInicial,
        hashInicial,
        assinaturaReq,
        fencingToken,
        baseDet,
        faltantes,
      } = reserva;

      let geradas = {};
      try {
        geradas = await this.ia.gerarVariantesAgrupadas(origem, faltantes, configIA, { signal });
      } catch (e) {
        let possePerdida = false;
        let questaoRetorno = origem;
        await this.store.transaction(async (tx) => {
          const opAtual = await tx.get(reqPath(uid, chaveOp));
          if (!possuiReservaAtual(opAtual, tentativaId, fencingToken)) {
            possePerdida = true;
            questaoRetorno = (await tx.get(questaoPath(uid, id))) || origem;
            return;
          }
          tx.set(reqPath(uid, chaveOp), {
            ...opAtual,
            estado: 'falha',
            atualizadoEmMs: this.agora(),
          });
        }).catch(() => {});
        return {
          questao: questaoRetorno,
          faltantes,
          ...(possePerdida ? { descartadaPorExpiracao: true } : {}),
          falhaIA: e?.message || 'Falha na geração das variantes; origem preservada.',
        };
      }

      // Nunca fazemos I/O de IA dentro de transação. Revalidamos posse (fencing) e revisão/hash.
      return this.store.transaction(async (tx) => {
        const atual = await tx.get(questaoPath(uid, id));
        if (!atual) throw falha(404, 'Questão não encontrada.');
        const opAtual = await tx.get(reqPath(uid, chaveOp));
        if (!possuiReservaAtual(opAtual, tentativaId, fencingToken)) {
          return {
            questao: atual,
            descartadaPorExpiracao: true,
            descartadaPorEdicao: false,
          };
        }
        if (Number(atual.revision || 1) !== revInicial || hashFonteQuestao(atual) !== hashInicial) {
          tx.set(reqPath(uid, chaveOp), {
            ...opAtual,
            estado: 'concluida',
            descartadaPorEdicao: true,
            atualizadoEmMs: this.agora(),
          });
          return { questao: atual, descartadaPorEdicao: true };
        }

        const novasVariantes = { ...(atual.variantes || baseDet.variantes) };
        for (const fmt of faltantes) {
          const existenteVar = novasVariantes[fmt];
          if (
            existenteVar?.aprovada === true &&
            existenteVar?.status === 'pronta' &&
            Number(existenteVar?.revisaoFonte) === revInicial &&
            existenteVar?.hashFonte === hashInicial
          ) {
            continue;
          }
          const bruto = geradas?.[fmt];
          if (!bruto) continue;
          const versaoAnterior = Number(existenteVar?.versaoVariante || 0);
          try {
            const dados = validarVarianteGerada(atual, fmt, bruto);
            novasVariantes[fmt] = {
              formato: fmt,
              status: 'aguardando_revisao',
              origem: 'ia',
              revisaoFonte: revInicial,
              hashFonte: hashInicial,
              versaoVariante: versaoAnterior + 1,
              hashVariante: hashConteudoVariante(dados),
              aprovada: false,
              motivoPendencia: '',
              dados,
            };
          } catch (errVal) {
            novasVariantes[fmt] = {
              formato: fmt,
              status: 'contexto_insuficiente',
              origem: 'ia',
              revisaoFonte: revInicial,
              hashFonte: hashInicial,
              versaoVariante: versaoAnterior + 1,
              hashVariante: null,
              aprovada: false,
              motivoPendencia: errVal?.message || 'Contexto insuficiente para este formato.',
              dados: null,
            };
          }
        }

        const questaoAtualizada = {
          ...atual,
          familiaId: atual.familiaId || atual.id,
          origemQuestaoId: atual.origemQuestaoId || atual.id,
          hashFonte: hashInicial,
          variantes: novasVariantes,
          atualizadoEmMs: this.agora(),
        };
        tx.set(questaoPath(uid, id), questaoAtualizada);
        tx.set(reqPath(uid, chaveOp), {
          ...opAtual,
          estado: 'concluida',
          criadoEmMs: opAtual.iniciadoEmMs ?? agoraReserva,
          atualizadoEmMs: this.agora(),
        });
        return { questao: questaoAtualizada, descartadaPorEdicao: false };
      });
    })();

    registroVoo.promessa = execucao;
    voo.set(chaveOp, registroVoo);
    try {
      return await execucao;
    } finally {
      const registroAtual = voo.get(chaveOp);
      if (registroAtual?.tentativaId === tentativaId) {
        voo.delete(chaveOp);
      }
    }
  }

  async aprovarVariantes(ator, questaoId, body = {}) {
    const uid = this.docente(ator);
    const id = segmento(String(questaoId ?? ''), { campo: 'ID da questão', max: 60 });
    const reqId = idRequisicao(body?.requestId);
    const formatos = Array.isArray(body?.formatos) ? [...new Set(body.formatos)] : [];
    if (!formatos.length) throw falha(422, 'Selecione ao menos uma variante para aprovar.');
    const edicoes = ehObjeto(body?.edicoes) ? body.edicoes : {};
    const versoesVariantes = ehObjeto(body?.versoesVariantes) ? body.versoesVariantes : null;
    const assinatura = hashOp(
      id,
      body?.expectedRevision ?? '',
      [...formatos].sort().join(','),
      JSON.stringify(edicoes),
      JSON.stringify(versoesVariantes || {})
    );

    const chave = hashOp('aprovar_var', uid, id, reqId);
    return this.store.transaction(async (tx) => {
      const ant = await tx.get(reqPath(uid, chave));
      if (ant) {
        if (ant.assinatura && ant.assinatura !== assinatura) {
          throw falha(409, 'Este pedido já foi usado com outro conteúdo.');
        }
        return copia(ant.resposta);
      }

      const atual = await tx.get(questaoPath(uid, id));
      if (!atual) throw falha(404, 'Questão não encontrada no seu banco.');
      if (
        body?.expectedRevision !== undefined &&
        Number(body.expectedRevision) !== Number(atual.revision || 1)
      ) {
        throw falha(409, 'A questão mudou. Recarregue antes de aprovar variantes.');
      }

      const revAtual = Number(atual.revision || 1);
      const hashAtual = hashFonteQuestao(atual);
      const variantes = { ...(atual.variantes || {}) };

      for (const fmt of formatos) {
        const v = variantes[fmt];
        const edicao = edicoes[fmt];
        if (!v && !edicao) throw falha(422, `Variante ${fmt} ainda não foi preparada.`);
        if (v && v.hashFonte !== hashAtual) {
          throw falha(409, `Variante ${fmt} está desatualizada em relação à origem.`);
        }
        if (v && !varianteVistaCompativel(versoesVariantes?.[fmt], v)) {
          throw falha(
            409,
            `A variante ${fmt} mudou após a última prévia. Recarregue e confira o conteúdo antes de aprovar.`
          );
        }
        const dadosFinais = edicao ? validarVarianteGerada(atual, fmt, edicao) : v?.dados;
        if (!dadosFinais) throw falha(422, `Variante ${fmt} ainda não possui conteúdo válido.`);
        variantes[fmt] = {
          ...(v || { formato: fmt, origem: 'docente', motivoPendencia: '' }),
          dados: dadosFinais,
          revisaoFonte: revAtual,
          hashFonte: hashAtual,
          versaoVariante: Number(v?.versaoVariante || 0) + 1,
          hashVariante: hashConteudoVariante(dadosFinais),
          status: 'pronta',
          aprovada: true,
        };
      }

      const formatosProntos = Object.keys(variantes).filter(
        (f) => variantes[f]?.status === 'pronta' && variantes[f]?.aprovada === true
      );

      const questao = {
        ...atual,
        variantes,
        formatosProntos,
        atualizadoEmMs: this.agora(),
      };
      const resposta = { questao };
      tx.set(questaoPath(uid, id), questao);
      tx.set(reqPath(uid, chave), { tipo: 'aprovar_var', requestId: reqId, assinatura, resposta });
      return resposta;
    });
  }

  async previaRetroativa(ator) {
    const uid = this.docente(ator);
    const lista = await this.store.list(questoesCol(uid));
    return prepararPreviaRetroativaAcervo(lista);
  }
}
