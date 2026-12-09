'use client';
import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';

const numero = (value) =>
  value === null || value === undefined || value === ''
    ? '—'
    : Number(value).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const acoes = {
  lancar: 'Lançar',
  substituir: 'Substituir',
  preservado: 'Preservado',
  sem_alteracao: 'Sem alteração',
  ignorado: 'Ignorado',
  restaurar: 'Restaurar',
  remover: 'Remover',
};
const resultados = {
  ...acoes,
  lancar: 'Lançado',
  substituir: 'Substituído',
  restaurar: 'Restaurado',
  remover: 'Removido',
};
const estiloBotao =
  'min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold disabled:opacity-50';
const estiloCampo =
  'mt-1 min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2';
const cancelado = Symbol('contexto encerrado');

function verificarRascunho(uid) {
  if (!uid)
    throw new Error('Reabra o acompanhamento na sua conta antes de enviar.');
  let raw;
  try {
    raw = localStorage.getItem(`diario:${uid}:v2`);
  } catch {
    throw new Error(
      'Não foi possível verificar o cache do Diário. Abra o Diário antes de enviar.',
    );
  }
  if (!raw) return;
  let dados;
  try {
    dados = JSON.parse(raw);
  } catch {
    throw new Error(
      'Cache do Diário ilegível. Regularize no Diário antes de enviar.',
    );
  }
  if (
    !dados ||
    !Array.isArray(dados.turmas) ||
    typeof dados.pendente !== 'boolean'
  )
    throw new Error(
      'Cache do Diário inválido. Regularize no Diário antes de enviar.',
    );
  if (dados.pendente)
    throw new Error(
      'Há rascunho ou salvamento pendente no Diário. Conclua ou resolva antes de enviar.',
    );
}
function notificarDiario(uid) {
  // Falha da notificação nunca transforma um commit confirmado em erro de envio.
  try {
    localStorage.setItem(`diario_sync_externa_${uid}`, String(Date.now()));
  } catch {
    /* recibo continua válido */
  }
  try {
    const canal =
      typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel('rotina_docente_diario')
        : null;
    canal?.postMessage({ userId: uid });
    canal?.close();
  } catch {
    /* recarga manual continua disponível */
  }
}

export function EnvioNotasDiario(props) {
  const [anterior, setAnterior] = useState(() => props.obterHeaders);
  const [sessao, setSessao] = useState(0);
  if (anterior !== props.obterHeaders) {
    setAnterior(() => props.obterHeaders);
    setSessao((n) => n + 1);
  }
  const chave = `${props.contaUid || ''}:${props.aplicacao.id}:${props.aplicacao.revisao}:${props.aplicacao.calculoNota?.revisao}:${sessao}`;
  return <SessaoEnvio key={chave} {...props} />;
}

