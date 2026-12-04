/** Leitura de Rules; não lê nem grava notas. Credencial nunca é impressa. */
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
const root = process.cwd();
const require = createRequire(path.join(root, 'frontend/package.json'));
const { GoogleAuth } = require('google-auth-library');
const project = 'dashboard-gestao-notas';
try {
  const keyFilename = path.join(root, 'frontend/firebase-admin-key.json');
  const metadata = JSON.parse(await readFile(keyFilename, 'utf8'));
  if (metadata.project_id !== project) throw Error('Projeto da credencial divergente.');
  const auth = new GoogleAuth({ keyFilename, scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
  const client = await auth.getClient();
  let pageToken, release;
  do {
    const query = new URLSearchParams({ pageSize: '10', ...(pageToken ? { pageToken } : {}) });
    const { data } = await client.request({ url: `https://firebaserules.googleapis.com/v1/projects/${project}/releases?${query}` });
    release = data.releases?.find(r => r.name === `projects/${project}/releases/cloud.firestore`);
    pageToken = data.nextPageToken;
  } while (!release && pageToken);
  if (!release) throw Error('Release Firestore não encontrada.');
  const { data } = await client.request({ url: `https://firebaserules.googleapis.com/v1/${release.rulesetName}` });
  const files = data.source.files;
  if (files.length !== 1) throw Error('Rules multi-arquivo exigem revisão.');
  const atual = files[0].content;
  await writeFile('/private/tmp/rotina-rules-remotas.rules', atual);
  const candidato = await readFile(path.join(root, 'frontend/firestore.rules'), 'utf8');
  const master = execFileSync('git', ['show', 'origin/master:frontend/firestore.rules'], { encoding: 'utf8' });
  const normal = v => v.trim().replace(/\r\n/g, '\n');
  const resultado = { project, release: release.name, ruleset: release.rulesetName, hash: createHash('sha256').update(atual).digest('hex'), coincideComMaster: normal(atual) === normal(master), coincideComCandidato: normal(atual) === normal(candidato) };
  console.log(JSON.stringify(resultado));
} catch (e) {
  console.error(JSON.stringify({ erro: 'Falha ao verificar Rules sem expor credenciais.', status: e.response?.status || e.code || 'local' }));
  process.exitCode = 1;
}
