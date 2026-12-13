import crypto from 'node:crypto';
import {
  estadoEfetivoAplicacao,
  reaberturaAtiva,
  falhaFormulario,
  idEstavelValido,
  LIMITE_DESTINATARIOS,
  LIMITE_PAGINACAO_MAX,
  LIMITE_PAGINACAO_PADRAO,
} from '@/dominio/formularios/estados';
import { normalizarFormulario, hashCanonicoTexto } from '@/dominio/formularios/modelo';
import { instanciarModelo } from '@/dominio/formularios/modelosJogosEscolares';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';

function exigirProfessor(ator) {
  if (ator?.tipo !== 'professor') throw falhaFormulario(403, 'Acesso exclusivo do professor.');
  return idEstavelValido(ator.uid, 'Identificador docente');
}

function limitePaginacao(v) {
  const n = Number(v ?? LIMITE_PAGINACAO_PADRAO);
  if (!Number.isInteger(n) || n < 1) return LIMITE_PAGINACAO_PADRAO;
  return Math.min(n, LIMITE_PAGINACAO_MAX);
}

export class FormulariosService {
  constructor({ store, agora = () => Date.now(), gerarId = () => crypto.randomUUID() }) {
    this.store = store;
    this.agora = agora;
    this.gerarId = gerarId;
  }

  async listarTurmas(ator) {
    const uid = exigirProfessor(ator);
    const turmas = await this.store.lerTurmasDocente(uid);
    return {
      turmas: (turmas || [])
        .filter((t) => t && !t.arquivada)
        .map((t) => ({
          id: t.id,
          nome: String(t.nome || '').slice(0, 120),
          alunos: (t.alunos || []).map((a) => ({
            id: a.id,
            nome: String(a.nome || '').slice(0, 140),
          })),
        })),
    };
  }

  async listar(ator, { cursor = null, limite } = {}) {
    const uid = exigirProfessor(ator);
    const { itens, proximoCursor } = await this.store.listarFormulariosDocente(uid, {
      limite: limitePaginacao(limite),
      cursor: cursor ? idEstavelValido(cursor, 'Cursor') : null,
    });
    return {
      formularios: itens.map((f) => ({
        id: f.id,
        titulo: f.titulo,
        disciplina: f.disciplina || '',
        anoEscolar: f.anoEscolar || '',
        modeloOrigem: f.modeloOrigem || null,
        revisao: f.revisao || 1,
        atualizadoEmMs: f.atualizadoEmMs || 0,
        totalPerguntas: (f.secoes || []).reduce((acc, s) => acc + (s.perguntas?.length || 0), 0),
      })),
      proximoCursor,
    };
  }

