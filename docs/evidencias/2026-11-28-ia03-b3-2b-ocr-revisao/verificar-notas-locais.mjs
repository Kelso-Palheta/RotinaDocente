import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import * as XLSX from '../../../frontend/node_modules/xlsx/xlsx.mjs';

const require = createRequire(import.meta.url);
const sharp = require('../../../frontend/node_modules/sharp');

const ROOT = path.resolve(process.cwd());
const SRC_ROOT = path.join(ROOT, 'frontend/src');
const DIR_EVIDENCIA = path.join(ROOT, 'docs/evidencias/2026-11-28-ia03-b3-2b-ocr-revisao');
const PNG_PATH = path.join(DIR_EVIDENCIA, 'notas-simulado-sintetico.png');
const XLSX_PATH = path.join(DIR_EVIDENCIA, 'notas-simulado-sintetico.xlsx');
const REPORT_PATH = path.join(DIR_EVIDENCIA, 'relatorio-notas-locais.json');

const XLSX_MJS = path.join(ROOT, 'frontend/node_modules/xlsx/xlsx.mjs');
const TESSERACT_ESM = path.join(ROOT, 'frontend/node_modules/tesseract.js/dist/tesseract.esm.min.js');

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  process.env.CHROME_PATH,
].filter(Boolean);

const NOMES_FICTICIOS = [
  'ANA CLARA MENDES',
  'BRUNO OLIVEIRA SANTOS',
  'CARLA BEATRIZ ROCHA',
  'DANIEL COSTA LIMA',
];

async function encontrarChrome() {
  for (const p of CHROME_CANDIDATES) {
    try {
      await fs.access(p);
      return p;
    } catch {
      // próximo candidato
    }
  }
  throw new Error('Chrome/Chromium headless não encontrado neste ambiente.');
}

