import crypto from 'node:crypto';
import {
  aplicacaoEncerrada,
  aplicacaoParaDestinatario,
  classificarSituacaoAluno,
  estadoEfetivoAplicacao,
  falhaFormulario,
  idEstavelValido,
  LIMITE_PAGINACAO_MAX,
  LIMITE_PAGINACAO_PADRAO,
} from '@/dominio/formularios/estados';
import { hashRespostasNormalizadas, validarRespostas } from '@/dominio/formularios/respostas';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
import { executarComResponsavelConsumo } from '@/infraestrutura/consumo/contextoServidor';

function exigirAluno(ator) {
  if (ator?.tipo !== 'aluno' || !/^[a-f0-9]{64}$/.test(ator.loginKey || '')) {
    throw falhaFormulario(401, 'Entre no Portal do Aluno para acessar formulários.');
  }
  return ator.loginKey;
}

function dtoVersaoPublica(versao) {
  return {
    versaoId: versao.versaoId,
    titulo: versao.titulo,
    descricao: versao.descricao || '',
    instrucoes: versao.instrucoes || '',
    disciplina: versao.disciplina || '',
    anoEscolar: versao.anoEscolar || '',
    secoes: versao.secoes || [],
  };
}

function dtoAplicacaoAluno(ap, situacao, agoraMs) {
  return {
    aplicacaoId: ap.id,
    versaoId: ap.versaoId,
    titulo: ap.titulo,
    evento: ap.evento || '',
    turmaNome: ap.turmaNome || '',
    prazoEmMs: ap.prazoEmMs,
    ...(ap.reaberta ? { reaberta: true, prazoOriginalEmMs: ap.prazoOriginalEmMs } : {}),
    estadoEfetivo: estadoEfetivoAplicacao(ap, agoraMs),
    situacao,
    origem: 'central_formularios',
    categoria: 'Avaliação / Formulário',
    rota: `/aluno/formularios/${ap.id}`,
  };
}

export class RespostasAlunoService {
  constructor({ store, agora = () => Date.now(), gerarId = () => crypto.randomUUID() }) {
    this.store = store;
    this.agora = agora;
    this.gerarId = gerarId;
  }

  async _validarElegibilidade(loginKey, ap, tx = null, { somenteLeitura = false } = {}) {
    if (!ap) throw falhaFormulario(404, 'Formulário não encontrado.');
    const vinculo = await this.store.lerVinculoAluno(loginKey, ap.ownerUid, tx);
    if (!vinculo || vinculo.revogado || vinculo.professorUid !== ap.ownerUid || vinculo.turmaId !== ap.turmaId) {
      throw falhaFormulario(403, 'Você não possui vínculo autorizado com esta aplicação.');
    }
    const alunoId = idEstavelValido(vinculo.alunoId, 'Identificador do estudante');
    const turmas = await this.store.lerTurmasDocente(ap.ownerUid, tx);
    const turma = (turmas || []).find((t) => t.id === ap.turmaId && (somenteLeitura || !t.arquivada));
    if (!turma?.alunos?.some((a) => a.id === alunoId)) {
      throw falhaFormulario(403, 'Matrícula não está ativa nesta turma.');
    }
    const destId = destIdCanonico(ap.ownerUid, ap.turmaId, alunoId);
    const dest = await this.store.ler(
      this.store.doc(`aplicacoesFormularios/${ap.id}/destinatarios/${destId}`),
      tx
    );
    if (!dest || dest.revogado) {
      throw falhaFormulario(403, 'Acesso revogado ou não atribuído a este estudante.');
    }
    return { alunoId, destId, dest, turma };
  }