function SessaoEnvio({ aplicacao, contaUid, recebidos, obterHeaders }) {
  const tituloId = useId();
  const [aberto, setAberto] = useState(false);
  const [dados, setDados] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [bimestre, setBimestre] = useState('');
  const [tipo, setTipo] = useState('existente');
  const [atividade, setAtividade] = useState('');
  const [nome, setNome] = useState('');
  const [maximo, setMaximo] = useState('');
  const [selecionados, setSelecionados] = useState([]);
  const [substituir, setSubstituir] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [busca, setBusca] = useState('');
  const [plano, setPlano] = useState(null);
  const [recibo, setRecibo] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [confirmarSubstituicoes, setConfirmarSubstituicoes] = useState(false);
  const [reconhecerTeto, setReconhecerTeto] = useState(false);
  const vivo = useRef(true),
    geracao = useRef(0),
    trava = useRef(false),
    requestId = useRef(null);
  const dialogo = useRef(null),
    entrada = useRef(null);
  const base = `/api/formularios/aplicacoes/${encodeURIComponent(aplicacao.id)}/diario`;
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      geracao.current += 1;
    };
  }, []);
  useEffect(() => {
    if (aberto) dialogo.current?.focus();
  }, [aberto]);
  const ativo = (ctx) => vivo.current && geracao.current === ctx;
  async function call(path, body, ctx) {
    const headers = await obterHeaders();
    if (!ativo(ctx)) throw cancelado;
    if (body) verificarRascunho(contaUid);
    const res = await fetch(`${base}/${path}`, {
      cache: 'no-store',
      headers: {
        ...headers,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    });
    if (!ativo(ctx)) throw cancelado;
    const json = await res.json().catch(() => ({}));
    if (!ativo(ctx)) throw cancelado;
    if (!res.ok) {
      const e = new Error(
        json.message || 'Não foi possível concluir a operação.',
      );
      e.status = res.status;
      throw e;
    }
    return json;
  }
  async function executar(fn) {
    if (trava.current) return;
    trava.current = true;
    setOcupado(true);
    setErro('');
    const ctx = geracao.current;
    try {
      await fn(ctx);
    } catch (e) {
      if (e !== cancelado && ativo(ctx)) {
        setErro(e.message || 'Erro ao acessar o Diário.');
        if (e.status === 409) invalidar();
      }
    } finally {
      if (ativo(ctx)) {
        trava.current = false;
        setOcupado(false);
      }
    }
  }
  function invalidar() {
    setPlano(null);
    setConfirmarSubstituicoes(false);
    setReconhecerTeto(false);
    requestId.current = null;
  }
  function alterar(fn) {
    invalidar();
    fn();
  }
  const abrir = () => {
    setAberto(true);
    setAviso('');
    executar(async (ctx) => {
      const contexto = await call('destinos', null, ctx);
      if (!ativo(ctx)) return;
      setDados(contexto);
      const registros = await call('envios', null, ctx);
      if (!ativo(ctx)) return;
      setHistorico(registros.envios);
      setCursor(registros.proximoCursor);
    });
  };
  function fechar() {
    if (trava.current) return;
    geracao.current += 1;
    invalidar();
    setAberto(false);
    setDados(null);
    setErro('');
    entrada.current?.focus();
  }
  const alunos = dados?.alunos || [];
  const filtrados = alunos.filter((a) =>
    a.nome
      .toLocaleLowerCase('pt-BR')
      .includes(busca.toLocaleLowerCase('pt-BR')),
  );
  const visiveis = filtrados.slice(pagina * 25, (pagina + 1) * 25);
  const destinoBimestre = dados?.bimestres.find(
    (b) => String(b.bimestre) === bimestre,
  );
  function selecionar(id, checked) {
    if (checked && selecionados.length >= 100) {
      setErro('Selecione no máximo 100 alunos por lote.');
      return;
    }
    alterar(() => {
      setSelecionados((ids) =>
        checked ? [...ids, id] : ids.filter((x) => x !== id),
      );
      setSubstituir((ids) => ids.filter((x) => x !== id));
    });
  }
  const gerarPrevia = () =>
    executar(async (ctx) => {
      verificarRascunho(contaUid);
      const destino =
        tipo === 'existente'
          ? { tipo, atividadeId: atividade }
          : tipo === 'nova'
            ? { tipo, nome, max: Number(maximo.replace(',', '.')) }
            : { tipo };
      const resultado = await call(
        'previa',
        {
          anoLetivo: dados.contexto.anoLetivo,
          bimestre,
          destino,
          alunoIds: selecionados,
          substituirAlunoIds: substituir,
        },
        ctx,
      );
      if (!ativo(ctx)) return;
      invalidar();
      setPlano(resultado);
      setRecibo(null);
    });
  const confirmar = () =>
    executar(async (ctx) => {
      verificarRascunho(contaUid);
      if (!requestId.current && Date.now() >= plano.expiraEmMs) {
        invalidar();
        throw new Error('Prévia expirada. Gere outra prévia.');
      }
      requestId.current ||= crypto.randomUUID();
      const resultado = await call(
        'confirmar',
        {
          planoId: plano.planoId,
          hash: plano.hash,
          requestId: requestId.current,
          confirmarSubstituicoes,
          reconhecerTeto,
        },
        ctx,
      );
      if (!ativo(ctx)) return;
      setRecibo(resultado.recibo);
      invalidar();
      setHistorico((lista) => [
        resultado.recibo,
        ...lista
          .filter((r) => r.id !== resultado.recibo.id)
          .map((r) =>
            r.id === resultado.recibo.envioOrigem
              ? { ...r, desfeito: true }
              : r,
          ),
      ]);
      notificarDiario(contaUid);
      try {
        verificarRascunho(contaUid);
        setAviso(
          'Operação confirmada no Diário. O boletim só muda após publicação manual no Diário.',
        );
      } catch {
        setAviso(
          'Operação confirmada. Surgiu um rascunho local durante o envio; ele foi preservado. Resolva o conflito no Diário antes de salvar.',
        );
      }
    });
  const desfazer = (envioId) =>
    executar(async (ctx) => {
      verificarRascunho(contaUid);
      const resultado = await call('desfazer/previa', { envioId }, ctx);
      if (!ativo(ctx)) return;
      invalidar();
      setPlano(resultado);
      setRecibo(null);
    });
  const mais = () =>
    executar(async (ctx) => {
      const resultado = await call(
        `envios?cursor=${encodeURIComponent(cursor)}`,
        null,
        ctx,
      );
      if (!ativo(ctx)) return;
      setHistorico((lista) => [
        ...lista,
        ...resultado.envios.filter((r) => !lista.some((x) => x.id === r.id)),
      ]);
      setCursor(resultado.proximoCursor);
    });
  function teclado(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      fechar();
    }
    if (e.key !== 'Tab') return;
    const controles = [
      ...dialogo.current.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]',
      ),
    ];
    const primeiro = controles[0],
      ultimo = controles.at(-1);
    if (!primeiro || document.activeElement === dialogo.current) {
      e.preventDefault();
      (e.shiftKey ? ultimo : primeiro)?.focus();
      return;
    }
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro?.focus();
    }
  }
  const habilitado = Boolean(
    aplicacao.calculoNota && recebidos > 0 && contaUid,
  );
  return (
    <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5">
      <button
        ref={entrada}
        type="button"
        className={estiloBotao}
        disabled={!habilitado}
        onClick={abrir}
      >
        Enviar notas ao Diário
      </button>
      <p className="mt-2 text-xs text-slate-600">
        Envio manual com prévia e confirmação. Atividade existente, nova
        atividade ou simulado. Ative o cálculo e aguarde respostas para enviar.
      </p>
      {aberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-6">
          <div
            ref={dialogo}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-labelledby={tituloId}
            onKeyDown={teclado}
            className="max-h-[94dvh] w-full min-w-0 max-w-6xl overflow-y-auto rounded-2xl bg-white p-4 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id={tituloId} className="text-xl font-black">
                Enviar notas ao Diário
              </h2>
              <button
                type="button"
                onClick={fechar}
                disabled={ocupado}
                className={estiloBotao}
              >
                Fechar
              </button>
            </div>
            {ocupado && <p role="status">Aguarde…</p>}
            {erro && (
              <p
                role="alert"
                className="my-3 rounded-xl bg-red-50 p-3 text-red-900"
              >
                {erro}
              </p>
            )}
            {aviso && (
              <p role="status" className="my-3 rounded-xl bg-green-50 p-3">
                {aviso}
              </p>
            )}
            {!dados && !ocupado && (
              <button type="button" className={estiloBotao} onClick={abrir}>
                Tentar carregar novamente
              </button>
            )}
            {dados && (
              <>
                <p className="my-3 font-bold">
                  Turma {dados.contexto.turmaNome} · Ano{' '}
                  {dados.contexto.anoLetivo}
                </p>
                <fieldset disabled={ocupado} className="min-w-0 space-y-4">
                  <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                    <label>
                      Bimestre
                      <select
                        className={estiloCampo}
                        value={bimestre}
                        onChange={(e) =>
                          alterar(() => {
                            setBimestre(e.target.value);
                            setAtividade('');
                          })
                        }
                      >
                        <option value="">Selecione</option>
                        {dados.bimestres.map((b) => (
                          <option key={b.bimestre} value={b.bimestre}>
                            {b.bimestre}º bimestre
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Destino
                      <select
                        className={estiloCampo}
                        value={tipo}
                        onChange={(e) => alterar(() => setTipo(e.target.value))}
                      >
                        <option value="existente">Atividade existente</option>
                        <option value="nova">Nova atividade</option>
                        <option value="simulado">Simulado</option>
                      </select>
                    </label>
                    {tipo === 'existente' && (
                      <label>
                        Atividade existente
                        <select
                          className={estiloCampo}
                          value={atividade}
                          onChange={(e) =>
                            alterar(() => setAtividade(e.target.value))
                          }
                        >
                          <option value="">Selecione</option>
                          {destinoBimestre?.atividades.map((a) => (
                            <option
                              key={a.id}
                              value={a.id}
                              disabled={a.bloqueada}
                            >
                              {a.nome} · máximo {numero(a.max)}
                              {a.bloqueada
                                ? ' · vínculo com outra integração'
                                : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {tipo === 'nova' && (
                      <>
                        <label>
                          Nome da nova atividade
                          <input
                            className={estiloCampo}
                            value={nome}
                            maxLength={180}
                            onChange={(e) =>
                              alterar(() => setNome(e.target.value))
                            }
                          />
                        </label>
                        <label>
                          Máximo da nova atividade
                          <input
                            className={estiloCampo}
                            inputMode="decimal"
                            value={maximo}
                            onChange={(e) =>
                              alterar(() => setMaximo(e.target.value))
                            }
                          />
                        </label>
                      </>
                    )}
                    {tipo === 'simulado' && destinoBimestre && (
                      <p>
                        Escala de lançamento:{' '}
                        {destinoBimestre.config.simuladoMaxLanca ?? 5}. Peso no
                        total: {destinoBimestre.config.simuladoMaxFinal ?? 5}.
                      </p>
                    )}
                  </div>
                  <p>
                    Preencher apenas notas vazias. Zero existente será
                    preservado. Substituições são escolhidas individualmente
                    após a prévia.
                  </p>
                  <label className="block">
                    Buscar aluno
                    <input
                      className={estiloCampo}
                      value={busca}
                      onChange={(e) =>
                        alterar(() => {
                          setBusca(e.target.value);
                          setPagina(0);
                        })
                      }
                    />
                  </label>
                  <p>
                    {alunos.length} alunos no contexto · {selecionados.length}{' '}
                    selecionados · lote máximo 100
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={estiloBotao}
                      onClick={() =>
                        alterar(() => {
                          const ids = [
                            ...new Set([
                              ...selecionados,
                              ...visiveis
                                .filter((a) => a.situacao === 'disponivel')
                                .map((a) => a.alunoId),
                            ]),
                          ];
                          if (ids.length > 100)
                            setErro('Selecione no máximo 100 alunos por lote.');
                          else setSelecionados(ids);
                        })
                      }
                    >
                      Selecionar aptos desta página
                    </button>
                    <button
                      type="button"
                      className={estiloBotao}
                      onClick={() =>
                        alterar(() => {
                          setSelecionados([]);
                          setSubstituir([]);
                        })
                      }
                    >
                      Limpar seleção
                    </button>
                  </div>
                  <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                    {visiveis.map((a) => (
                      <label
                        key={a.alunoId}
                        className="flex min-w-0 items-center gap-2 rounded-lg border p-2"
                      >
                        <input
                          type="checkbox"
                          aria-label={`Selecionar ${a.nome}`}
                          checked={selecionados.includes(a.alunoId)}
                          disabled={a.situacao !== 'disponivel'}
                          onChange={(e) =>
                            selecionar(a.alunoId, e.target.checked)
                          }
                        />
                        <span className="min-w-0 break-words">
                          {a.nome} ·{' '}
                          {a.situacao === 'disponivel'
                            ? 'Resposta recebida'
                            : a.situacao === 'nao_enviado'
                              ? 'Não enviado'
                              : a.situacao}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className={estiloBotao}
                      disabled={!pagina}
                      onClick={() => alterar(() => setPagina((p) => p - 1))}
                    >
                      Página anterior
                    </button>
                    <span>
                      Página {pagina + 1} de{' '}
                      {Math.max(1, Math.ceil(filtrados.length / 25))}
                    </span>
                    <button
                      type="button"
                      className={estiloBotao}
                      disabled={(pagina + 1) * 25 >= filtrados.length}
                      onClick={() => alterar(() => setPagina((p) => p + 1))}
                    >
                      Próxima página
                    </button>
                  </div>
                  <button
                    type="button"
                    className={estiloBotao}
                    disabled={
                      !bimestre ||
                      !selecionados.length ||
                      (tipo === 'existente' && !atividade) ||
                      (tipo === 'nova' && (!nome.trim() || !maximo))
                    }
                    onClick={gerarPrevia}
                  >
                    Gerar prévia
                  </button>
                </fieldset>
                {plano && (
                  <section
                    className="my-5 min-w-0 space-y-3 rounded-xl border-2 border-slate-400 p-3"
                    aria-label="Prévia do Diário"
                  >
                    <h3 className="font-bold">
                      {plano.tipo === 'desfazer'
                        ? 'Prévia de desfazer'
                        : 'Prévia do lançamento'}
                    </h3>
                    <p>
                      Turma {plano.turmaNome || dados.contexto.turmaNome} ·{' '}
                      {plano.anoLetivo} · {plano.bimestre}º bimestre ·{' '}
                      {plano.destino.nome} · máximo {numero(plano.destino.max)}
                    </p>
                    <div
                      className="max-w-full overflow-x-auto"
                      tabIndex={0}
                      aria-label="Tabela da prévia"
                    >
                      <table className="w-full min-w-[760px] text-left text-sm">
                        <thead>
                          <tr>
                            {[
                              'Aluno / situação',
                              'Origem / máximo',
                              'Aproveitamento',
                              'Atual',
                              'Proposta',
                              'Total antes → depois',
                              'Ação',
                            ].map((t) => (
                              <th key={t} className="p-2">
                                {t}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {plano.linhas.map((l) => (
                            <tr key={l.alunoId} className="border-t">
                              <td className="p-2">
                                {l.nome ||
                                  alunos.find((a) => a.alunoId === l.alunoId)
                                    ?.nome ||
                                  l.alunoId}
                                <br />
                                {l.situacao}
                              </td>
                              <td className="p-2">
                                {numero(l.notaOrigem)} /{' '}
                                {numero(l.valorMaximoOrigem)}
                              </td>
                              <td className="p-2">
                                {l.aproveitamento == null
                                  ? '—'
                                  : `${numero(l.aproveitamento * 100)}%`}
                              </td>
                              <td className="p-2">{numero(l.notaAtual)}</td>
                              <td className="p-2">{numero(l.notaNova)}</td>
                              <td className="p-2">
                                {numero(l.totalAntes)} → {numero(l.totalDepois)}
                              </td>
                              <td className="p-2">
                                {acoes[l.acao] || l.acao}
                                <p>{l.motivo}</p>
                                {plano.tipo !== 'desfazer' &&
                                  l.acao === 'preservado' && (
                                    <label>
                                      <input
                                        type="checkbox"
                                        disabled={ocupado}
                                        onChange={() =>
                                          alterar(() =>
                                            setSubstituir((ids) => [
                                              ...new Set([...ids, l.alunoId]),
                                            ]),
                                          )
                                        }
                                      />{' '}
                                      Substituir esta nota e gerar nova prévia
                                    </label>
                                  )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p>
                      {plano.alteracoes} alterações · {plano.substituicoes || 0}{' '}
                      substituições. A soma das atividades continua limitada ao
                      teto do Diário.
                    </p>
                    {plano.tipo !== 'desfazer' && plano.alteracoes === 0 && (
                      <p role="status">Nenhuma nota nova ou alterada para enviar. Notas iguais já estão no Diário; respostas não elegíveis não geram lançamento. Não é necessário confirmar novamente.</p>
                    )}
                    {plano.avisoColuna && <p>{plano.avisoColuna}</p>}
                    {plano.substituicoes > 0 && (
                      <label className="block">
                        <input
                          type="checkbox"
                          disabled={ocupado}
                          checked={confirmarSubstituicoes}
                          onChange={(e) =>
                            setConfirmarSubstituicoes(e.target.checked)
                          }
                        />{' '}
                        Confirmo as substituições selecionadas, inclusive notas
                        iguais a zero.
                      </label>
                    )}
                    {plano.alertaTeto && (
                      <label className="block">
                        <input
                          type="checkbox"
                          disabled={ocupado}
                          checked={reconhecerTeto}
                          onChange={(e) => setReconhecerTeto(e.target.checked)}
                        />{' '}
                        Reconheço o teto de atividades: parte do aumento poderá
                        não alterar o total.
                      </label>
                    )}
                    <button
                      type="button"
                      className={estiloBotao}
                      disabled={
                        ocupado ||
                        !plano.alteracoes ||
                        (plano.substituicoes > 0 && !confirmarSubstituicoes) ||
                        (plano.alertaTeto && !reconhecerTeto)
                      }
                      onClick={confirmar}
                    >
                      {plano.tipo === 'desfazer'
                        ? 'Confirmar desfazer'
                        : 'Confirmar lançamento'}{' '}
                      de {plano.alteracoes} notas
                    </button>
                  </section>
                )}
                {recibo && (
                  <section
                    className="my-4 rounded-xl bg-green-50 p-3"
                    aria-label="Recibo"
                  >
                    <p className="break-all font-bold">Recibo: {recibo.id}</p>
                    <p>
                      {recibo.alteracoes} alterações confirmadas ·{' '}
                      {recibo.destino.nome} · {recibo.bimestre}º bimestre.
                    </p>
                    <ul>
                      {recibo.linhas.map((l) => (
                        <li key={l.alunoId}>
                          {alunos.find((a) => a.alunoId === l.alunoId)?.nome ||
                            l.alunoId}
                          : {resultados[l.acao] || l.acao} ·{' '}
                          {numero(l.notaAtual)} → {numero(l.notaNova)}{' '}
                          {l.motivo}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <div className="my-4">
                  <Link href="/diario" className="font-bold underline">
                    Abrir Diário
                  </Link>
                  <p className="text-xs">
                    A publicação exige ação separada no Diário; este envio não
                    publica no Portal.
                  </p>
                </div>
                <section
                  className="min-w-0 space-y-2"
                  aria-label="Histórico de envios"
                >
                  <h3 className="font-bold">Histórico de envios</h3>
                  {!historico.length && <p>Nenhum envio registrado.</p>}
                  {historico.map((r) => (
                    <div key={r.id} className="rounded-xl border p-3">
                      <p className="break-all">
                        {r.tipo === 'desfazer' ? 'Desfazer' : 'Envio'} ·{' '}
                        {r.destino.nome} · {r.bimestre}º bimestre ·{' '}
                        {r.criadoEmMs
                          ? new Date(r.criadoEmMs).toLocaleString('pt-BR')
                          : ''}{' '}
                        · recibo {r.id}
                      </p>
                      <p>
                        {r.alteracoes} alterações
                        {r.desfeito ? ' · Desfeito' : ''}
                        {r.origemAlterada
                          ? ' · Origem alterada desde o envio: gere nova prévia para atualizar.'
                          : ''}
                      </p>
                      <details className="my-2 min-w-0 text-sm">
                        <summary className="cursor-pointer font-bold">
                          Ver notas e origem
                        </summary>
                        <p className="break-words">
                          Autor: {r.ownerUid || contaUid} · Ano {r.anoLetivo}
                        </p>
                        {r.origem && (
                          <p className="break-words">
                            Versão: {r.origem.versaoId} · Fórmula:{' '}
                            {r.origem.configuracao.formula} · Revisão{' '}
                            {r.origem.configuracao.revisao} · Máximo de origem{' '}
                            {numero(r.origem.configuracao.valorMaximo)}
                          </p>
                        )}
                        <ul className="break-words">
                          {r.linhas.map((l) => (
                            <li key={l.alunoId}>
                              {alunos.find((a) => a.alunoId === l.alunoId)
                                ?.nome || l.alunoId}
                              : {resultados[l.acao] || l.acao} ·{' '}
                              {numero(l.notaAtual)} → {numero(l.notaNova)}{' '}
                              {l.motivo}
                            </li>
                          ))}
                        </ul>
                      </details>
                      {r.tipo === 'envio' &&
                        !r.desfeito &&
                        r.alteracoes > 0 && (
                          <button
                            type="button"
                            className={estiloBotao}
                            disabled={ocupado}
                            onClick={() => desfazer(r.id)}
                          >
                            Prévia para desfazer
                          </button>
                        )}
                    </div>
                  ))}
                  {cursor && (
                    <button
                      type="button"
                      className={estiloBotao}
                      disabled={ocupado}
                      onClick={mais}
                    >
                      Mais registros
                    </button>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
