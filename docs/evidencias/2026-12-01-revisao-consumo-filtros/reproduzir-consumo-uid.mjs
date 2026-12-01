import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { derivarIdentidadeAtor } from '../../../frontend/src/infraestrutura/consumo/contextoServidor.js';
import { GoogleConsumoGateway } from '../../../frontend/src/infraestrutura/consumo/GoogleConsumoGateway.js';

// Run from repository root using the preserved loader from the previous review.
const root = process.cwd() + '/frontend/src/';
// This is exactly the actor shape returned by acessoServidor.js:39 after signed student-session verification.
const alunoReal = { tipo: 'aluno', loginKey: 'f'.repeat(64) };
console.log(JSON.stringify({ caso: 'responsavel_aluno_shape_real', identidade: derivarIdentidadeAtor(alunoReal) }));

const filtros = [];
const gateway = new GoogleConsumoGateway({
  projectId: 'rotinadocente-test',
  getAccessToken: async () => 'token_ficticio_sem_rede',
  fetcher: async (_url, req) => {
    filtros.push(JSON.parse(req.body).filter);
    return { ok: true, json: async () => ({ entries: [] }) };
  },
  agora: () => new Date('2026-12-01T15:00:00Z'),
});
for (const f of [
  { dataInicio: '2020-01-01' },
  { dataInicio: '2026-12-01', dataFim: '2026-12-01' },
  { dataInicio: '2026-99-99', dataFim: '2026-99-99' },
]) {
  await gateway.modulos(undefined, f);
  console.log(JSON.stringify({ caso: 'periodo_aceito', entrada: f, filtroLogging: filtros.at(-1) }));
}

// Load the production telemetry factory unchanged, replacing ONLY Next after() import
// and import paths. Its injected scheduler is used below, so no Next runtime/cloud calls occur.
let src = fs.readFileSync(root + 'infraestrutura/consumo/telemetriaServidor.js', 'utf8');
src = src.replace("import { after } from 'next/server';", 'const after = () => {};')
  .replace("'@/dominio/consumo/metricas'", JSON.stringify(pathToFileURL(root + 'dominio/consumo/metricas.js').href))
  .replace("'./contextoServidor'", JSON.stringify(pathToFileURL(root + 'infraestrutura/consumo/contextoServidor.js').href));
const { criarTelemetriaServidor } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
let cb;
const sent = [];
const tel = criarTelemetriaServidor({
  agendar: fn => { cb = fn; },
  enviarEventos: async xs => sent.push(...xs),
  agora: () => new Date('2026-12-01T15:00:00Z'),
});
for (let i = 0; i < 501; i++) {
  tel.registrar({ modulo: 'jogos', atorUid: 'u' + i, tipoAtor: 'professor', origem: 'sessao_firebase', leituras: 1 });
}
await cb();
console.log(JSON.stringify({ caso: 'descarte_sem_aviso', entradas: 501, enviados: sent.length, saude: tel.saude(), uiExibeAviso: tel.saude().falhasEnvio > 0 }));