  async listarCards(ator, { limite = LIMITE_PAGINACAO_PADRAO, cursor = null } = {}) {
    const loginKey = exigirAluno(ator);
    const lim = Math.min(Math.max(1, Number(limite) || LIMITE_PAGINACAO_PADRAO), LIMITE_PAGINACAO_MAX);
    const vinculos = await this.store.listarVinculosAluno(loginKey);
    if (!vinculos.length) return { formularios: [], proximoCursor: null };

    const destsPorProf = new Map();
    const turmasPorProf = new Map();
    for (const v of vinculos) {
      const uid = v.professorUid;
      if (!uid || !v.turmaId || !v.alunoId || v.revogado) continue;
      if (!turmasPorProf.has(uid)) {
        turmasPorProf.set(uid, await executarComResponsavelConsumo(uid, () => this.store.lerTurmasDocente(uid)));
      }
      const turma = (turmasPorProf.get(uid) || []).find((t) => t.id === v.turmaId);
      if (turma?.alunos?.some((a) => a.id === v.alunoId)) {
        const lista = destsPorProf.get(uid) || [];
        lista.push(destIdCanonico(uid, v.turmaId, v.alunoId));
        destsPorProf.set(uid, lista);
      }
    }

    if (!destsPorProf.size) return { formularios: [], proximoCursor: null };

    const MAX_RODADAS = 10;
    const loteLimite = lim + 1;
    let fronteiraInicial = null;
    if (cursor && typeof cursor === 'string') {
      try {
        const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
        if (parsed?.v === 2 && parsed.f && typeof parsed.f === 'object') {
          fronteiraInicial = parsed.f;
        }
      } catch {}
    }

    const estados = new Map();
    for (const [uid, profDestIds] of destsPorProf.entries()) {
      const cIni = fronteiraInicial ? fronteiraInicial[uid] : cursor;
      estados.set(uid, {
        uid,
        profDestIds,
        cursor: cIni === '__FIM__' ? null : cIni || null,
        fetchCursor: cIni === '__FIM__' ? null : cIni || null,
        esgotado: cIni === '__FIM__',
        buffer: [],
        lastRaw: null,
      });
    }

    const compararItem = (a, b) => {
      const diff = Number(b.publicadoEmMs || 0) - Number(a.publicadoEmMs || 0);
      if (diff !== 0) return diff;
      return String(b.aplicacaoId || '').localeCompare(String(a.aplicacaoId || ''));
    };

    const ativas = [];
    const vistos = new Set();

    for (let rodada = 0; rodada < MAX_RODADAS; rodada += 1) {
      const pendentesFetch = [...estados.values()].filter(
        (st) => !st.esgotado && st.buffer.length === 0
      );
      if (pendentesFetch.length > 0) {
        await Promise.all(
          pendentesFetch.map(async (st) => {
            const itens = await executarComResponsavelConsumo(st.uid, () =>
              this.store.listarDestinatariosPorAluno(st.profDestIds, {
                limite: loteLimite,
                cursor: st.fetchCursor,
              })
            );
            const brutos = (itens || []).filter(
              (d) => !st.fetchCursor || (d.cursor !== st.fetchCursor && d.aplicacaoId !== st.fetchCursor)
            );
            if (!itens || itens.length < loteLimite) {
              st.esgotado = true;
            }
            if (brutos.length > 0) {
              const ultimo = brutos[brutos.length - 1];
              st.lastRaw = ultimo;
              st.fetchCursor = ultimo.cursor || ultimo.aplicacaoId || st.fetchCursor;
              for (const d of brutos) {
                if (!d.revogado) {
                  st.buffer.push({ ...d, __ownerUid: st.uid });
                }
              }
              st.buffer.sort(compararItem);
            } else {
              st.esgotado = true;
            }
          })
        );
      }

      // Determina fronteira segura: não podemos emitir item mais antigo que o último bruto
      // de qualquer professor que ainda não se esgotou.
      let cutoff = null;
      for (const st of estados.values()) {
        if (!st.esgotado && st.buffer.length === 0 && st.lastRaw) {
          if (!cutoff || compararItem(st.lastRaw, cutoff) < 0) {
            cutoff = st.lastRaw;
          }
        }
      }

      while (ativas.length < lim) {
        let melhor = null;
        let melhorEstado = null;
        for (const st of estados.values()) {
          if (st.buffer.length === 0) continue;
          const topo = st.buffer[0];
          if (cutoff && compararItem(topo, cutoff) > 0) continue;
          if (!melhor || compararItem(topo, melhor) < 0) {
            melhor = topo;
            melhorEstado = st;
          }
        }
        if (!melhor) break;
        melhorEstado.buffer.shift();
        melhorEstado.cursor = melhor.cursor || melhor.aplicacaoId || melhorEstado.cursor;
        const chave = `${melhor.aplicacaoId}::${melhor.destId}`;
        if (!vistos.has(chave)) {
          vistos.add(chave);
          ativas.push(melhor);
        }
      }

      for (const st of estados.values()) {
        if (!st.esgotado && st.buffer.length === 0 && st.fetchCursor) {
          st.cursor = st.fetchCursor;
        }
      }

      const aindaTemTrabalho = [...estados.values()].some(
        (st) => !st.esgotado || st.buffer.length > 0
      );
      if (ativas.length >= lim || !aindaTemTrabalho) {
        break;
      }
    }

    const temMais = [...estados.values()].some((st) => !st.esgotado || st.buffer.length > 0);
    const pagina = ativas.slice(0, lim);
    const agoraMs = this.agora();

    const cards = [];
    for (const dest of pagina) {
      const ownerUid = dest.__ownerUid;
      const ap = await executarComResponsavelConsumo(ownerUid, () =>
        this.store.ler(this.store.doc(`aplicacoesFormularios/${dest.aplicacaoId}`))
      );
      if (!ap) continue;
      const rascunho = !dest.enviadoEmMs
        ? await executarComResponsavelConsumo(ap.ownerUid || ownerUid, () =>
            this.store.ler(
              this.store.doc(`aplicacoesFormularios/${dest.aplicacaoId}/rascunhos/${dest.destId}`)
            )
          )
        : null;
      const situacao = classificarSituacaoAluno(
        { aplicacao: ap, destinatario: dest, resposta: null, rascunho },
        agoraMs
      );
      cards.push(dtoAplicacaoAluno(aplicacaoParaDestinatario(ap, dest, agoraMs), situacao, agoraMs));
    }

    let proximoCursor = null;
    if (temMais) {
      const f = {};
      for (const st of estados.values()) {
        f[st.uid] = st.esgotado && st.buffer.length === 0 ? '__FIM__' : st.cursor || null;
      }
      proximoCursor = Buffer.from(JSON.stringify({ v: 2, f })).toString('base64url');
    }

    return {
      formularios: cards,
      proximoCursor,
    };
  }

