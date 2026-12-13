import { reabrirPendentes } from './ReaberturaFormularioService';
import { configurarNota, calcularNota } from '@/dominio/formularios/nota';
import crypto from 'node:crypto';
import {
  estadoEfetivoAplicacao,
  aplicacaoParaDestinatario,
  reaberturaAtiva,
  falhaFormulario,
  idEstavelValido,
  LIMITE_PAGINACAO_MAX,
  LIMITE_PAGINACAO_PADRAO,
} from '@/dominio/formularios/estados';
import { hashCanonicoTexto } from '@/dominio/formularios/modelo';

function exigirProfessor(ator) {
  if (ator?.tipo !== 'professor') throw falhaFormulario(403, 'Acesso exclusivo do professor.');
  return idEstavelValido(ator.uid, 'Identificador docente');
}

function limitePaginacao(v) {
  const n = Number(v ?? LIMITE_PAGINACAO_PADRAO);
  if (!Number.isInteger(n) || n < 1) return LIMITE_PAGINACAO_PADRAO;
  return Math.min(n, LIMITE_PAGINACAO_MAX);
}

export class AplicacoesService {
  constructor({ store, agora = () => Date.now(), gerarId = () => crypto.randomUUID() }) {
    this.store = store;
    this.agora = agora;
    this.gerarId = gerarId;
  }

  async listar(ator, { turmaId = null, estado = null, cursor = null, limite } = {}) {
    const uid = exigirProfessor(ator);
    const { itens, proximoCursor } = await this.store.listarAplicacoesDocente(uid, {
      turmaId: turmaId ? idEstavelValido(turmaId, 'Turma') : null,
      estado: estado || null,
      cursor: cursor ? idEstavelValido(cursor, 'Cursor') : null,
      limite: limitePaginacao(limite),
    });
    const agora = this.agora();
    return {
      aplicacoes: itens.map((a) => ({
        id: a.id,
        formId: a.formId,
        versaoId: a.versaoId,
        turmaId: a.turmaId,
        turmaNome: a.turmaNome || '',
        titulo: a.titulo,
        evento: a.evento || '',
        prazoEmMs: a.prazoEmMs,
        estado: a.estado,
        estadoEfetivo: estadoEfetivoAplicacao(a, agora),
        revisao: a.revisao || 1,
        totalDestinatariosOriginal: a.totalDestinatariosOriginal || 0,
        publicadoEmMs: a.publicadoEmMs || 0,
        ...(reaberturaAtiva(a, agora) ? { reaberturaAtiva: true, reaberturaAteEmMs: a.reaberturaAteEmMs } : {}),
      })),
      proximoCursor,
    };
  }

  async obterAcompanhamento(ator, aplicacaoId) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const ap = await this.store.ler(this.store.doc(`aplicacoesFormularios/${id}`));
    if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
    if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado a esta aplicação.');

    const [versao, destinatarios, turmas] = await Promise.all([
      this.store.ler(this.store.doc(`formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`)),
      this.store.listarDestinatariosAplicacao(id),
      this.store.lerTurmasDocente(uid),
    ]);

    const turma = (turmas || []).find((t) => t.id === ap.turmaId);
    const alunosAtivos = new Set((turma?.alunos || []).map((a) => a.id));
    const turmaAtiva = Boolean(turma && !turma.arquivada);

    let recebidos = 0;
    let pendentes = 0;
    let indisponiveis = 0;

    const listaDestinatarios = destinatarios.map((d) => {
      const enviado = Boolean(d.enviadoEmMs);
      const elegivelAtual = !d.revogado && turmaAtiva && alunosAtivos.has(d.alunoId);
      if (enviado) recebidos += 1;
      else if (elegivelAtual) pendentes += 1;
      else indisponiveis += 1;

      return {
        destId: d.destId,
        alunoId: d.alunoId,
        alunoNome: d.alunoNome || '',
        enviado,
        enviadoEmMs: d.enviadoEmMs || null,
        reciboId: d.reciboId || null,
        revogado: Boolean(d.revogado),
        elegivelAtual,
        ...(elegivelAtual && aplicacaoParaDestinatario(ap, d, this.agora()).reaberta ? { prazoReaberturaEmMs: d.reabertura.prazoEmMs } : {}),
      };
    });

