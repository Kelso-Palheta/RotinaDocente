import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { analisarTextoParaCandidatosAlunos } from '../../../frontend/src/dominio/diario/importacaoAlunosLocal.js';

const require = createRequire(import.meta.url);
const sharp = require('../../../frontend/node_modules/sharp');

const ROOT = path.resolve(process.cwd());
const REPORT_PATH = path.join(
  ROOT,
  'docs/evidencias/2026-11-28-ia03-b3-2a-ocr-revisao/relatorio-ocr-local.json',
);
const TESSERACT_JS = path.join(
  ROOT,
  'frontend/node_modules/tesseract.js/dist/tesseract.min.js',
);

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  process.env.CHROME_PATH,
].filter(Boolean);

const NOMES_FICTICIOS = [
  'ANA CLARA MENDES',
  'BRUNO OLIVEIRA SANTOS',
  'CARLA BEATRIZ ROCHA',
];

async function encontrarChrome() {
  for (const p of CHROME_CANDIDATES) {
    try {
      await fs.access(p);
      return p;
    } catch {
      // tenta próximo candidato
    }
  }
  throw new Error('Chrome/Chromium headless não encontrado neste ambiente.');
}

async function gerarPngListaFicticia() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="520">
      <rect width="1200" height="520" fill="#ffffff" />
      <text x="60" y="75" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="bold" fill="#111111">
        ESCOLA MODELO SINTETICA - LISTA DE ALUNOS
      </text>
      <text x="60" y="120" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#111111">
        TURMA: 9 ANO TESTE - 2027
      </text>
      <text x="60" y="210" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#000000">
        1. ANA CLARA MENDES 15/03/2012
      </text>
      <text x="60" y="290" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#000000">
        2. BRUNO OLIVEIRA SANTOS 07/04/2011
      </text>
      <text x="60" y="370" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#000000">
        3. CARLA BEATRIZ ROCHA 22/07/2012
      </text>
    </svg>
  `;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function iniciarServidor(pngBuffer) {
  const tessJsBuffer = await fs.readFile(TESSERACT_JS);
  const pngBase64 = pngBuffer.toString('base64');
  const html = `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>OCR Local B3.2a</title></head>
<body>
  <script src="/tesseract.min.js"></script>
  <script>
    window.__executarOcrLocal = async () => {
      const worker = await Tesseract.createWorker('por');
      try {
        const res = await worker.recognize('data:image/png;base64,${pngBase64}');
        return res?.data?.text || '';
      } finally {
        await worker.terminate();
      }
    };
  </script>