  async obterFormulario(ator, aplicacaoId) {
    const loginKey = exigirAluno(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const ap = await this.store.ler(this.store.doc(`aplicacoesFormularios/${id}`));
    const { destId, dest } = await this._validarElegibilidade(loginKey, ap, null, {
      somenteLeitura: true,
    });

    const [versao, rascunho, resposta] = await executarComResponsavelConsumo(ap.ownerUid, () =>
      Promise.all([
        this.store.ler(this.store.doc(`formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`)),
        this.store.ler(this.store.doc(`aplicacoesFormularios/${id}/rascunhos/${destId}`)),
        this.store.ler(this.store.doc(`aplicacoesFormularios/${id}/respostas/${destId}`)),
      ])
    );
    if (!versao) throw falhaFormulario(404, 'Versão do formulário não encontrada.');

    const agoraMs = this.agora();
    const situacao = classificarSituacaoAluno(
      { aplicacao: ap, destinatario: dest, resposta, rascunho },
      agoraMs
    );

    return {
      aplicacao: dtoAplicacaoAluno(aplicacaoParaDestinatario(ap, dest, agoraMs), situacao, agoraMs),
      formulario: dtoVersaoPublica(versao),
      rascunho: rascunho
        ? {
            revisao: rascunho.revisao || 1,
            respostas: rascunho.respostas || {},
            atualizadoEmMs: rascunho.atualizadoEmMs || 0,
          }
        : null,
      recibo: resposta
        ? {
            reciboId: resposta.reciboId,
            enviadoEmMs: resposta.enviadoEmMs,
            versaoId: resposta.versaoId,
            respostas: resposta.respostas || {},
          }
        : null,
    };
  }

  async salvarRascunho(ator, aplicacaoId, body = {}) {
    const loginKey = exigirAluno(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const versaoId = idEstavelValido(body?.versaoId, 'Identificador da versão');
    const expectedRevision = body?.expectedRevision === undefined ? 0 : Number(body.expectedRevision);
    if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
      throw falhaFormulario(422, 'Revisão do rascunho inválida.');
    }

    return this.store.runTransaction(async (tx) => {
      const ap = await this.store.ler(this.store.doc(`aplicacoesFormularios/${id}`), tx);
      const { destId, dest } = await this._validarElegibilidade(loginKey, ap, tx);
      return executarComResponsavelConsumo(ap.ownerUid, async () => {
        if (ap.versaoId !== versaoId) throw falhaFormulario(409, 'Versão divergente da aplicação.');
        if (aplicacaoEncerrada(aplicacaoParaDestinatario(ap, dest, this.agora()), this.agora())) {
          throw falhaFormulario(409, 'Esta aplicação já foi encerrada.');
        }

        const [versao, respostaExistente, rascunhoAtual] = await Promise.all([
          this.store.ler(this.store.doc(`formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`), tx),
          this.store.ler(this.store.doc(`aplicacoesFormularios/${id}/respostas/${destId}`), tx),
          this.store.ler(this.store.doc(`aplicacoesFormularios/${id}/rascunhos/${destId}`), tx),
        ]);
        if (respostaExistente) throw falhaFormulario(409, 'Formulário já enviado.');
        if (!versao) throw falhaFormulario(404, 'Versão não encontrada.');

        const atualRev = rascunhoAtual?.revisao || 0;
        if (expectedRevision !== atualRev) {
          throw falhaFormulario(409, 'Rascunho alterado em outra aba. Recarregue antes de salvar.');
        }

        const normalizadas = validarRespostas(versao, body?.respostas || {}, { permitirParcial: true });
        const agoraMs = this.agora();
        const novoRascunho = {
          destId,
          aplicacaoId: id,
          versaoId,
          revisao: atualRev + 1,
          respostas: normalizadas,
          atualizadoEmMs: agoraMs,
        };
        tx.set(this.store.doc(`aplicacoesFormularios/${id}/rascunhos/${destId}`), novoRascunho);
        return novoRascunho;
      });
    });
  }

  async enviarResposta(ator, aplicacaoId, body = {}) {
    const loginKey = exigirAluno(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const versaoId = idEstavelValido(body?.versaoId, 'Identificador da versão');
    const requestId = idEstavelValido(body?.requestId, 'Identificador da operação');

    return this.store.runTransaction(async (tx) => {
      // Leituras antes de qualquer escrita
      const apRef = this.store.doc(`aplicacoesFormularios/${id}`);
      const ap = await this.store.ler(apRef, tx);
      const { alunoId, destId, dest } = await this._validarElegibilidade(loginKey, ap, tx);
      return executarComResponsavelConsumo(ap.ownerUid, async () => {
        if (ap.versaoId !== versaoId) throw falhaFormulario(409, 'Versão divergente da aplicação.');

        const destRef = this.store.doc(`aplicacoesFormularios/${id}/destinatarios/${destId}`);
        const respRef = this.store.doc(`aplicacoesFormularios/${id}/respostas/${destId}`);
        const rascRef = this.store.doc(`aplicacoesFormularios/${id}/rascunhos/${destId}`);
        const verRef = this.store.doc(`formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`);

        const [versao, respostaExistente, rascunhoAtual] = await Promise.all([
          this.store.ler(verRef, tx),
          this.store.ler(respRef, tx),
          this.store.ler(rascRef, tx),
        ]);
        if (!versao) throw falhaFormulario(404, 'Versão do formulário não encontrada.');

        const normalizadas = validarRespostas(versao, body?.respostas || {}, { permitirParcial: false });
        const hash = hashRespostasNormalizadas(normalizadas);

        if (respostaExistente) {
          if (
            respostaExistente.requestId === requestId &&
            respostaExistente.hash === hash &&
            respostaExistente.versaoId === versaoId
          ) {
            return {
              recibo: {
                reciboId: respostaExistente.reciboId,
                enviadoEmMs: respostaExistente.enviadoEmMs,
                versaoId: respostaExistente.versaoId,
              },
              replay: true,
            };
          }
          throw falhaFormulario(409, 'Resposta já enviada anteriormente para esta aplicação.');
        }

        const agoraMs = this.agora();
        if (aplicacaoEncerrada(aplicacaoParaDestinatario(ap, dest, agoraMs), agoraMs)) {
          throw falhaFormulario(409, 'O prazo desta aplicação já encerrou.');
        }

        const reciboId = `rec_${this.gerarId()}`;
        const respostaDoc = {
          destId,
          aplicacaoId: id,
          formId: ap.formId,
          versaoId,
          ownerUid: ap.ownerUid,
          turmaId: ap.turmaId,
          alunoId,
          alunoNome: dest.alunoNome || '',
          requestId,
          hash,
          reciboId,
          respostas: normalizadas,
          enviadoEmMs: agoraMs,
        };

        tx.set(respRef, respostaDoc);
        tx.set(destRef, {
          ...dest,
          enviadoEmMs: agoraMs,
          reciboId,
          requestId,
        });
        if (rascunhoAtual) {
          tx.delete(rascRef);
        }

        return {
          recibo: {
            reciboId,
            enviadoEmMs: agoraMs,
            versaoId,
          },
          replay: false,
        };
      });
    });
  }
}
