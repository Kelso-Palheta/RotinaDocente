'use client';

import { useEffect, useRef, useState } from 'react';
import { consultarEnvios, confirmarConsulta, chaveEnvio } from './cliente';
const recursoChave = r => JSON.stringify({
  tipo: r.tipo,
  id: r.id,
  ...(r.turmaId ? {
    turmaId: r.turmaId
  } : {})
});
export function IndicadorEnvios({
  conta,
  recurso,
  obterToken,
  obterHeaders
}) {
  const [estado, setEstado] = useState(null);
  const contexto = `${conta}:${recursoChave(recurso)}`;
  const refs = useRef({
    obterToken,
    obterHeaders
  });
  useEffect(() => {
    refs.current = {
      obterToken,
      obterHeaders
    };
  }, [obterToken, obterHeaders]);
  useEffect(() => {
    if (!conta) return;
    let ativo = true;
    const r = JSON.parse(contexto.slice(conta.length + 1));
    const headers = () => refs.current.obterHeaders ? refs.current.obterHeaders() : refs.current.obterToken().then(t => ({
      Authorization: `Bearer ${t}`
    }));
    const carregar = forcar => {
      consultarEnvios(conta, r, headers, forcar).then(valor => {
        if (ativo) setEstado({
          contexto,
          valor
        });
      });
    };
    const foco = () => carregar(false),
      manual = () => carregar(true),
      consultado = e => {
        if (e.detail === chaveEnvio(conta, r)) carregar(true);
      };
    carregar(false);
    window.addEventListener('focus', foco);
    window.addEventListener('atualizar-envios', manual);
    window.addEventListener('envios-consultados', consultado);
    return () => {
      ativo = false;
      window.removeEventListener('focus', foco);
      window.removeEventListener('atualizar-envios', manual);
      window.removeEventListener('envios-consultados', consultado);
    };
  }, [conta, contexto]);
  if (!conta) return null;
  const atual = estado?.contexto === contexto ? estado.valor : null;
  return <span className={`mt-2 inline-flex flex-wrap gap-2 rounded-lg px-2 py-1 text-xs font-bold ${atual?.novos > 0 ? 'bg-[#FFE500] text-[#25104a]' : 'bg-[#F3EDFF] text-[#5b4b86]'}`} title="Novidades desde a última consulta. Primeira consulta inclui os envios existentes. Atualização ao abrir a lista ou retornar à janela, com cache de até 60 segundos.">{!atual ? 'Conferindo envios…' : atual.estado !== 'ok' ? 'Envios indisponíveis' : <><span>{atual.novos > 0 ? `${atual.novos} novos envios` : 'Sem novos envios'}</span><span>· {atual.total} {atual.rotulo}</span></>}</span>;
}
export function AtualizarEnvios() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event('atualizar-envios'))} className="rounded-lg border border-[#E2D9F7] px-3 py-2 text-xs font-bold text-[#25104a]">Atualizar envios</button>;
}
export function ConsultaEnviosConcluida({
  conta,
  recurso,
  pronto,
  obterToken,
  obterHeaders
}) {
  const [erro, setErro] = useState(false);
  const contexto = `${conta}:${recursoChave(recurso)}`;
  const ultima = useRef(null);
  const refs = useRef({
    obterToken,
    obterHeaders
  });
  useEffect(() => {
    refs.current = {
      obterToken,
      obterHeaders
    };
  }, [obterToken, obterHeaders]);
  useEffect(() => {
    if (!conta || !pronto || ultima.current === contexto) return;
    let ativo = true;
    ultima.current = contexto;
    const headers = () => refs.current.obterHeaders ? refs.current.obterHeaders() : refs.current.obterToken().then(t => ({
      Authorization: `Bearer ${t}`
    }));
    confirmarConsulta(conta, JSON.parse(contexto.slice(conta.length + 1)), headers).catch(() => {
      if (ativo) setErro(true);
    });
    return () => {
      ativo = false;
    };
  }, [conta, contexto, pronto]);
  return erro ? <p role="status" className="text-xs">Não foi possível marcar os envios como vistos. O aviso será preservado.</p> : null;
}