async function gerarArtefatosSinteticos() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="540">
      <rect width="1200" height="540" fill="#ffffff" />
      <text x="60" y="75" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="bold" fill="#111111">
        ESCOLA MODELO SINTETICA - SIMULADO 3 BIMESTRE
      </text>
      <text x="60" y="120" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#111111">
        TURMA: 901 FICTICIA
      </text>
      <text x="60" y="210" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#000000">
        1. ANA CLARA MENDES 7,5
      </text>
      <text x="60" y="290" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#000000">
        2. BRUNO OLIVEIRA SANTOS 0,0
      </text>
      <text x="60" y="370" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#000000">
        3. CARLA BEATRIZ ROCHA 8,25
      </text>
    </svg>
  `;
  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();
  await fs.writeFile(PNG_PATH, pngBuffer);

  const wb = XLSX.utils.book_new();
  const wsResumo = XLSX.utils.aoa_to_sheet([
    ['Aluno', 'Média Geral', 'Observação'],
    ['ANA CLARA MENDES', 8.5, 'Distrator aba 1'],
    ['BRUNO OLIVEIRA SANTOS', 4.0, 'Distrator aba 1'],
  ]);
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo Geral');

  const wsSimulado = XLSX.utils.aoa_to_sheet([
    ['Aluno', 'Atividade 1', 'Simulado 3B', 'Total', 'Recuperação'],
    ['ANA CLARA MENDES', 2, '7,5', 9.5, ''],
    ['BRUNO OLIVEIRA SANTOS', 1.5, 0, 1.5, 5],
    ['CARLA BEATRIZ ROCHA', 3, '', 3, ''],
    ['DANIEL COSTA LIMA', 2, 9, 11, ''],
  ]);
  wsSimulado.D2 = { t: 'n', f: 'B2+C2', v: 9.5 };
  wsSimulado.D3 = { t: 'n', f: 'B3+C3', v: 1.5 };
  XLSX.utils.book_append_sheet(wb, wsSimulado, 'Simulado 3B');

  const xlsxArray = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const xlsxBuffer = Buffer.from(xlsxArray);
  await fs.writeFile(XLSX_PATH, xlsxBuffer);

  return { pngBuffer, xlsxBuffer };
}

function reescreverImportsModulo(codigo) {
  return codigo.replace(
    /from\s+(['"])@\/([^'"]+)\1/g,
    (_m, q, subpath) => {
      const comExt = subpath.endsWith('.js') ? subpath : `${subpath}.js`;
      return `from ${q}/src/${comExt}${q}`;
    },
  );
}

async function iniciarServidor({ pngBuffer, xlsxBuffer }) {
  const [xlsxVendor, tessVendor] = await Promise.all([
    fs.readFile(XLSX_MJS),
    fs.readFile(TESSERACT_ESM),
  ]);
  const pngBase64 = pngBuffer.toString('base64');
  const xlsxBase64 = xlsxBuffer.toString('base64');

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Prova Real B3.2b Notas Locais</title>
  <script type="importmap">
  {
    "imports": {
      "xlsx": "/vendor/xlsx.mjs",
      "tesseract.js": "/vendor/tesseract.esm.min.js"
    }
  }
  </script>
</head>
<body>
  <script type="module">
    import { lerArquivosSimuladoLocalmente } from '/src/aplicacao/diario/importacaoSimuladoLocalService.js';
    import {
      selecionarAbaArquivoSimulado,
      configurarMapeamentoArquivoSimulado,
      definirConfirmacaoSimulado,
      extrairPayloadConfirmadoSimulado,
    } from '/src/dominio/diario/importacaoSimuladoLocal.js';
    import { aplicarImportacaoSimulado } from '/src/dominio/diario/importacaoSimulado.js';

    function b64ToFile(b64, name, type) {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      return new File([bytes], name, { type });
    }

    window.__executarProvaRealB32b = async () => {
      const turma = {
        id: 't-prova',
        nome: '901 FICTICIA',
        alunos: [
          { id: 'a1', nome: 'ANA CLARA MENDES' },
          { id: 'a2', nome: 'BRUNO OLIVEIRA SANTOS' },
          { id: 'a3', nome: 'CARLA BEATRIZ ROCHA' },
          { id: 'a4', nome: 'DANIEL COSTA LIMA' },
        ],
        bimestres: {
          '3': {
            config: { simuladoMaxLanca: 10 },
            notas: {
              a4: { simulado: 0 }, // nota existente zero deve ser preservada!
            },
          },
        },
      };

      const xlsxFile = b64ToFile(
        '${xlsxBase64}',
        'notas-simulado-sintetico.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      const pngFile = b64ToFile(
        '${pngBase64}',
        'notas-simulado-sintetico.png',
        'image/png',
      );

      // 1) Fluxo completo da planilha 2 abas via serviço real + domínio real
      const resXlsx = await lerArquivosSimuladoLocalmente([xlsxFile], {
        turma,
        bimestre: 3,
        origem: { contaSessao: 'firebase:docente-sintetico', turmaId: 't-prova', bimestre: '3' },
      });

      const arqId = resXlsx.revisao.arquivos[0].id;
      const abaInicial = resXlsx.revisao.arquivos[0].abaSelecionada;
      const colNomeInicial = resXlsx.revisao.arquivos[0].colunaNome;
      const colNotaInicial = resXlsx.revisao.arquivos[0].colunaNota;

      let rev = selecionarAbaArquivoSimulado(resXlsx.revisao, arqId, 'Simulado 3B', turma, 3);
      // Testa primeiro mapear Total (fórmula) -> deve bloquear com formula_nao_revisada
      rev = configurarMapeamentoArquivoSimulado(rev, arqId, {
        linhaCabecalho: 1,
        linhaInicioDados: 2,
        colunaNome: 0,
        colunaNota: 3,
      }, turma, 3);
      const situacaoFormula = rev.candidatos[0]?.situacao;
      const avisoColunaTotal = rev.arquivos[0]?.avisoColunaNota;

      // Agora seleciona explicitamente coluna Simulado 3B (índice 2)
      rev = configurarMapeamentoArquivoSimulado(rev, arqId, {
        linhaCabecalho: 1,
        linhaInicioDados: 2,
        colunaNome: 0,
        colunaNota: 2,
      }, turma, 3);
      rev = definirConfirmacaoSimulado(rev, true);
      const payloadPlanilha = extrairPayloadConfirmadoSimulado(rev, turma, 3);
      const turmasPosPlanilha = aplicarImportacaoSimulado([turma], 't-prova', 3, payloadPlanilha);

      // 2) Fluxo completo do OCR local real (Tesseract Web Worker) via serviço real
      const resOcr = await lerArquivosSimuladoLocalmente([pngFile], {
        turma,
        bimestre: 3,
        origem: { contaSessao: 'firebase:docente-sintetico', turmaId: 't-prova', bimestre: '3' },
      });
      const revOcr = definirConfirmacaoSimulado(resOcr.revisao, true);
      const payloadOcr = extrairPayloadConfirmadoSimulado(revOcr, turma, 3);
      const turmasPosOcr = aplicarImportacaoSimulado([turma], 't-prova', 3, payloadOcr);

      return {
        planilha: {
          abasEncontradas: resXlsx.revisao.arquivos[0].abas.map((a) => a.nome),
          selecaoInicial: { abaInicial, colNomeInicial, colNotaInicial },
          bloqueioFormulaTotal: { situacaoFormula, avisoColunaTotal },
          candidatosMapeados: rev.candidatos.map((c) => ({
            nome: c.nome,
            notaBruta: c.notaBruta,
            situacao: c.situacao,
          })),
          payloadPlanilha,
          notasFinaisPlanilha: turmasPosPlanilha[0].bimestres['3'].notas,
        },
        ocr: {
          textoExtraido: resOcr.revisao.arquivos[0].textoOriginal,
          candidatos: resOcr.revisao.candidatos.map((c) => ({
            nome: c.nome,
            notaBruta: c.notaBruta,
            situacao: c.situacao,
          })),
          payloadOcr,
          notasFinaisOcr: turmasPosOcr[0].bimestres['3'].notas,
        },
      };
    };
  </script>
</body>
</html>`;

  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = (req.url || '/').split('?')[0];
      if (reqUrl === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }
      if (reqUrl === '/vendor/xlsx.mjs') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(xlsxVendor);
        return;
      }
      if (reqUrl === '/vendor/tesseract.esm.min.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(tessVendor);
        return;
      }
      if (reqUrl.startsWith('/src/')) {
        const rel = reqUrl.slice('/src/'.length);
        const abs = path.resolve(SRC_ROOT, rel);
        if (!abs.startsWith(SRC_ROOT)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        const codigo = await fs.readFile(abs, 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(reescreverImportsModulo(codigo));
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    } catch (err) {
      res.writeHead(500);
      res.end(err?.message || 'Erro interno');
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

async function main() {
  const chromePath = await encontrarChrome();
  const { pngBuffer, xlsxBuffer } = await gerarArtefatosSinteticos();
  const { server, baseUrl } = await iniciarServidor({ pngBuffer, xlsxBuffer });
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'b32b-ocr-'));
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
          sessionId: msg.sessionId || 'page',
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
      waitEvents.push((msg) => {
        if (msg.method === 'Page.loadEventFired') {
          clearTimeout(t);
          resolve();
        }
      });
      cdp('Page.navigate', { url: `${baseUrl}/` }).catch(reject);
    });

    const evalRes = await cdp('Runtime.evaluate', {
      expression: 'window.__executarProvaRealB32b()',
      awaitPromise: true,
      returnByValue: true,
    });

    if (evalRes?.exceptionDetails) {
      throw new Error(
        evalRes.exceptionDetails.exception?.description ||
          evalRes.exceptionDetails.text ||
          'Erro executando prova real B3.2b',
      );
    }

    const dados = evalRes?.result?.value;
    assert(dados?.planilha && dados?.ocr, 'Resultado incompleto da prova real');

    // Verificações funcionais
    assert.deepEqual(dados.planilha.abasEncontradas, ['Resumo Geral', 'Simulado 3B']);
    assert.deepEqual(dados.planilha.selecaoInicial, {
      abaInicial: null,
      colNomeInicial: null,
      colNotaInicial: null,
    });
    assert.equal(dados.planilha.bloqueioFormulaTotal.situacaoFormula, 'formula_nao_revisada');
    assert.equal(dados.planilha.notasFinaisPlanilha.a1.simulado, 7.5);
    assert.equal(dados.planilha.notasFinaisPlanilha.a2.simulado, 0);
    assert.equal(dados.planilha.notasFinaisPlanilha.a3, undefined);
    assert.equal(dados.planilha.notasFinaisPlanilha.a4.simulado, 0);

    assert.equal(dados.ocr.notasFinaisOcr.a1.simulado, 7.5);
    assert.equal(dados.ocr.notasFinaisOcr.a2.simulado, 0);
    assert.equal(dados.ocr.notasFinaisOcr.a3.simulado, 8.25);
    assert.equal(dados.ocr.notasFinaisOcr.a4.simulado, 0);

    // Auditoria de rede (página + workers)
    const termosProibidos = [
      ...NOMES_FICTICIOS,
      'ANA CLARA',
      'BRUNO OLIVEIRA',
      'CARLA BEATRIZ',
      'DANIEL COSTA',
      'notas-simulado-sintetico',
      '901 FICTICIA',
      'ESCOLA MODELO',
      '7,5',
      '8,25',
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
      if (
        !r.url.startsWith(baseUrl) &&
        !r.url.startsWith('data:') &&
        !r.url.startsWith('blob:') &&
        !/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:tesseract\.js|@tesseract\.js-data\/por)/i.test(r.url)
      ) {
        violacoes.push({ url: r.url, motivo: 'Origem externa não autorizada' });
      }
      for (const termo of termosProibidos) {
        if (upper.includes(termo.toUpperCase()) || upper.includes(encodeURIComponent(termo).toUpperCase())) {
          violacoes.push({ url: r.url, motivo: `Contém termo identificável: ${termo}` });
        }
      }
    }

    assert.equal(violacoes.length, 0, `Violações de rede encontradas: ${JSON.stringify(violacoes)}`);

    const relatorio = {
      geradoEm: new Date().toISOString(),
      chromeExecutable: chromePath,
      planilhaSintetica: dados.planilha,
      ocrLocalReal: dados.ocr,
      totalRequisicoesCapturadas: requisicoesRede.length,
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
  console.error('Falha na verificação real B3.2b:', err?.message || err);
  process.exitCode = 1;
});
