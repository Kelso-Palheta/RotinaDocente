import { aplicacaoEncerrada, estadoEfetivoAplicacao, falhaFormulario, idEstavelValido, LIMITE_DESTINATARIOS, reaberturaAtiva } from '@/dominio/formularios/estados';
import { hashCanonicoTexto } from '@/dominio/formularios/modelo';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';
export async function reabrirPendentes(service, ator, aplicacaoId, body = {}) {
  if (ator?.tipo !== 'professor') throw falhaFormulario(403, 'Acesso exclusivo do professor.');
  const uid = idEstavelValido(ator.uid, 'Identificador docente');
  const id = idEstavelValido(aplicacaoId, 'Aplicação');
  const requestId = idEstavelValido(body.requestId, 'Operação');
  const expectedRevision = Number(body.expectedRevision),
    prazoEmMs = Number(body.prazoEmMs);
  if (!Number.isInteger(expectedRevision) || expectedRevision < 1) throw falhaFormulario(422, 'Revisão esperada inválida.');
  if (!Number.isSafeInteger(prazoEmMs) || prazoEmMs <= 0 || prazoEmMs > 8640000000000000) throw falhaFormulario(422, 'Prazo inválido.');
  if (!Array.isArray(body.destIds) || !body.destIds.length || body.destIds.length > LIMITE_DESTINATARIOS) throw falhaFormulario(422, 'Selecione de 1 a 400 pendentes.');
  const destIds = body.destIds.map(d => idEstavelValido(d, 'Destinatário')).sort();
  if (new Set(destIds).size !== destIds.length) throw falhaFormulario(422, 'Destinatários repetidos.');
  const hashOp = hashCanonicoTexto({
    destIds,
    prazoEmMs,
    expectedRevision
  });
  const {
    store
  } = service;
  return store.runTransaction(async tx => {
    const apRef = store.doc(`aplicacoesFormularios/${id}`),
      opRef = store.doc(`aplicacoesFormularios/${id}/operacoes/${requestId}`);
    const ap = await store.ler(apRef, tx);
    if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
    if (ap.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
    const op = await store.ler(opRef, tx);
    if (op) {
      if (op.ownerUid !== uid) throw falhaFormulario(403, 'Acesso não autorizado.');
      if (op.tipo !== 'reabrir_pendentes' || op.hashOp !== hashOp) throw falhaFormulario(409, 'Identificador reutilizado em outra operação.');
      return {
        aplicacao: ap,
        reabertura: op.resultado,
        replay: true
      };
    }
    const agora = service.agora();
    if (prazoEmMs <= agora) throw falhaFormulario(422, 'O novo prazo deve estar no futuro.');
    if ((ap.revisao || 1) !== expectedRevision) throw falhaFormulario(409, 'Aplicação alterada. Atualize a lista antes de reabrir.');
    if (ap.estado === 'arquivada' || !aplicacaoEncerrada(ap, agora)) throw falhaFormulario(409, 'Reabra somente uma aplicação encerrada ou com prazo vencido.');
    const [turmas, anteriores] = await Promise.all([store.lerTurmasDocente(uid, tx), store.listarAplicacoesFormulario(uid, ap.formId, ap.turmaId, tx),
    // Compartilha a barreira transacional da publicação, sem modificar o lock.
    store.ler(store.doc(`formulariosPedagogicos/${ap.formId}/turmasPublicadas/${ap.turmaId}`), tx)]);
    if (anteriores.some(a => a.id !== id && (estadoEfetivoAplicacao(a, agora) === 'aberta' || reaberturaAtiva(a, agora)))) {
      throw falhaFormulario(409, 'Existe outra aplicação aberta deste formulário para esta turma. Use ou encerre a aplicação atual.');
    }
    const turma = (turmas || []).find(t => t.id === ap.turmaId && !t.arquivada);
    if (!turma) throw falhaFormulario(409, 'A turma não está ativa. Atualize a lista.');
    const alunos = new Set((turma.alunos || []).map(a => a.id));
    const selecionados = await Promise.all(destIds.map(async destId => {
      const ref = store.doc(`aplicacoesFormularios/${id}/destinatarios/${destId}`);
      const [dest, resposta] = await Promise.all([store.ler(ref, tx), store.ler(store.doc(`aplicacoesFormularios/${id}/respostas/${destId}`), tx)]);
      if (!dest || dest.revogado || dest.ownerUid !== uid || dest.aplicacaoId !== id || dest.turmaId !== ap.turmaId || dest.versaoId !== ap.versaoId || dest.formId && dest.formId !== ap.formId || !alunos.has(dest.alunoId) || destId !== destIdCanonico(uid, ap.turmaId, dest.alunoId)) {
        throw falhaFormulario(409, 'Um destinatário não está elegível. Atualize a lista.');
      }
      if (dest.enviadoEmMs || resposta) throw falhaFormulario(409, 'Um aluno selecionado já enviou. Atualize a lista; a resposta foi preservada.');
      return {
        ref,
        dest
      };
    }));
    if (prazoEmMs <= service.agora()) throw falhaFormulario(422, 'O novo prazo venceu durante a conferência. Informe um prazo futuro.');
    const resultado = {
      destIds,
      prazoEmMs,
      liberadoEmMs: agora
    };
    const atualizada = {
      ...ap,
      revisao: expectedRevision + 1,
      reaberturaAteEmMs: Math.max(ap.reaberturaAteEmMs || 0, prazoEmMs)
    };
    for (const {
      ref,
      dest
    } of selecionados) tx.set(ref, {
      ...dest,
      reabertura: {
        prazoEmMs,
        geracao: ap.geracaoAcesso || 0,
        liberadoEmMs: agora
      }
    });
    tx.set(apRef, atualizada);
    tx.set(store.doc(`aplicacoesFormularios/${id}/eventos/${service.gerarId()}`), {
      tipo: 'reabertura_pendentes',
      atorUid: uid,
      emMs: agora,
      ...resultado
    });
    tx.set(opRef, {
      tipo: 'reabrir_pendentes',
      ownerUid: uid,
      hashOp,
      resultado
    });
    return {
      aplicacao: atualizada,
      reabertura: resultado,
      replay: false
    };
  });
}
