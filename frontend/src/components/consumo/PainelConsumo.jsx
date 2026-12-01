'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { auth } from '@/lib/firebase';
import { MODULOS_CONSUMO } from '@/dominio/consumo/metricas';
import { resumoLocal } from '@/infraestrutura/consumo/registroCliente';
const numero = n => Number.isFinite(n) ? n.toLocaleString('pt-BR') : 'Indisponível';
const nomes = {
  leituras: 'Leituras',
  gravacoes: 'Gravações',
  exclusoes: 'Exclusões'
};
const alertas = {
  normal: 'Dentro da franquia monitorada',
  atencao: 'Atenção: 70% ou mais',
  alto: 'Atenção: 85% ou mais',
  critico: 'Crítico: 95% ou mais',
  limite: 'Franquia monitorada atingida'
};
const quando = t => t ? new Date(t).toLocaleString('pt-BR') : 'Sem amostra';
function Tabela({
  itens = []
}) {
  return itens.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Módulo', 'Leituras', 'Gravações', 'Exclusões', 'Falhas', 'Req. IA'].map(t => <th key={t} className="p-3 border-b border-[#e2d9f7]">{t}</th>)}</tr></thead><tbody>{itens.map(r => <tr key={r.modulo}><th className="p-3 font-semibold">{r.modulo}</th>{['leituras', 'gravacoes', 'exclusoes', 'falhas', 'chamadasIA'].map(c => <td key={c} className="p-3">{numero(r[c] || 0)}</td>)}</tr>)}</tbody></table></div> : <p>Sem eventos registrados nesta fonte e neste dia. Isso não significa ausência de consumo no projeto.</p>;
}
function TabelaUsuarios({ itens = [] }) {
  return itens.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {['UID / Ator', 'Tipo', 'Responsável', 'Módulo', 'Leituras', 'Gravações', 'Exclusões', 'Req. IA'].map((t) => (
              <th key={t} className="p-3 border-b border-[#e2d9f7]">{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {itens.map((r, i) => (
            <tr key={`${r.atorUid}:${r.modulo}:${r.responsavelUid || ''}:${i}`}>
              <th className="p-3 font-mono text-xs font-semibold">{r.atorUid}</th>
              <td className="p-3">{r.tipoAtor}</td>
              <td className="p-3 font-mono text-xs">{r.responsavelUid || '—'}</td>
              <td className="p-3">{r.modulo}</td>
              {['leituras', 'gravacoes', 'exclusoes', 'chamadasIA'].map((c) => (
                <td key={c} className="p-3">{numero(r[c] || 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>Nenhum evento atribuído encontrado para os filtros atuais.</p>
  );
}
export function PainelConsumo() {
  const {
    user,
    loading
  } = useAuth();
  const uid = user?.uid;
  const permitido = Boolean(uid && !user?.isDjango);
  const [versao, setVersao] = useState(0),
    [filtroUid, setFiltroUid] = useState(''),
    [filtroModulo, setFiltroModulo] = useState(''),
    [filtroInicio, setFiltroInicio] = useState(''),
    [filtroFim, setFiltroFim] = useState(''),
    [filtrosAplicados, setFiltrosAplicados] = useState({ uid: '', modulo: '', dataInicio: '', dataFim: '' }),
    [estado, setEstado] = useState(null);
  useEffect(() => {
    if (!permitido) return;
    const controller = new AbortController();
    let ativo = true;
    const valido = () => ativo && !controller.signal.aborted && auth?.currentUser?.uid === uid;
    async function consultar() {
      setEstado((prev) => ({
        ...(prev?.uid === uid ? prev : {}),
        uid,
        carregando: true
      }));
      try {
        const sessao = auth?.currentUser;
        if (sessao?.uid !== uid) throw Error('Entre novamente com a conta Firebase do administrador.');
        const token = await sessao.getIdToken();
        if (!valido()) return;
        const sp = new URLSearchParams();
        if (filtrosAplicados.uid) sp.set('uid', filtrosAplicados.uid);
        if (filtrosAplicados.modulo) sp.set('modulo', filtrosAplicados.modulo);
        if (filtrosAplicados.dataInicio) sp.set('dataInicio', filtrosAplicados.dataInicio);
        if (filtrosAplicados.dataFim) sp.set('dataFim', filtrosAplicados.dataFim);
        const qs = sp.toString();
        const r = await fetch(`/api/admin/consumo${qs ? `?${qs}` : ''}`, {
          headers: {
            Authorization: `Bearer ${token}`
          },
          cache: 'no-store',
          signal: controller.signal
        });
        if (!valido()) return;
        if (!r.ok) {
          const errBody = await r.json().catch(() => ({}));
          throw Error(r.status === 403 ? 'Painel exclusivo do administrador proprietário.' : r.status === 401 ? 'Sessão expirada. Entre novamente.' : r.status === 422 ? (errBody?.error || 'Filtros de consulta inválidos.') : 'Consulta indisponível. Nenhum consumo zero foi presumido.');
        }
        const dados = await r.json();
        if (valido()) setEstado({
          uid,
          dados,
          local: resumoLocal(uid)
        });
      } catch (e) {
        if (valido()) setEstado({
          uid,
          erro: e.message
        });
      }
    }
    consultar();
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [uid, permitido, versao, filtrosAplicados]);
  const atual = estado?.uid === uid ? estado : null,
    d = atual?.dados;
  const local = Object.entries(atual?.local?.modulos || {}).map(([modulo, v]) => ({
    modulo,
    ...v
  }));
  return <main className="arte-pagina min-h-screen text-[#25104a] p-4 sm:p-8"><div className="max-w-7xl mx-auto space-y-6">
  <Link href="/" className="font-bold text-[#6315d9]">← Início</Link>
  <header className="rounded-3xl bg-[#25104a] text-white p-6 sm:p-8"><p className="text-sm text-cyan-200 font-bold">ADMINISTRAÇÃO</p><h1 className="text-3xl font-extrabold mt-2">Consumo do sistema</h1><p className="mt-3">Firestore, módulos e IA em fontes separadas.</p></header>
  {loading ? <p role="status">Validando sessão…</p> : !permitido ? <p role="alert">Painel exclusivo do administrador proprietário. Entre com sua conta Firebase verificada.</p> : <>
   <div className="flex flex-wrap items-center gap-4"><button disabled={atual?.carregando} onClick={() => setVersao(v => v + 1)} className="rounded-xl bg-[#6315d9] text-white px-5 py-3 font-bold disabled:opacity-50">{atual?.carregando ? 'Consultando…' : 'Atualizar consumo'}</button><p className="text-sm">Atualização manual · cache de até 60 segundos · sem polling</p></div>
   {atual?.erro && <p role="alert" className="rounded-xl p-4 bg-red-50 text-red-800 border border-red-200">{atual.erro}</p>}
   {d && <>
    <section aria-label="Consumo oficial" className="space-y-4"><h2 className="text-xl font-bold">Monitoramento Google · banco padrão</h2><p>Dia de cota: {d.janela?.dia} · {d.janela?.fuso}. Consulta: {quando(d.consultadoEm)}.</p><p className="text-sm">Métricas operacionais amostradas a cada 60 segundos, com atraso de até 240 segundos. Não equivalem à fatura nem ao saldo exato da cota.</p><div className="grid gap-4 md:grid-cols-3">{Object.entries(nomes).map(([campo, nome]) => {
                const m = d.metricas?.[campo],
                  valor = m?.valor;
                return <article key={campo} className="rounded-2xl bg-white border border-[#e2d9f7] border-t-4 border-t-cyan-400 p-5 shadow-sm"><h3 className="font-bold">{nome}</h3><p className="text-3xl font-extrabold my-3">{numero(valor)}</p><p>Franquia diária: {numero(m?.limite)}</p>{Number.isFinite(valor) ? <><progress aria-label={`${nome} da franquia`} className="w-full accent-[#6315d9] mt-3" max={m.limite} value={Math.min(valor, m.limite)} /><p>{alertas[m.alerta] || 'Monitorado'}</p><p className="text-xs mt-2">Última amostra: {quando(m.ultimaAmostra)}{m.semAmostras ? ' · sem amostras no intervalo' : ''}</p></> : <p className="text-red-700 mt-2">{m?.erro === 'permissao_ausente' ? 'Permissão ausente no Google.' : m?.erro === 'dados_incompletos' ? 'Consulta incompleta. Total indisponível.' : 'Métrica indisponível.'}</p>}</article>;
              })}</div></section>
    <section className="rounded-2xl bg-white border border-[#e2d9f7] p-5 space-y-3"><h2 className="text-xl font-bold">Estimativas por módulo · servidor</h2><p className="text-sm">Cloud Logging. Operações instrumentadas desde a publicação; não reconstrói uso anterior. Não somar ao total Google.</p>{d.porModulo?.indisponivel ? <p role="alert">Registros indisponíveis. Verifique permissões de leitura do Cloud Logging.</p> : <>{d.porModulo?.truncado && <p role="alert" className="text-red-700">Consulta parcial: tabela incompleta; não representa o total do dia.</p>}<Tabela itens={d.porModulo?.itens} /></>}{((d.saudeTelemetria?.falhasEnvio || 0) > 0 || (d.saudeTelemetria?.eventosDescartados || 0) > 0) && <p role="alert" className="text-red-700">Cobertura local incompleta nesta instância: {d.saudeTelemetria?.falhasEnvio || 0} falha(s) de envio e {d.saudeTelemetria?.eventosDescartados || 0} evento(s) descartado(s) por capacidade. Não representa garantia global.</p>}</section>
    <section aria-label="Consumo por usuário" className="rounded-2xl bg-white border border-[#e2d9f7] p-5 space-y-3">
      <h2 className="text-xl font-bold">Consumo por usuário · servidor</h2>
      <p className="text-sm">
        Atribuição por identidade validada desde {(d.consultaFiltrada || d.porModulo)?.cobertura?.inicioIdentidade || '2026-12-01'}. Alunos sem Firebase UID usam identificador opaco. Registros sem contexto ficam em legado/não atribuído.
        {typeof (d.consultaFiltrada || d.porModulo)?.legadoNaoAtribuido === 'number' && (d.consultaFiltrada || d.porModulo).legadoNaoAtribuido > 0 && ` (${(d.consultaFiltrada || d.porModulo).legadoNaoAtribuido} registros sem atribuição individual)`}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFiltrosAplicados({ uid: filtroUid.trim(), modulo: filtroModulo, dataInicio: filtroInicio, dataFim: filtroFim });
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <label className="flex flex-col gap-1 text-xs font-bold">
          Buscar por UID exato
          <input
            type="text"
            aria-label="Buscar por UID exato"
            value={filtroUid}
            onChange={(e) => setFiltroUid(e.target.value)}
            placeholder="UID ou ator opaco..."
            className="min-h-10 rounded-xl border border-[#e2d9f7] px-3 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold">
          Módulo
          <select
            aria-label="Filtrar por módulo"
            value={filtroModulo}
            onChange={(e) => setFiltroModulo(e.target.value)}
            className="min-h-10 rounded-xl border border-[#e2d9f7] px-3 text-sm"
          >
            <option value="">Todos os módulos</option>
            {MODULOS_CONSUMO.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold">
          Data inicial (Pacífico)
          <input
            type="date"
            aria-label="Data inicial"
            value={filtroInicio}
            onChange={(e) => setFiltroInicio(e.target.value)}
            className="min-h-10 rounded-xl border border-[#e2d9f7] px-3 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold">
          Data final (Pacífico)
          <input
            type="date"
            aria-label="Data final"
            value={filtroFim}
            onChange={(e) => setFiltroFim(e.target.value)}
            className="min-h-10 rounded-xl border border-[#e2d9f7] px-3 text-sm"
          />
        </label>
        <button type="submit" className="min-h-10 rounded-xl bg-[#6315D9] px-4 py-2 text-xs font-bold text-white">
          Filtrar
        </button>
        {(filtrosAplicados.uid || filtrosAplicados.modulo || filtrosAplicados.dataInicio || filtrosAplicados.dataFim) && (
          <button
            type="button"
            onClick={() => {
              setFiltroUid('');
              setFiltroModulo('');
              setFiltroInicio('');
              setFiltroFim('');
              setFiltrosAplicados({ uid: '', modulo: '', dataInicio: '', dataFim: '' });
            }}
            className="min-h-10 rounded-xl border border-[#e2d9f7] px-3 py-2 text-xs font-bold"
          >
            Limpar
          </button>
        )}
      </form>
      {(d.consultaFiltrada || d.porModulo)?.indisponivel ? (
        <p role="alert">Registros por usuário indisponíveis.</p>
      ) : (
        <>
          {(d.consultaFiltrada || d.porModulo)?.truncado && (
            <p role="alert" className="text-red-700">Consulta filtrada parcial: paginação truncada; não representa todo o período.</p>
          )}
          <TabelaUsuarios itens={(d.consultaFiltrada || d.porModulo)?.porUsuario} />
        </>
      )}
    </section>
    <section className="rounded-2xl bg-white border border-[#e2d9f7] p-5 space-y-3"><h2 className="text-xl font-bold">Estimativas deste navegador · sua conta</h2><p className="text-sm">Somente acessos diretos desta conta neste navegador. Outros usuários e dispositivos não estão nesta tabela. Limpar dados do navegador remove estes registros. Abas concorrentes podem perder incrementos.</p><Tabela itens={local} /></section>
    <section className="rounded-2xl bg-[#f3edff] p-5 space-y-2"><h2 className="text-xl font-bold">Inteligência artificial · cota separada</h2><p>Coluna “Req. IA”: requisições HTTP instrumentadas, incluindo tentativas e consulta de modelos. Não corresponde à cota Firestore.</p><p>Tokens e custos não medidos. Limites de IA devem ser conferidos no painel do provedor. Extração local de PDF/TXT não usa Firestore; salvar e consultar materiais pode usar.</p><p className="text-sm">Cobertura: provedor central e Gemini do Estúdio. Redação e imagens adaptadas também instrumentadas. Outras integrações ou SDKs externos podem não estar instrumentados.</p></section>
    <aside className="text-sm space-y-2">{d.avisos?.map(a => <p key={a}>{a}</p>)}<p>Índices, regras de segurança, retries internos, console Firebase e clientes não instrumentados podem gerar diferenças. Alertas informativos: nenhuma atividade será interrompida por este painel.</p></aside>
   </>}
  </>}
 </div></main>;
}
