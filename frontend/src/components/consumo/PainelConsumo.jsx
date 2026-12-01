'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { auth } from '@/lib/firebase';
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
export function PainelConsumo() {
  const {
    user,
    loading
  } = useAuth();
  const uid = user?.uid;
  const permitido = Boolean(uid && !user?.isDjango);
  const [versao, setVersao] = useState(0),
    [estado, setEstado] = useState(null);
  useEffect(() => {
    if (!permitido) return;
    const controller = new AbortController();
    let ativo = true;
    const valido = () => ativo && !controller.signal.aborted && auth?.currentUser?.uid === uid;
    async function consultar() {
      setEstado({
        uid,
        carregando: true
      });
      try {
        const sessao = auth?.currentUser;
        if (sessao?.uid !== uid) throw Error('Entre novamente com a conta Firebase do administrador.');
        const token = await sessao.getIdToken();
        if (!valido()) return;
        const r = await fetch('/api/admin/consumo', {
          headers: {
            Authorization: `Bearer ${token}`
          },
          cache: 'no-store',
          signal: controller.signal
        });
        if (!valido()) return;
        if (!r.ok) throw Error(r.status === 403 ? 'Painel exclusivo do administrador proprietário.' : r.status === 401 ? 'Sessão expirada. Entre novamente.' : 'Consulta indisponível. Nenhum consumo zero foi presumido.');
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
  }, [uid, permitido, versao]);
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
    <section className="rounded-2xl bg-white border border-[#e2d9f7] p-5 space-y-3"><h2 className="text-xl font-bold">Estimativas por módulo · servidor</h2><p className="text-sm">Cloud Logging. Operações instrumentadas desde a publicação; não reconstrói uso anterior. Não somar ao total Google.</p>{d.porModulo?.indisponivel ? <p role="alert">Registros indisponíveis. Verifique permissões de leitura do Cloud Logging.</p> : <>{d.porModulo?.truncado && <p role="alert" className="text-red-700">Consulta parcial: tabela incompleta; não representa o total do dia.</p>}<Tabela itens={d.porModulo?.itens} /></>}{d.saudeTelemetria?.falhasEnvio > 0 && <p role="alert" className="text-red-700">Falhas de coleta nesta instância: {d.saudeTelemetria.falhasEnvio}. Há eventos não registrados.</p>}</section>
    <section className="rounded-2xl bg-white border border-[#e2d9f7] p-5 space-y-3"><h2 className="text-xl font-bold">Estimativas deste navegador · sua conta</h2><p className="text-sm">Somente acessos diretos desta conta neste navegador. Outros usuários e dispositivos não estão nesta tabela. Limpar dados do navegador remove estes registros. Abas concorrentes podem perder incrementos.</p><Tabela itens={local} /></section>
    <section className="rounded-2xl bg-[#f3edff] p-5 space-y-2"><h2 className="text-xl font-bold">Inteligência artificial · cota separada</h2><p>Coluna “Req. IA”: requisições HTTP instrumentadas, incluindo tentativas e consulta de modelos. Não corresponde à cota Firestore.</p><p>Tokens e custos não medidos. Limites de IA devem ser conferidos no painel do provedor. Extração local de PDF/TXT não usa Firestore; salvar e consultar materiais pode usar.</p><p className="text-sm">Cobertura: provedor central e Gemini do Estúdio. Redação e imagens adaptadas também instrumentadas. Outras integrações ou SDKs externos podem não estar instrumentados.</p></section>
    <aside className="text-sm space-y-2">{d.avisos?.map(a => <p key={a}>{a}</p>)}<p>Índices, regras de segurança, retries internos, console Firebase e clientes não instrumentados podem gerar diferenças. Alertas informativos: nenhuma atividade será interrompida por este painel.</p></aside>
   </>}
  </>}
 </div></main>;
}
