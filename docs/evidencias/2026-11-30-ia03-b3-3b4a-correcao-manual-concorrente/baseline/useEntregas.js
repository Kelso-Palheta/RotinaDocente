"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { prepararCorrecaoManual, registrarCorrecaoAnterior } from '@/dominio/atividades/correcaoManual';
import { entregaNoEscopo } from '@/dominio/diario/sincronizacaoAtividades';
import { obterContaAtualIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { useOptionalAuth } from '@/lib/auth-context';
import { corrigirAtividade, detectarRespostasSimilares } from '@/utils/atividades/correcaoIA';

const REGEX_ESPACO_OU_CONTROLE = /\s|[\u0000-\u001f\u007f]/;

function normalizarContaCanonica(conta) {
  if (typeof conta !== 'string' || !conta || REGEX_ESPACO_OU_CONTROLE.test(conta)) {
    return null;
  }
  const sep = conta.indexOf(':');
  if (sep <= 0) return null;
  const provedor = conta.slice(0, sep);
  const identificador = conta.slice(sep + 1);
  if ((provedor !== 'firebase' && provedor !== 'django') || !identificador) {
    return null;
  }
  return `${provedor}:${identificador}`;
}

function resolverContaSessao(userAuth) {
  const contaViaIA = normalizarContaCanonica(obterContaAtualIA());
  if (!contaViaIA) return null;
  if (userAuth === null) return null;
  if (userAuth !== undefined) {
    const contaAuth = normalizarContaCanonica(
      `${userAuth.isDjango ? 'django' : 'firebase'}:${userAuth.uid ?? ''}`
    );
    return contaAuth && contaViaIA === contaAuth ? contaViaIA : null;
  }
  return contaViaIA;
}

function normalizarTextoNullable(valor) {
  if (valor === undefined || valor === null) return null;
  const texto = String(valor).trim();
  return texto || null;
}

function normalizarRecorte(turmaId, bimestre) {
  return Object.freeze({
    turmaId: normalizarTextoNullable(turmaId),
    bimestre: normalizarTextoNullable(bimestre),
  });
}

function mesmoRecorte(a, b) {
  return (a?.turmaId ?? null) === (b?.turmaId ?? null) && (a?.bimestre ?? null) === (b?.bimestre ?? null);
}

function formatarDiagnosticoErroControlado(err) {
  const nome = normalizarTextoNullable(err?.name)?.slice(0, 48) || 'Error';
  const codigo = normalizarTextoNullable(err?.code)?.slice(0, 48) || 'CORRECAO_IA_FALHOU';
  return `${nome}:${codigo}`;
}

export function useEntregas(activityId, onNotaChanged, { turmaId, bimestre } = {}) {
  const authCtx = useOptionalAuth();
  const userAuth = authCtx?.user;
  const authSignal =
    userAuth === undefined
      ? 'no-provider'
      : userAuth === null
        ? 'logged-out'
        : `${userAuth.isDjango ? 'django' : 'firebase'}:${userAuth.uid ?? ''}`;

  const recorte = useMemo(() => normalizarRecorte(turmaId, bimestre), [turmaId, bimestre]);
  const chaveContexto = `${activityId ?? ''}::${recorte.turmaId ?? ''}::${recorte.bimestre ?? ''}::${authSignal}`;
  const tokenContexto = useMemo(() => ({ chave: chaveContexto }), [chaveContexto]);

  const [snapshot, setSnapshot] = useState({ activityId: null, entregas: [], erro: '' });
  const entregas = useMemo(
    () =>
      snapshot.activityId === activityId
        ? snapshot.entregas.filter((entrega) => entregaNoEscopo(entrega, recorte))
        : [],
    [snapshot, activityId, recorte]
  );
  const [corrigindoEstado, setCorrigindoEstado] = useState({ token: null, entregaId: null });
  const corrigindo = corrigindoEstado.token === tokenContexto ? corrigindoEstado.entregaId : null;
  const erro = snapshot.activityId === activityId ? snapshot.erro : '';

  const mountedRef = useRef(false);
  const contextoVersionRef = useRef(0);
  const contextoAtualRef = useRef({ token: null, activityId: null, recorte: null });
  const userAuthRef = useRef(userAuth);
  const operacaoAtivaRef = useRef(null);
  const opSeqRef = useRef(0);
  const snapshotBrutoRef = useRef({ activityId: null, entregas: [] });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      contextoVersionRef.current += 1;
      operacaoAtivaRef.current = null;
    };
  }, []);

  useEffect(() => {
    userAuthRef.current = userAuth;
  }, [userAuth]);

  useEffect(() => {
    contextoVersionRef.current += 1;
    operacaoAtivaRef.current = null;
    contextoAtualRef.current = { token: tokenContexto, activityId, recorte };
  }, [tokenContexto, activityId, recorte]);

  useEffect(() => {
    snapshotBrutoRef.current = { activityId: null, entregas: [] };
    if (!activityId) return;
    let ativo = true;
    const q = query(collection(db, 'entregas'), where('activityId', '==', activityId));
    const unsub = onSnapshot(q, (snap) => {
      if (!ativo) return;
      const lista = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      snapshotBrutoRef.current = { activityId, entregas: lista };
      setSnapshot({ activityId, entregas: lista, erro: '' });
    }, error => {
      if (!ativo) return;
      snapshotBrutoRef.current = { activityId, entregas: [] };
      setSnapshot({ activityId, entregas: [], erro: error.message || 'Erro ao carregar entregas.' });
    });
    return () => {
      ativo = false;
      unsub();
    };
  }, [activityId]);

  const overrideNota = useCallback(async (entregaId, novaNota, professorId) => {
    const entrega = entregas.find(e => e.id === entregaId);
    if (!entrega) return;
    await setDoc(doc(db, 'entregas', entregaId), {
      notaRevisada: Number(novaNota),
      notaAnteriorRevisao: entrega.notaRevisada ?? entrega.notaFinal ?? null,
      revisadaPorId: professorId,
      revisadaEm: serverTimestamp(),
      status: 'revisado'
    }, { merge: true });
  }, [entregas]);

  const corrigirManualmente = useCallback(async (entregaId, atividade, dados, professorId) => {
    const entrega = entregas.find(item => item.id === entregaId);
    if (!entrega) throw new Error('Entrega fora do escopo selecionado.');
    const payload = prepararCorrecaoManual(atividade, entrega, dados, professorId);
    payload.revisadaEm = serverTimestamp();
    payload.corrigidoEm = serverTimestamp();
    await setDoc(doc(db, 'entregas', entregaId), payload, { mergeFields: Object.keys(payload) });
    onNotaChanged?.({ turmaId: entrega.turmaId, bimestre: entrega.bimestre, alunoId: entrega.alunoId, notaFinal: payload.notaFinal });
    return payload;
  }, [entregas, onNotaChanged]);

  const operacaoAindaValida = useCallback((origem) => {
    if (!origem || !mountedRef.current) return false;
    if (operacaoAtivaRef.current?.opId !== origem.opId) return false;
    if (contextoVersionRef.current !== origem.versaoContexto) return false;
    const atual = contextoAtualRef.current;
    if (
      !atual ||
      atual.token !== origem.tokenContexto ||
      atual.activityId !== origem.activityId ||
      !mesmoRecorte(atual.recorte, origem.recorte)
    ) {
      return false;
    }
    const contaAtual = resolverContaSessao(userAuthRef.current);
    if (!contaAtual || contaAtual !== origem.conta) {
      return false;
    }
    const snapAtual = snapshotBrutoRef.current;
    if (!snapAtual || snapAtual.activityId !== origem.activityId) {
      return false;
    }
    const entregaAtual = snapAtual.entregas.find((e) => e.id === origem.entregaId);
    if (
      !entregaAtual ||
      entregaAtual.activityId !== origem.activityId ||
      !entregaNoEscopo(entregaAtual, origem.recorte) ||
      entregaAtual.alunoId !== origem.alunoId ||
      (entregaAtual.turmaId ?? null) !== origem.entregaTurmaId ||
      normalizarTextoNullable(entregaAtual.bimestre) !== origem.entregaBimestre
    ) {
      return false;
    }
    return true;
  }, []);

  const corrigirEntrega = useCallback(async (entregaId, atividade, nivelCorrecao = 'normal') => {
    if (!mountedRef.current || !activityId || !entregaId || !atividade) return;
    if (contextoAtualRef.current.token !== tokenContexto) return;
    if (operacaoAtivaRef.current) return;
    if (atividade.id != null && String(atividade.id) !== String(activityId)) return;

    const contaOrigem = resolverContaSessao(userAuthRef.current);
    if (!contaOrigem) return;

    const entrega = entregas.find(e => e.id === entregaId);
    if (!entrega || entrega.activityId !== activityId || !entregaNoEscopo(entrega, recorte)) {
      return;
    }

    const opId = ++opSeqRef.current;
    const origem = Object.freeze({
      opId,
      versaoContexto: contextoVersionRef.current,
      tokenContexto,
      conta: contaOrigem,
      activityId,
      recorte,
      entregaId,
      alunoId: entrega.alunoId,
      entregaTurmaId: entrega.turmaId ?? null,
      entregaBimestre: normalizarTextoNullable(entrega.bimestre),
      callbackOrigem: onNotaChanged,
    });

    operacaoAtivaRef.current = origem;
    if (!operacaoAindaValida(origem)) {
      if (operacaoAtivaRef.current?.opId === opId) {
        operacaoAtivaRef.current = null;
      }
      return;
    }

    setCorrigindoEstado({ token: tokenContexto, entregaId });

    try {
      let resultado;

      if (atividade.questoes?.length > 0) {
        resultado = await corrigirAtividade({
          questoes: atividade.questoes,
          respostas: entrega.respostas || {},
          materialTexto: atividade.materialApoio?.textoExtraido || '',
          nivelCorrecao
        });

        if (!operacaoAindaValida(origem)) return;

        await setDoc(doc(db, 'entregas', entregaId), {
          resultados: resultado.resultados,
          notaOriginal: resultado.notaFinal,
          notaFinal: resultado.notaFinal,
          modeloIA: resultado.modelo,
          avisosCorrecao: resultado.avisos || [],
          corrigidoEm: serverTimestamp(),
          status: 'corrigido', tipoCorrecao: 'ia', penalidadePlagio: false, notaRevisada: null, revisadaPorId: null,
          correcaoAnterior: registrarCorrecaoAnterior(entrega),
          feedback: resultado.feedback || '', feedbackGeral: '',
        }, { mergeFields: ['resultados', 'notaOriginal', 'notaFinal', 'modeloIA', 'avisosCorrecao', 'corrigidoEm', 'status', 'tipoCorrecao', 'penalidadePlagio', 'notaRevisada', 'revisadaPorId', 'correcaoAnterior', 'feedback', 'feedbackGeral'] });
      } else {
        resultado = await corrigirAtividade({
          enunciado: atividade.enunciado,
          gabarito: atividade.gabarito,
          respostaTexto: entrega.respostaTexto || '',
          notaMaxima: atividade.notaMaxima || 10,
          imagens: [],
          nivelCorrecao
        });

        if (!operacaoAindaValida(origem)) return;

        await setDoc(doc(db, 'entregas', entregaId), {
          notaIA: resultado.notaIA,
          notaOriginal: resultado.notaFinal,
          notaFinal: resultado.notaFinal,
          feedback: resultado.feedback,
          criterios: resultado.criterios,
          modeloIA: resultado.modelo,
          avisosCorrecao: resultado.avisoCorrecao ? [resultado.avisoCorrecao] : [],
          corrigidoEm: serverTimestamp(),
          status: 'corrigido', tipoCorrecao: 'ia', penalidadePlagio: false, notaRevisada: null, revisadaPorId: null, feedbackGeral: '',
          correcaoAnterior: registrarCorrecaoAnterior(entrega),
        }, { merge: true });
      }

      if (!operacaoAindaValida(origem)) return;

      if (resultado && entrega) {
        const notaValor = resultado.notaFinal;
        origem.callbackOrigem?.({
          turmaId: entrega.turmaId,
          bimestre: entrega.bimestre,
          alunoId: entrega.alunoId,
          notaFinal: notaValor
        });
      }

      return resultado;
    } catch (err) {
      if (!operacaoAindaValida(origem)) return;
      console.error('Erro na correção por IA:', formatarDiagnosticoErroControlado(err));
      if (!['corrigido', 'revisado'].includes(entrega.status)) {
        await setDoc(doc(db, 'entregas', entregaId), { status: 'erro_correcao' }, { merge: true });
      }
      if (!operacaoAindaValida(origem)) return;
      throw err;
    } finally {
      if (operacaoAtivaRef.current?.opId === opId) {
        operacaoAtivaRef.current = null;
        if (mountedRef.current) {
          setCorrigindoEstado((anterior) =>
            anterior.token === tokenContexto && anterior.entregaId === entregaId
              ? { token: null, entregaId: null }
              : anterior
          );
        }
      }
    }
  }, [activityId, entregas, onNotaChanged, operacaoAindaValida, recorte, tokenContexto]);

  // Similaridade orienta revisão humana; jamais grava punição automática.
  const deteccaoSimilaridade = useMemo(() => {
    const corrigidas = entregas.filter(e => ['corrigido', 'revisado'].includes(e.status) && e.notaRevisada == null && e.tipoCorrecao !== 'manual');
    if (corrigidas.length < 2) return { clusters: [], grupos: [] };
    return detectarRespostasSimilares(corrigidas);
  }, [entregas]);
  const similaridades = deteccaoSimilaridade.clusters || [];
  const gruposSimilaridade = deteccaoSimilaridade.grupos || [];

  return { entregas, corrigindo, erro, similaridades, gruposSimilaridade, overrideNota, corrigirEntrega, corrigirManualmente };
}