    return {
      aplicacao: {
        ...ap,
        estadoEfetivo: estadoEfetivoAplicacao(ap, this.agora()),
        reaberturaAtiva: reaberturaAtiva(ap, this.agora()),
      },
      versao,
      contagens: {
        totalHistorico: ap.totalDestinatariosOriginal || destinatarios.length,
        ativos: recebidos + pendentes,
        recebidos,
        pendentes,
        indisponiveis,
      },
      destinatarios: listaDestinatarios,
    };
  }

  async listarNotas(ator, aplicacaoId, { cursor = null, limite } = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(aplicacaoId, 'Aplicação');
    const ap = await this.store.ler(this.store.doc(`aplicacoesFormularios/${id}`));
    if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
    if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
    if (!ap.calculoNota) throw falhaFormulario(422, 'Ative o cálculo antes de carregar as notas.');
    const versao = await this.store.ler(this.store.doc(`formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`));
    const lote = await this.store.listarRespostasAplicacao(id, {
      cursor: cursor ? idEstavelValido(cursor, 'Cursor') : null, limite: limitePaginacao(limite),
    });
    return {
      revisaoCalculo: ap.calculoNota.revisao, valorMaximo: ap.calculoNota.valorMaximo,
      notas: lote.itens.map(r => {
        const resultado = r.versaoId === ap.versaoId ? calcularNota(versao, r.respostas, ap.calculoNota) : null;
        return { destId: r.id, notaCalculada: {
          estado: resultado?.estado || 'revisao', nota: resultado?.nota ?? null,
          valorMaximo: ap.calculoNota.valorMaximo, revisao: ap.calculoNota.revisao,
        } };
      }),
      proximoCursor: lote.proximoCursor,
    };
  }

  async configurarCalculoNota(ator, aplicacaoId, body = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(aplicacaoId, 'Aplicação');
    const requestId = idEstavelValido(body.requestId, 'Operação');
    if (!Number.isInteger(body.expectedRevision) || body.expectedRevision < 1) throw falhaFormulario(422, 'Revisão esperada inválida.');
    return this.store.runTransaction(async tx => {
      const ref = this.store.doc(`aplicacoesFormularios/${id}`);
      const opRef = this.store.doc(`aplicacoesFormularios/${id}/operacoes/${requestId}`);
      const [ap, op] = await Promise.all([this.store.ler(ref, tx), this.store.ler(opRef, tx)]);
      if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
      if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
      const versao = await this.store.ler(this.store.doc(`formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`), tx);
      const config = configurarNota(versao, body.valorMaximo);
      const hash = hashCanonicoTexto({ ...config, expectedRevision: body.expectedRevision });
      if (op) {
        if (op.tipo !== 'calculo_nota' || op.ownerUid !== uid || op.hash !== hash) throw falhaFormulario(409, 'Identificador reutilizado em outra configuração.');
        return { aplicacao: ap, replay: true };
      }
      if ((ap.revisao || 1) !== body.expectedRevision) throw falhaFormulario(409, 'Aplicação alterada. Atualize a lista antes de salvar.');
      const calculoNota = { ...config, revisao: (ap.calculoNota?.revisao || 0) + 1, autorUid: uid, configuradoEmMs: this.agora() };
      const atualizada = { ...ap, calculoNota, revisao: body.expectedRevision + 1 };
      tx.set(ref, atualizada);
      tx.set(opRef, { tipo: 'calculo_nota', ownerUid: uid, hash, configuracao: calculoNota, configuracaoAnterior: ap.calculoNota || null });
      return { aplicacao: atualizada, replay: false };
    });
  }

  async listarRespostas(ator, aplicacaoId, { cursor = null, limite, destId = null } = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const ap = await this.store.ler(this.store.doc(`aplicacoesFormularios/${id}`));
    if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
    if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');

    const versao = ap.calculoNota ? await this.store.ler(this.store.doc(`formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`)) : null;
    const comNota = resposta => ap.calculoNota ? { ...resposta, notaCalculada: resposta.versaoId === ap.versaoId ? calcularNota(versao, resposta.respostas, ap.calculoNota) : { estado: 'revisao', nota: null, valorMaximo: ap.calculoNota.valorMaximo } } : resposta;
    if (destId) {
      const did = idEstavelValido(destId, 'Destinatário');
      const [resp, dest] = await Promise.all([
        this.store.ler(this.store.doc(`aplicacoesFormularios/${id}/respostas/${did}`)),
        this.store.ler(this.store.doc(`aplicacoesFormularios/${id}/destinatarios/${did}`)),
      ]);
      if (!resp) throw falhaFormulario(404, 'Resposta não encontrada.');
      return {
        respostas: [
          {
            ...comNota(resp),
            alunoNome: dest?.alunoNome || '',
          },
        ],
        proximoCursor: null,
      };
    }

    const { itens, proximoCursor } = await this.store.listarRespostasAplicacao(id, {
      limite: limitePaginacao(limite),
      cursor: cursor ? idEstavelValido(cursor, 'Cursor') : null,
    });
    return { respostas: itens.map(comNota), proximoCursor };
  }

  async reabrir(ator, aplicacaoId, body) {
    return reabrirPendentes(this, ator, aplicacaoId, body);
  }

  async encerrar(ator, aplicacaoId, body = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const expectedRevision = Number(body?.expectedRevision);
    if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
      throw falhaFormulario(422, 'Revisão esperada inválida.');
    }
    const requestId = idEstavelValido(body?.requestId, 'Identificador da operação');

    return this.store.runTransaction(async (tx) => {
      const apRef = this.store.doc(`aplicacoesFormularios/${id}`);
      const opRef = this.store.doc(`aplicacoesFormularios/${id}/operacoes/${requestId}`);
      const [ap, op] = await Promise.all([this.store.ler(apRef, tx), this.store.ler(opRef, tx)]);

      if (op) {
        if (op.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
        if (op.tipo !== 'encerrar') throw falhaFormulario(409, 'Identificador reutilizado em outra operação.');
        return { aplicacao: ap, replay: true };
      }

      if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
      if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
      if ((ap.revisao || 1) !== expectedRevision) {
        throw falhaFormulario(409, 'Aplicação alterada em outra sessão.');
      }

      const agora = this.agora();
      const atualizada = {
        ...ap,
        estado: 'encerrada',
        geracaoAcesso: (ap.geracaoAcesso || 0) + 1,
        reaberturaAteEmMs: null,
        encerradoEmMs: agora,
        revisao: expectedRevision + 1,
      };
      const eventoId = this.gerarId();
      tx.set(apRef, atualizada);
      tx.set(this.store.doc(`aplicacoesFormularios/${id}/eventos/${eventoId}`), {
        id: eventoId,
        tipo: 'encerramento',
        atorUid: uid,
        emMs: agora,
      });
      tx.set(opRef, { requestId, tipo: 'encerrar', ownerUid: uid, emMs: agora });
      return { aplicacao: atualizada, replay: false };
    });
  }

  async revogarDestinatario(ator, aplicacaoId, body = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const destId = idEstavelValido(body?.destId, 'Identificador do destinatário');
    const expectedRevision = Number(body?.expectedRevision);
    if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
      throw falhaFormulario(422, 'Revisão esperada inválida.');
    }
    const requestId = idEstavelValido(body?.requestId, 'Identificador da operação');
    const motivo = typeof body?.motivo === 'string' ? body.motivo.trim().slice(0, 300) : '';
    const hashOp = hashCanonicoTexto({ destId, motivo });

    return this.store.runTransaction(async (tx) => {
      const apRef = this.store.doc(`aplicacoesFormularios/${id}`);
      const destRef = this.store.doc(`aplicacoesFormularios/${id}/destinatarios/${destId}`);
      const opRef = this.store.doc(`aplicacoesFormularios/${id}/operacoes/${requestId}`);
      const [ap, dest, op] = await Promise.all([
        this.store.ler(apRef, tx),
        this.store.ler(destRef, tx),
        this.store.ler(opRef, tx),
      ]);

      if (op) {
        if (op.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
        if (op.hashOp !== hashOp) throw falhaFormulario(409, 'Identificador reutilizado.');
        return { destinatario: dest, replay: true };
      }

      if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
      if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
      if ((ap.revisao || 1) !== expectedRevision) throw falhaFormulario(409, 'Aplicação alterada.');
      if (!dest) throw falhaFormulario(404, 'Destinatário não encontrado nesta aplicação.');

      const agora = this.agora();
      const destAtualizado = { ...dest, revogado: true, revogadoEmMs: agora, motivoRevogacao: motivo };
      const eventoId = this.gerarId();
      tx.set(destRef, destAtualizado);
      tx.set(apRef, { ...ap, revisao: expectedRevision + 1 });
      tx.set(this.store.doc(`aplicacoesFormularios/${id}/eventos/${eventoId}`), {
        id: eventoId,
        tipo: 'revogacao_destinatario',
        atorUid: uid,
        destId,
        emMs: agora,
      });
      tx.set(opRef, { requestId, tipo: 'revogar', hashOp, ownerUid: uid, emMs: agora });
      return { destinatario: destAtualizado, replay: false };
    });
  }

  async excluir(ator, aplicacaoId, body = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(aplicacaoId, 'Identificador da aplicação');
    const expectedRevision = Number(body?.expectedRevision);
    if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
      throw falhaFormulario(422, 'Revisão esperada inválida.');
    }

    const aplicacao = await this.store.ler(this.store.doc(`aplicacoesFormularios/${id}`));
    if (!aplicacao) throw falhaFormulario(404, 'Aplicação não encontrada.');
    if (aplicacao.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado a esta aplicação.');

    const [destinatarios, respostasExistentes] = await Promise.all([
      this.store.listarDestinatariosAplicacao(id),
      this.store.listarRespostasAplicacao(id, { limite: 1 }),
    ]);
    if (respostasExistentes?.itens?.length > 0) {
      throw falhaFormulario(
        409,
        'Não é possível excluir uma aplicação que já possui respostas enviadas. Use "Encerrar aplicação" para preservar as entregas.'
      );
    }

    return this.store.runTransaction(async (tx) => {
      const apRef = this.store.doc(`aplicacoesFormularios/${id}`);
      const destRefs = (destinatarios || []).map((d) =>
        this.store.doc(`aplicacoesFormularios/${id}/destinatarios/${d.id}`)
      );

      const [ap, ...destDocs] = await Promise.all([
        this.store.ler(apRef, tx),
        ...destRefs.map((ref) => this.store.ler(ref, tx)),
      ]);

      if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
      if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado a esta aplicação.');
      if ((ap.revisao || 1) !== expectedRevision) {
        throw falhaFormulario(409, 'Aplicação alterada em outra sessão. Atualize a lista antes de excluir.');
      }

      if (destDocs.some((d) => d && d.enviadoEmMs)) {
        throw falhaFormulario(
          409,
          'Não é possível excluir uma aplicação que já possui respostas enviadas. Use "Encerrar aplicação" para preservar as entregas.'
        );
      }

      const lockRef =
        ap.formId && ap.turmaId
          ? this.store.doc(`formulariosPedagogicos/${ap.formId}/turmasPublicadas/${ap.turmaId}`)
          : null;
      const lockDoc = lockRef ? await this.store.ler(lockRef, tx) : null;

      if (await this.store.possuiRascunhosAplicacao(id, tx)) {
        throw falhaFormulario(409, 'Há rascunhos nesta aplicação. Use Encerrar aplicação para preservar o conteúdo dos alunos.');
      }

      for (let i = 0; i < destRefs.length; i += 1) {
        if (destDocs[i]) tx.delete(destRefs[i]);
      }
      tx.delete(apRef);
      if (lockRef && lockDoc?.aplicacaoId === id) {
        tx.delete(lockRef);
      }

      return { excluida: true, aplicacaoId: id };
    });
  }
}
