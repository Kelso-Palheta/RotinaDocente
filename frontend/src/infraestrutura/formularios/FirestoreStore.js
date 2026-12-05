import crypto from 'node:crypto';
import { lerTurmasDocente } from './acessoServidor';
import { idEstavelValido } from '@/dominio/formularios/estados';

export function destIdCanonico(ownerUid, turmaId, alunoId) {
  return crypto
    .createHash('sha256')
    .update(`${ownerUid}::${turmaId}::${alunoId}`)
    .digest('hex')
    .slice(0, 40);
}

export class FirestoreFormulariosStore {
  constructor({ db }) {
    this.db = db;
  }

  doc(path) {
    return this.db.doc(path);
  }

  async ler(ref, tx = null) {
    const snap = tx ? await tx.get(ref) : await ref.get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async lerTurmasDocente(ownerUid, tx = null) {
    const reader = tx ? (ref) => tx.get(ref) : (ref) => ref.get();
    return lerTurmasDocente(this.db, ownerUid, reader);
  }

  async lerVinculoAluno(loginKey, ownerUid, tx = null) {
    idEstavelValido(ownerUid, 'Identificador docente');
    return this.ler(this.db.doc(`alunoLogin/${loginKey}/vinculos/${ownerUid}`), tx);
  }

  async listarVinculosAluno(loginKey) {
    const snap = await this.db.collection(`alunoLogin/${loginKey}/vinculos`).get();
    return (snap.docs || []).map((d) => ({ id: d.id, ...d.data() }));
  }

  async listarFormulariosDocente(ownerUid, { limite = 20, cursor = null } = {}) {
    let q = this.db
      .collection('formulariosPedagogicos')
      .where('ownerUid', '==', ownerUid)
      .orderBy('atualizadoEmMs', 'desc')
      .limit(limite + 1);
    if (cursor) {
      const cursorSnap = await this.db.doc(`formulariosPedagogicos/${cursor}`).get();
      if (cursorSnap.exists) q = q.startAfter(cursorSnap);
    }
    const snap = await q.get();
    const docs = (snap.docs || []).map((d) => ({ id: d.id, ...d.data() }));
    const temMais = docs.length > limite;
    const itens = temMais ? docs.slice(0, limite) : docs;
    return { itens, proximoCursor: temMais ? itens[itens.length - 1]?.id || null : null };
  }

  async listarAplicacoesDocente(ownerUid, { turmaId = null, estado = null, limite = 20, cursor = null } = {}) {
    let q = this.db
      .collection('aplicacoesFormularios')
      .where('ownerUid', '==', ownerUid);
    if (turmaId) q = q.where('turmaId', '==', turmaId);
    if (estado) q = q.where('estado', '==', estado);
    q = q.orderBy('publicadoEmMs', 'desc').limit(limite + 1);
    if (cursor) {
      const cursorSnap = await this.db.doc(`aplicacoesFormularios/${cursor}`).get();
      if (cursorSnap.exists) q = q.startAfter(cursorSnap);
    }
    const snap = await q.get();
    const docs = (snap.docs || []).map((d) => ({ id: d.id, ...d.data() }));
    const temMais = docs.length > limite;
    const itens = temMais ? docs.slice(0, limite) : docs;
    return { itens, proximoCursor: temMais ? itens[itens.length - 1]?.id || null : null };
  }

  async listarDestinatariosAplicacao(aplicacaoId, { limite = 400 } = {}) {
    const snap = await this.db
      .collection(`aplicacoesFormularios/${aplicacaoId}/destinatarios`)
      .limit(limite)
      .get();
    return (snap.docs || []).map((d) => ({ id: d.id, ...d.data() }));
  }

  async listarRespostasAplicacao(aplicacaoId, { limite = 20, cursor = null } = {}) {
    let q = this.db
      .collection(`aplicacoesFormularios/${aplicacaoId}/respostas`)
      .orderBy('enviadoEmMs', 'desc')
      .limit(limite + 1);
    if (cursor) {
      const cursorSnap = await this.db
        .doc(`aplicacoesFormularios/${aplicacaoId}/respostas/${cursor}`)
        .get();
      if (cursorSnap.exists) q = q.startAfter(cursorSnap);
    }
    const snap = await q.get();
    const docs = (snap.docs || []).map((d) => ({ id: d.id, ...d.data() }));
    const temMais = docs.length > limite;
    const itens = temMais ? docs.slice(0, limite) : docs;
    return { itens, proximoCursor: temMais ? itens[itens.length - 1]?.id || null : null };
  }

  async listarDestinatariosPorAluno(destIds, { limite = 20, cursor = null } = {}) {
    if (!destIds.length) return [];
    let cursorObj = null;
    if (cursor && typeof cursor === 'string') {
      try {
        const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
        if (parsed && Number.isFinite(Number(parsed.publicadoEmMs)) && typeof parsed.aplicacaoId === 'string') {
          cursorObj = { publicadoEmMs: Number(parsed.publicadoEmMs), aplicacaoId: parsed.aplicacaoId };
        }
      } catch {}
    }

    const resultados = [];
    for (const destId of destIds) {
      let q = this.db
        .collectionGroup('destinatarios')
        .where('modulo', '==', 'central_formularios')
        .where('destId', '==', destId)
        .orderBy('publicadoEmMs', 'desc')
        .orderBy('aplicacaoId', 'desc');
      if (cursorObj && typeof q.startAfter === 'function') {
        q = q.startAfter(cursorObj.publicadoEmMs, cursorObj.aplicacaoId);
      }
      const snap = await q.limit(limite).get();
      for (const d of snap.docs || []) {
        const data = d.data();
        const cursorItem =
          Number.isFinite(Number(data?.publicadoEmMs)) && typeof data?.aplicacaoId === 'string'
            ? Buffer.from(
                JSON.stringify({ publicadoEmMs: Number(data.publicadoEmMs), aplicacaoId: data.aplicacaoId })
              ).toString('base64url')
            : data?.aplicacaoId || null;
        resultados.push({ id: d.id, ...data, cursor: cursorItem });
      }
    }
    resultados.sort((a, b) => {
      const diff = Number(b.publicadoEmMs || 0) - Number(a.publicadoEmMs || 0);
      if (diff !== 0) return diff;
      return String(b.aplicacaoId || '').localeCompare(String(a.aplicacaoId || ''));
    });
    if (cursorObj) {
      return resultados.filter((item) => {
        const pub = Number(item.publicadoEmMs || 0);
        if (pub < cursorObj.publicadoEmMs) return true;
        if (pub > cursorObj.publicadoEmMs) return false;
        return String(item.aplicacaoId || '') < cursorObj.aplicacaoId;
      });
    }
    return resultados;
  }

  runTransaction(fn) {
    return this.db.runTransaction(fn);
  }

  async listarAplicacoesFormulario(ownerUid, formId, turmaId, tx) {
    const query = this.db.collection('aplicacoesFormularios')
      .where('ownerUid', '==', ownerUid).where('formId', '==', formId)
      .where('turmaId', '==', turmaId);
    const snap = await tx.get(query);
    if (!Array.isArray(snap.docs)) throw new Error('Consulta transacional inválida.');
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  }

  async possuiRascunhosAplicacao(id, tx) {
    const snap = await tx.get(this.db.collection(`aplicacoesFormularios/${id}/rascunhos`).limit(1));
    if (!Array.isArray(snap.docs)) throw new Error('Consulta transacional inválida.');
    return snap.docs.length > 0;
  }
}