  async criar(ator, body = {}) {
    const uid = exigirProfessor(ator);
    const id = this.gerarId();
    let docBase;
    if (body?.modeloId) {
      docBase = instanciarModelo(body.modeloId, id);
    } else if (body?.copiarDeId) {
      const origId = idEstavelValido(body.copiarDeId, 'Identificador do formulário de origem');
      const orig = await this.store.ler(this.store.doc(`formulariosPedagogicos/${origId}`));
      if (!orig) throw falhaFormulario(404, 'Formulário de origem não encontrado.');
      if (orig.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado ao formulário de origem.');
      docBase = normalizarFormulario({
        ...orig,
        id,
        titulo: `Cópia de ${orig.titulo}`.slice(0, 180),
      });
    } else if (body?.formulario) {
      docBase = normalizarFormulario({ ...body.formulario, id });
    } else {
      docBase = normalizarFormulario({
        id,
        titulo: 'Novo formulário pedagógico',
        descricao: '',
        instrucoes: 'Responda considerando sua experiência nas atividades.',
        secoes: [
          {
            id: 'sec_1',
            titulo: 'Seção inicial',
            perguntas: [
              {
                id: 'perg_1',
                tipo: 'texto_longo',
                enunciado: 'Registre sua percepção ou reflexão principal.',
                obrigatoria: true,
              },
            ],
          },
        ],
      });
    }

    const agora = this.agora();
    const registro = {
      ...docBase,
      ownerUid: uid,
      revisao: 1,
      criadoEmMs: agora,
      atualizadoEmMs: agora,
    };
    await this.store.doc(`formulariosPedagogicos/${id}`).set(registro);
    return registro;
  }

  async obter(ator, formId) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(formId, 'Identificador do formulário');
    const doc = await this.store.ler(this.store.doc(`formulariosPedagogicos/${id}`));
    if (!doc) throw falhaFormulario(404, 'Formulário não encontrado.');
    if (doc.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado a este formulário.');
    return doc;
  }

  async atualizar(ator, formId, body = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(formId, 'Identificador do formulário');
    const expectedRevision = Number(body?.expectedRevision);
    if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
      throw falhaFormulario(422, 'Revisão esperada inválida.');
    }
    const normalizado = normalizarFormulario({ ...(body?.formulario || {}), id });

    return this.store.runTransaction(async (tx) => {
      const ref = this.store.doc(`formulariosPedagogicos/${id}`);
      const atual = await this.store.ler(ref, tx);
      if (!atual) throw falhaFormulario(404, 'Formulário não encontrado.');
      if (atual.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado a este formulário.');
      if ((atual.revisao || 1) !== expectedRevision) {
        throw falhaFormulario(409, 'Este formulário foi alterado em outra aba. Recarregue antes de salvar.');
      }
      const atualizado = {
        ...normalizado,
        ownerUid: uid,
        revisao: expectedRevision + 1,
        criadoEmMs: atual.criadoEmMs || this.agora(),
        atualizadoEmMs: this.agora(),
      };
      tx.set(ref, atualizado);
      return atualizado;
    });
  }

  async publicar(ator, formId, body = {}) {
    const uid = exigirProfessor(ator);
    const id = idEstavelValido(formId, 'Identificador do formulário');
    const expectedRevision = Number(body?.expectedRevision);
    if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
      throw falhaFormulario(422, 'Revisão esperada inválida.');
    }
    const turmaId = idEstavelValido(body?.turmaId, 'Identificador da turma');
    const requestId = idEstavelValido(body?.requestId, 'Identificador da operação');
    const prazoEmMs = Number(body?.prazoEmMs);
    const agora = this.agora();
    if (!Number.isFinite(prazoEmMs) || prazoEmMs <= agora) {
      throw falhaFormulario(422, 'O prazo da aplicação deve estar no futuro.');
    }

    if (!Array.isArray(body?.destinatarioIds) || body.destinatarioIds.length < 1) {
      throw falhaFormulario(422, 'Selecione ao menos um destinatário da turma.');
    }
    if (body.destinatarioIds.length > LIMITE_DESTINATARIOS) {
      throw falhaFormulario(422, `Limite de ${LIMITE_DESTINATARIOS} destinatários por aplicação excedido.`);
    }
    const destIdsUnicos = [...new Set(body.destinatarioIds.map((d) => idEstavelValido(d, 'Destinatário')))];
    if (destIdsUnicos.length !== body.destinatarioIds.length) {
      throw falhaFormulario(422, 'Lista de destinatários contém identificadores repetidos.');
    }

    const tituloAplicacao =
      typeof body?.tituloAplicacao === 'string' && body.tituloAplicacao.trim()
        ? body.tituloAplicacao.trim().slice(0, 180)
        : null;
    const eventoNome =
      typeof body?.evento === 'string' && body.evento.trim() ? body.evento.trim().slice(0, 120) : '';

    const hashOperacao = hashCanonicoTexto({
      formId: id,
      expectedRevision,
      turmaId,
      destinatarioIds: [...destIdsUnicos].sort(),
      prazoEmMs,
      tituloAplicacao,
      eventoNome,
    });

    return this.store.runTransaction(async (tx) => {
      // Todas as leituras antes de qualquer escrita
      const opRef = this.store.doc(`formulariosPedagogicos/${id}/operacoesPublicacao/${requestId}`);
      const formRef = this.store.doc(`formulariosPedagogicos/${id}`);
      const lockRef = this.store.doc(`formulariosPedagogicos/${id}/turmasPublicadas/${turmaId}`);
      const [opExistente, formDoc, turmas] = await Promise.all([
        this.store.ler(opRef, tx),
        this.store.ler(formRef, tx),
        this.store.lerTurmasDocente(uid, tx),
        this.store.ler(lockRef, tx),
      ]);

      if (opExistente) {
        if (opExistente.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
        if (opExistente.hashOperacao !== hashOperacao) {
          throw falhaFormulario(409, 'Identificador de publicação reutilizado com outra configuração.');
        }
        const [apExistente, verExistente] = await Promise.all([
          this.store.ler(this.store.doc(`aplicacoesFormularios/${opExistente.aplicacaoId}`), tx),
          this.store.ler(this.store.doc(`formulariosPedagogicos/${id}/versoes/${opExistente.versaoId}`), tx),
        ]);
        if (!apExistente) throw falhaFormulario(409, 'A aplicação desta publicação foi excluída. Inicie uma nova publicação.');
        return { aplicacao: apExistente, versao: verExistente, replay: true };
      }

      if (!formDoc) throw falhaFormulario(404, 'Formulário não encontrado.');
      if (formDoc.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado a este formulário.');
      if ((formDoc.revisao || 1) !== expectedRevision) {
        throw falhaFormulario(409, 'O formulário foi alterado antes da publicação.');
      }

      if (body?.bloquearDuplicataAberta === true) {
        const anteriores = await this.store.listarAplicacoesFormulario(uid, id, turmaId, tx);
        if (anteriores.some(ap => (estadoEfetivoAplicacao(ap, agora) === 'aberta' || reaberturaAtiva(ap, agora)))) {
          throw falhaFormulario(
            409,
            'Já existe uma aplicação aberta deste formulário para esta turma. Acompanhe ou encerre a aplicação atual antes de publicar outra.'
          );
        }
      }

      const turma = (turmas || []).find((t) => t.id === turmaId && !t.arquivada);
      if (!turma) throw falhaFormulario(404, 'Turma ativa não encontrada no cadastro do professor.');

      const mapaAlunos = new Map((turma.alunos || []).map((a) => [a.id, a]));
      for (const alunoId of destIdsUnicos) {
        if (!mapaAlunos.has(alunoId)) {
          throw falhaFormulario(422, `Estudante ${alunoId} não pertence à turma selecionada.`);
        }
      }

      const formularioValidado = normalizarFormulario(formDoc);
      const versaoId = `v_${expectedRevision}_${this.gerarId().slice(0, 8)}`;
      const aplicacaoId = this.gerarId();
      const eventoId = this.gerarId();

      const versaoDoc = {
        ...formularioValidado,
        versaoId,
        formId: id,
        ownerUid: uid,
        revisaoOrigem: expectedRevision,
        publicadoEmMs: agora,
        hashSnapshot: hashCanonicoTexto(formularioValidado),
      };

      const aplicacaoDoc = {
        id: aplicacaoId,
        ownerUid: uid,
        formId: id,
        versaoId,
        turmaId,
        turmaNome: String(turma.nome || '').slice(0, 120),
        titulo: tituloAplicacao || formularioValidado.titulo,
        evento: eventoNome,
        modeloOrigem: formularioValidado.modeloOrigem || null,
        prazoEmMs,
        estado: 'aberta',
        revisao: 1,
        totalDestinatariosOriginal: destIdsUnicos.length,
        publicadoEmMs: agora,
      };

      tx.set(this.store.doc(`formulariosPedagogicos/${id}/versoes/${versaoId}`), versaoDoc);
      tx.set(this.store.doc(`aplicacoesFormularios/${aplicacaoId}`), aplicacaoDoc);

      for (const alunoId of destIdsUnicos) {
        const destId = destIdCanonico(uid, turmaId, alunoId);
        const aluno = mapaAlunos.get(alunoId);
        tx.set(this.store.doc(`aplicacoesFormularios/${aplicacaoId}/destinatarios/${destId}`), {
          destId,
          modulo: 'central_formularios',
          aplicacaoId,
          formId: id,
          versaoId,
          ownerUid: uid,
          turmaId,
          alunoId,
          alunoNome: String(aluno?.nome || '').slice(0, 140),
          publicadoEmMs: agora,
          revogado: false,
          enviadoEmMs: null,
          reciboId: null,
        });
      }

      tx.set(this.store.doc(`aplicacoesFormularios/${aplicacaoId}/eventos/${eventoId}`), {
        id: eventoId,
        tipo: 'publicacao',
        atorUid: uid,
        emMs: agora,
        destinatarios: destIdsUnicos.length,
      });

      tx.set(opRef, {
        requestId,
        ownerUid: uid,
        aplicacaoId,
        versaoId,
        hashOperacao,
        emMs: agora,
      });

      tx.set(lockRef, {
        aplicacaoId,
        turmaId,
        formId: id,
        ownerUid: uid,
        publicadoEmMs: agora,
      });

      return { aplicacao: aplicacaoDoc, versao: versaoDoc, replay: false };
    });
  }
}
