'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { buscarCatalogo, editarSala, gerarRequestId } from './api';
import { MODALIDADES_PADRAO, questaoCompativelComModalidade } from './constantes';
import { SeletorQuestoesComFiltros } from './SeletorQuestoesComFiltros';

function formatarDatetimeLocal(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EditarSalaModal({ estado, obterToken, onFechar, onAtualizada }) {
  const prazoInicialStr = formatarDatetimeLocal(estado?.prazoEmMs);
  const [titulo, setTitulo] = useState(estado?.titulo || '');
  const [modalidade, setModalidade] = useState(estado?.modalidade || 'quiz');
  const [experiencia, setExperiencia] = useState(estado?.experiencia || 'padrao');
  const [modoAplicacao, setModoAplicacao] = useState(estado?.modoAplicacao || 'ao_vivo');
  const [prazoRemoto, setPrazoRemoto] = useState(prazoInicialStr);
  const [tempoSegundos, setTempoSegundos] = useState(Number(estado?.tempoSegundos) || 60);
  const [finalidade, setFinalidade] = useState(estado?.finalidade || 'revisao');
  const [tituloAtividade, setTituloAtividade] = useState(estado?.avaliacao?.tituloAtividade || '');
  const [disciplina, setDisciplina] = useState(estado?.avaliacao?.disciplina || '');
  const [conteudo, setConteudo] = useState(estado?.avaliacao?.conteudo || '');
  const [bimestre, setBimestre] = useState(estado?.avaliacao?.bimestre != null ? String(estado.avaliacao.bimestre) : '');
  const [anoLetivo, setAnoLetivo] = useState(estado?.avaliacao?.anoLetivo != null ? String(estado.avaliacao.anoLetivo) : '');
  const [valorMaximo, setValorMaximo] = useState(estado?.avaliacao?.valorMaximo != null ? String(estado.avaliacao.valorMaximo) : '');
  const [criterioHerois, setCriterioHerois] = useState(estado?.avaliacao?.criterioHerois || 'primeira_tentativa');
  const [criterioColetivo, setCriterioColetivo] = useState(estado?.avaliacao?.criterioColetivo || 'somente_relatorio');
  const [turmaIds, setTurmaIds] = useState(() => Array.isArray(estado?.turmaIds) ? estado.turmaIds.map(String) : []);
  const [questaoIds, setQuestaoIds] = useState(() => Array.isArray(estado?.questaoIds) ? estado.questaoIds.map(String) : []);
  const [turmasCatalogo, setTurmasCatalogo] = useState([]);
  const [questoesCatalogo, setQuestoesCatalogo] = useState([]);
  const [confirmarNovaVersao, setConfirmarNovaVersao] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(null);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let ativo = true;
    const ctrl = new AbortController();
    buscarCatalogo({ obterToken, signal: ctrl.signal })
      .then((dados) => {
        if (!ativo) return;
        if (Array.isArray(dados?.turmas)) setTurmasCatalogo(dados.turmas);
        if (Array.isArray(dados?.questoes)) setQuestoesCatalogo(dados.questoes);
      })
      .catch(() => {});
    return () => {
      ativo = false;
      ctrl.abort();
    };
  }, [obterToken]);

  const temParticipacao =
    estado?.fase !== 'espera' ||
    (estado?.participacao?.totalPresentes ?? 0) > 0 ||
    (estado?.participacao?.totalRespondentes ?? 0) > 0;

  const salvar = async (e) => {
    e.preventDefault();
    if (ocupado) return;
    setOcupado(true);
    setErro(null);
    try {
      const prazoEmMs =
        modoAplicacao === 'remota' && prazoRemoto
          ? prazoRemoto === prazoInicialStr && estado?.prazoEmMs
            ? estado.prazoEmMs
            : new Date(prazoRemoto).getTime()
          : undefined;
      const res = await editarSala({
        codigo: estado.codigo,
        expectedRevision: estado.revision ?? 1,
        confirmarNovaVersao,
        requestId: gerarRequestId('editar_sala'),
        obterToken,
        configuracao: {
          titulo: titulo.trim(),
          modalidade,
          ...(modalidade === 'quiz' && ['plataforma', 'resgate'].includes(experiencia) ? { experiencia } : {}),
          modoAplicacao,
          ...(prazoEmMs ? { prazoEmMs } : {}),
          tempoSegundos: Number(tempoSegundos) || 60,
          formatoParticipacao: estado?.formatoParticipacao || 'individual',
          ...(estado?.modoRespostaGrupo ? { modoRespostaGrupo: estado.modoRespostaGrupo } : {}),
          ...(Array.isArray(estado?.equipes) && estado.equipes.length ? { equipes: estado.equipes } : {}),
          turmaIds,
          questaoIds,
          finalidade,
          ...(finalidade === 'avaliativa'
            ? {
                avaliacao: {
                  ...(estado?.avaliacao || {}),
                  tituloAtividade: (tituloAtividade || titulo).trim(),
                  disciplina: disciplina.trim(),
                  conteudo: conteudo.trim(),
                  bimestre,
                  anoLetivo: anoLetivo.trim(),
                  valorMaximo: Number(valorMaximo),
                  ...(modalidade === 'herois' ? { criterioHerois } : {}),
                  ...(estado?.formatoParticipacao === 'grupos' && estado?.modoRespostaGrupo === 'compartilhada'
                    ? { criterioColetivo }
                    : {}),
                },
              }
            : {}),
        },
      });
      setResultado(res);
      onAtualizada?.(res);
    } catch (err) {
      setErro(err?.message || 'Não foi possível salvar a edição da sala.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section
      aria-label="Editar sala"
      className="rounded-3xl border-2 border-[#00DDEB] bg-white p-5 sm:p-6 text-[#25104A] space-y-4 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-head text-lg font-black">Editar configurações da sala {estado?.codigo}</h3>
        <button
          type="button"
          onClick={onFechar}
          className="rounded-xl border border-[#E2D9F7] px-3 py-1.5 text-xs font-bold"
        >
          Fechar
        </button>
      </div>

      {temParticipacao && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900 space-y-1">
          <p>
            Esta sala já possui participação ou respostas. Alterações de título/conteúdo/prazo são aplicadas com auditoria; alterações estruturais (modalidade, questões, turmas, tempo ou escala) criam uma <strong>nova versão vinculada</strong> preservando respostas e notas originais.
          </p>
        </div>
      )}

      {resultado ? (
        <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-bold text-emerald-950 space-y-2">
          <p>
            {resultado.modoEdicao === 'nova_versao'
              ? `Nova versão criada (${resultado.sala?.codigo}) com histórico da sala ${resultado.origemCodigo} preservado.`
              : 'Alterações salvas com sucesso.'}
          </p>
          {resultado.modoEdicao === 'nova_versao' && resultado.sala?.codigo && (
            <Link
              href={`/aula-gamificada/sala/${encodeURIComponent(resultado.sala.codigo)}`}
              className="inline-block rounded-xl bg-[#6315D9] px-4 py-2 text-xs font-extrabold text-white"
            >
              Abrir nova aplicação ({resultado.sala.codigo})
            </Link>
          )}
        </div>
      ) : (
        <form onSubmit={salvar} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-bold">
              Título da sala
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                className="min-h-10 rounded-xl border border-[#E2D9F7] px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-bold">
              Modalidade
              <select
                value={modalidade}
                onChange={(e) => setModalidade(e.target.value)}
                className="min-h-10 rounded-xl border border-[#E2D9F7] px-3 py-2 text-sm"
              >
                {MODALIDADES_PADRAO.map((m) => (
                  <option key={m.id} value={m.id}>{m.nome}</option>
                ))}
              </select>
            </label>
            {modalidade === 'quiz' && (
              <label className="flex flex-col gap-1 font-bold">
                Experiência do Quiz
                <select
                  value={experiencia}
                  onChange={(e) => setExperiencia(e.target.value)}
                  className="min-h-10 rounded-xl border border-[#E2D9F7] px-3 py-2 text-sm"
                >
                  <option value="padrao">Quiz padrão (perguntas diretas)</option>
                  <option value="plataforma">Plataforma 2D</option>
                  <option value="resgate">Resgate do Rio</option>
                </select>
              </label>
            )}
            <label className="flex flex-col gap-1 font-bold">
              Modo de aplicação
              <select
                value={modoAplicacao}
                onChange={(e) => setModoAplicacao(e.target.value)}
                className="min-h-10 rounded-xl border border-[#E2D9F7] px-3 py-2 text-sm"
              >
                <option value="ao_vivo">Ao vivo</option>
                <option value="remota">Remota</option>
              </select>
            </label>
            {modoAplicacao === 'remota' ? (
              <label className="flex flex-col gap-1 font-bold">
                Prazo (remota)
                <input
                  type="datetime-local"
                  value={prazoRemoto}
                  onChange={(e) => setPrazoRemoto(e.target.value)}
                  className="min-h-10 rounded-xl border border-[#E2D9F7] px-3 py-2 text-sm"
                />
              </label>
            ) : (
              <label className="flex flex-col gap-1 font-bold">
                Tempo por rodada (s)
                <input
                  type="number"
                  min={15}
                  max={600}
                  value={tempoSegundos}
                  onChange={(e) => setTempoSegundos(Number(e.target.value))}
                  className="min-h-10 rounded-xl border border-[#E2D9F7] px-3 py-2 text-sm"
                />
              </label>
            )}
            <label className="flex flex-col gap-1 font-bold">
              Finalidade
              <select
                value={finalidade}
                onChange={(e) => setFinalidade(e.target.value)}
                className="min-h-10 rounded-xl border border-[#E2D9F7] px-3 py-2 text-sm"
              >
                <option value="revisao">Revisão</option>
                <option value="avaliativa">Avaliativa</option>
              </select>
            </label>
          </div>

          {finalidade === 'avaliativa' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-[#F8F5FF] p-3">
              <label className="flex flex-col gap-1 font-bold">
                Título da atividade
                <input
                  type="text"
                  required
                  value={tituloAtividade}
                  onChange={(e) => setTituloAtividade(e.target.value)}
                  className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                />
              </label>
              <label className="flex flex-col gap-1 font-bold">
                Disciplina
                <input
                  type="text"
                  required
                  value={disciplina}
                  onChange={(e) => setDisciplina(e.target.value)}
                  className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                />
              </label>
              <label className="flex flex-col gap-1 font-bold">
                Conteúdo
                <input
                  type="text"
                  value={conteudo}
                  onChange={(e) => setConteudo(e.target.value)}
                  className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                />
              </label>
              <label className="flex flex-col gap-1 font-bold">
                Bimestre
                <select
                  aria-label="Bimestre"
                  required
                  value={bimestre}
                  onChange={(e) => setBimestre(e.target.value)}
                  className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                >
                  <option value="">Selecione...</option>
                  <option value="1">1º Bimestre</option>
                  <option value="2">2º Bimestre</option>
                  <option value="3">3º Bimestre</option>
                  <option value="4">4º Bimestre</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 font-bold">
                Ano letivo
                <input
                  type="text"
                  aria-label="Ano letivo"
                  required
                  placeholder="Ex.: 2026 ou legado"
                  value={anoLetivo}
                  onChange={(e) => setAnoLetivo(e.target.value)}
                  className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                />
              </label>
              <label className="flex flex-col gap-1 font-bold">
                Valor máximo
                <input
                  type="number"
                  aria-label="Valor máximo"
                  step="0.1"
                  min="0.1"
                  max="100"
                  required
                  value={valorMaximo}
                  onChange={(e) => setValorMaximo(e.target.value)}
                  className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                />
              </label>
              {modalidade === 'herois' && (
                <label className="flex flex-col gap-1 font-bold">
                  Critério Heróis
                  <select
                    aria-label="Critério Heróis"
                    value={criterioHerois}
                    onChange={(e) => setCriterioHerois(e.target.value)}
                    className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                  >
                    <option value="primeira_tentativa">1ª tentativa</option>
                    <option value="melhor_tentativa">Melhor tentativa</option>
                  </select>
                </label>
              )}
              {estado?.formatoParticipacao === 'grupos' && estado?.modoRespostaGrupo === 'compartilhada' && (
                <label className="flex flex-col gap-1 font-bold sm:col-span-2">
                  Critério coletivo
                  <select
                    aria-label="Critério coletivo"
                    value={criterioColetivo}
                    onChange={(e) => setCriterioColetivo(e.target.value)}
                    className="min-h-9 rounded-lg border border-[#E2D9F7] bg-white px-2"
                  >
                    <option value="somente_relatorio">Somente relatório</option>
                    <option value="atribuir_presentes">Atribuir aos presentes</option>
                  </select>
                </label>
              )}
            </div>
          )}

          {turmasCatalogo.length > 0 && (
            <fieldset className="space-y-2 rounded-xl border border-[#E2D9F7] p-3">
              <legend className="px-1 font-bold text-[#4A3B7C]">Turmas autorizadas ({turmaIds.length})</legend>
              <div className="flex flex-wrap gap-2">
                {turmasCatalogo.filter((t) => !t.arquivada).map((t) => {
                  const id = String(t.id);
                  const marcada = turmaIds.includes(id);
                  return (
                    <label key={id} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-bold cursor-pointer ${marcada ? 'border-[#6315D9] bg-[#F3EDFF]' : 'border-[#E2D9F7] bg-white'}`}>
                      <input
                        type="checkbox"
                        checked={marcada}
                        onChange={() => setTurmaIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])}
                        className="accent-[#6315D9]"
                      />
                      <span>{t.nome || id}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {questoesCatalogo.length > 0 && (
            <fieldset className="space-y-2 rounded-xl border border-[#E2D9F7] p-3">
              <legend className="px-1 font-bold text-[#4A3B7C]">Questões da sala ({questaoIds.length} selecionadas)</legend>
              <SeletorQuestoesComFiltros
                questoes={questoesCatalogo}
                questaoIds={questaoIds}
                modalidade={modalidade}
                onAlternarQuestao={(q) => {
                  setQuestaoIds((prev) => {
                    if (prev.includes(q.id)) return prev.filter((x) => x !== q.id);
                    if (q.status !== 'revisada' || !questaoCompativelComModalidade(q, modalidade)) return prev;
                    return [...prev, q.id];
                  });
                }}
                onSelecionarVisiveis={(idsVisiveis) => setQuestaoIds((prev) => Array.from(new Set([...prev, ...idsVisiveis])))}
              />
            </fieldset>
          )}

          {temParticipacao && (
            <label className="flex items-center gap-2 font-bold text-[#25104A]">
              <input
                type="checkbox"
                checked={confirmarNovaVersao}
                onChange={(e) => setConfirmarNovaVersao(e.target.checked)}
                className="accent-[#6315D9]"
              />
              Se houver mudança estrutural, autorizo criar uma nova aplicação vinculada e arquivar a atual preservando resultados e notas.
            </label>
          )}

          {erro && (
            <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 font-bold text-red-900">
              {erro}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={ocupado}
              className="min-h-10 rounded-xl bg-[#6315D9] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-45"
            >
              {ocupado ? 'Salvando...' : 'Salvar edição da sala'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
