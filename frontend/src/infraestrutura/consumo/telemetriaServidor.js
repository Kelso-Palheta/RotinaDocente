import { randomUUID } from 'node:crypto';
import { after } from 'next/server';
import { moduloSeguro, janelaCota } from '@/dominio/consumo/metricas';
import { normalizarIdentidadeConsumo, obterContextoConsumo } from './contextoServidor';

const MAX_CHAVES_BUFFER = 500;
const TAMANHO_LOTE = 100;

/** Agregação limitada por dia/módulo/identidade; só os campos técnicos permitidos saem do processo. */
export function criarTelemetriaServidor({
  agendar,
  enviarEventos,
  agora = () => new Date(),
  id = randomUUID
}) {
  const buffer = new Map();
  let agendado = false,
    enviando = null;
  const saude = {
    falhasEnvio: 0,
    eventosDescartados: 0,
    ultimoErro: null,
    ultimoEnvioEm: null
  };
  async function enviar() {
    if (enviando) {
      await enviando;
      return enviar();
    }
    if (!buffer.size) return;
    const entries = [...buffer.values()];
    buffer.clear();
    const envio = Promise.resolve().then(async () => {
      for (let i = 0; i < entries.length; i += TAMANHO_LOTE) {
        await enviarEventos(entries.slice(i, i + TAMANHO_LOTE));
      }
    }).then(() => {
      saude.ultimoErro = null;
      saude.ultimoEnvioEm = agora().toISOString();
    }, () => {
      saude.falhasEnvio++;
      saude.ultimoErro = 'Falha ao enviar telemetria. Verifique permissões de Cloud Logging.';
      console.warn('RD_CONSUMO_TELEMETRIA_INDISPONIVEL');
    });
    enviando = envio;
    try { await envio; } finally { if (enviando === envio) enviando = null; }
  }
  function registrar(evento) {
    try {
      const modulo = moduloSeguro(evento.modulo),
        data = agora(),
        ctx = evento.atorUid ? normalizarIdentidadeConsumo(evento) : obterContextoConsumo(),
        chave = `${janelaCota(data).dia}:${modulo}:${ctx.atorUid}:${ctx.tipoAtor}:${ctx.responsavelUid || ''}:${ctx.origem}`;
      const r = buffer.get(chave) || {
        id: id(),
        timestamp: data.toISOString(),
        modulo,
        atorUid: ctx.atorUid,
        tipoAtor: ctx.tipoAtor,
        ...(ctx.responsavelUid ? { responsavelUid: ctx.responsavelUid } : {}),
        origem: ctx.origem,
      };
      for (const k of ['leituras', 'gravacoes', 'exclusoes', 'falhas', 'chamadasIA']) {
        const n = evento[k];
        if (Number.isSafeInteger(n) && n >= 0 && n <= 1e9 && Number.isSafeInteger((r[k] || 0) + n)) r[k] = (r[k] || 0) + n;
      }
      if (buffer.size >= MAX_CHAVES_BUFFER && !buffer.has(chave)) {
        const maisAntiga = buffer.keys().next().value;
        if (maisAntiga !== undefined) buffer.delete(maisAntiga);
        saude.eventosDescartados++;
      }
      buffer.set(chave, r);
      if (agendado) return;
      agendado = true;
      try {
        agendar(async () => {
          agendado = false;
          await enviar();
        });
      } catch {
        agendado = false;
        saude.eventosDescartados += buffer.size;
        buffer.clear();
        saude.falhasEnvio++;
        saude.ultimoErro = 'Coleta fora do contexto de uma requisição.';
      }
    } catch {/* Observabilidade não modifica resultados acadêmicos. */}
  }
  return {
    registrar,
    saude: () => ({
      ...saude
    })
  };
}
async function enviarEventos(entries) {
  const {
    getAdminApp
  } = await import('@/lib/firebase-admin');
  const {
    GoogleConsumoGateway
  } = await import('./GoogleConsumoGateway');
  const app = getAdminApp();
  return new GoogleConsumoGateway({
    projectId: app.options.credential?.projectId || app.options.projectId || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    getAccessToken: () => app.options.credential.getAccessToken()
  }).gravarEventos(entries);
}
const telemetria = criarTelemetriaServidor({
  agendar: fn => after(fn),
  enviarEventos
});
export const saudeConsumo = telemetria.saude;
export function registrarEventoServidor(evento) {
  if (process.env.NODE_ENV !== 'test' && !process.env.FIRESTORE_EMULATOR_HOST) telemetria.registrar(evento);
}
globalThis[Symbol.for('rotinadocente.consumo.servidor')] = registrarEventoServidor;