</body>
</html>`;

  const server = http.createServer((req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    if (req.url === '/tesseract.min.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(tessJsBuffer);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

async function main() {
  const chromePath = await encontrarChrome();
  const pngBuffer = await gerarPngListaFicticia();
  const { server, baseUrl } = await iniciarServidor(pngBuffer);
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'b32a-ocr-'));
  let chrome = null;
  let ws = null;
  const requisicoesRede = [];

  try {
    chrome = spawn(chromePath, [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ]);

    const wsUrl = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Timeout esperando Chrome DevTools')), 15000);
      let stderr = '';
      chrome.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
        const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(t);
          resolve(m[1]);
        }
      });
      chrome.on('exit', (code) => {
        clearTimeout(t);
        reject(new Error(`Chrome encerrou prematuramente (${code})`));
      });
    });

    const portMatch = wsUrl.match(/:(\d+)\//);
    const targets = await (await fetch(`http://127.0.0.1:${portMatch[1]}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === 'page');
    assert(pageTarget?.webSocketDebuggerUrl, 'Page target CDP ausente');

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let seq = 0;
    const pendentes = new Map();
    const waitEvents = [];
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && pendentes.has(msg.id)) {
        const { resolve, reject } = pendentes.get(msg.id);
        pendentes.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Network.requestWillBeSent') {
        const req = msg.params?.request || {};
        requisicoesRede.push({
          url: req.url || '',
          method: req.method || '',
          hasPostData: Boolean(req.hasPostData || req.postData),
          type: msg.params?.type || '',
        });
      }
      for (const w of waitEvents) w(msg);
    });

    const cdp = (method, params = {}, sessionId = undefined) =>
      new Promise((resolve, reject) => {
        const id = ++seq;
        pendentes.set(id, { resolve, reject });
        const frame = sessionId ? { id, sessionId, method, params } : { id, method, params };
        ws.send(JSON.stringify(frame));
      });

    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.method === 'Target.attachedToTarget' && msg.params?.sessionId) {
        cdp('Network.enable', {}, msg.params.sessionId).catch(() => {});
        cdp('Runtime.runIfWaitingForDebugger', {}, msg.params.sessionId).catch(() => {});
      }
    });

    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Network.enable');
    await cdp('Target.setAutoAttach', {
      autoAttach: true,
      waitForDebuggerOnStart: false,
      flatten: true,
    });

    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Timeout carregando página local')), 15000);
      const listener = (msg) => {
        if (msg.method === 'Page.loadEventFired') {
          clearTimeout(t);
          resolve();
        }
      };
      waitEvents.push(listener);
      cdp('Page.navigate', { url: `${baseUrl}/` }).catch(reject);
    });

    const evalRes = await cdp('Runtime.evaluate', {
      expression: 'window.__executarOcrLocal()',
      awaitPromise: true,
      returnByValue: true,
    });

    if (evalRes?.exceptionDetails) {
      throw new Error(
        evalRes.exceptionDetails.exception?.description ||
          evalRes.exceptionDetails.text ||
          'Erro executando OCR local no Chromium',
      );
    }

    const textoOCR = String(evalRes?.result?.value || '');
    const analise = analisarTextoParaCandidatosAlunos(textoOCR, {
      nomesExistentes: [],
    });

    const termosProibidos = [
      ...NOMES_FICTICIOS,
      'ANA CLARA',
      'BRUNO OLIVEIRA',
      'CARLA BEATRIZ',
      '15/03/2012',
      '07/04/2011',
      '22/07/2012',
      'ESCOLA MODELO',
    ];

    const externas = requisicoesRede.filter(
      (r) => !r.url.startsWith(baseUrl) && !r.url.startsWith('data:') && !r.url.startsWith('blob:'),
    );

    const violacoes = [];
    for (const r of requisicoesRede) {
      const upper = r.url.toUpperCase();
      if (r.method !== 'GET') violacoes.push({ url: r.url, motivo: `Método ${r.method}` });
      if (r.hasPostData) violacoes.push({ url: r.url, motivo: 'Contém postData' });
      if (/\/api\/(extrair|maritaca|corrigir|adaptacoes|calendario|agentes)/i.test(r.url)) {
        violacoes.push({ url: r.url, motivo: 'Endpoint interno de IA/API' });
      }
      for (const termo of termosProibidos) {
        if (upper.includes(termo) || upper.includes(encodeURIComponent(termo))) {
          violacoes.push({ url: r.url, motivo: `Contém termo identificável: ${termo}` });
        }
      }
    }

    const nomesReconhecidos = analise.candidatos.map((c) => c.nome);
    const todosFicticiosReconhecidos = NOMES_FICTICIOS.every((n) =>
      nomesReconhecidos.some((rec) => rec.includes(n.split(' ')[0])),
    );

    assert.equal(violacoes.length, 0, `Violações de rede encontradas: ${JSON.stringify(violacoes)}`);
    assert(todosFicticiosReconhecidos, `Nomes esperados não reconhecidos pelo OCR local: ${textoOCR}`);

    const relatorio = {
      geradoEm: new Date().toISOString(),
      chromeExecutable: chromePath,
      ocrRealExecutado: true,
      nomesFicticiosEsperados: NOMES_FICTICIOS,
      textoOCRExtraido: textoOCR,
      candidatosExtraidos: analise.candidatos,
      linhasDescartadas: analise.linhasDescartadas,
      requisicoesExternasEstaticas: externas,
      violacoesRede: violacoes,
    };

    await fs.writeFile(REPORT_PATH, JSON.stringify(relatorio, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify(relatorio, null, 2));
  } finally {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
    if (chrome && chrome.exitCode === null) {
      const exited = new Promise((resolve) => {
        chrome.once('exit', resolve);
        setTimeout(resolve, 3000);
      });
      chrome.kill('SIGTERM');
      await exited;
    }
    server?.close();
    await fs.rm(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {});
  }
}

main().catch((err) => {
  console.error('Falha na verificação real de OCR local:', err?.message || err);
  process.exitCode = 1;
});
