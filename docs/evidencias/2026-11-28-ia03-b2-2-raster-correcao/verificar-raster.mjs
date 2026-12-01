#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT_DIR = path.resolve(import.meta.dirname, '../../..');
const FRONTEND_SRC = path.join(ROOT_DIR, 'frontend/src');
const OUT_DIR = import.meta.dirname;
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const require = createRequire(import.meta.url);
const sharp = require(path.join(ROOT_DIR, 'frontend/node_modules/sharp'));

const SENTINELA_EXIF = 'EXIF_SENTINEL_B22_ROTINA_DOCENTE';

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`Falha na asserção de rasterização: ${msg}`);
  }
}

async function lerPixelRGB(buffer, x, y) {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const px = Math.max(0, Math.min(info.width - 1, Math.round(x)));
  const py = Math.max(0, Math.min(info.height - 1, Math.round(y)));
  const idx = (py * info.width + px) * info.channels;
  return { r: data[idx], g: data[idx + 1], b: data[idx + 2], width: info.width, height: info.height };
}

function assertCorProxima(rgb, esperado, tol = 28, rotulo = '') {
  const dr = Math.abs(rgb.r - esperado.r);
  const dg = Math.abs(rgb.g - esperado.g);
  const db = Math.abs(rgb.b - esperado.b);
  assert(
    dr <= tol && dg <= tol && db <= tol,
    `${rotulo}: esperado rgb(${esperado.r},${esperado.g},${esperado.b})±${tol}, obtido rgb(${rgb.r},${rgb.g},${rgb.b})`,
  );
}

async function criarFixtures() {
  // Fixture 1: 800x600 branco com alvo vermelho (#e11d48) em (100,80,200x120) e controle verde (#16a34a) em (520,380,140x100)
  const svgAlvo = `
    <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="800" height="600" fill="#ffffff"/>
      <rect x="100" y="80" width="200" height="120" fill="#e11d48"/>
      <rect x="520" y="380" width="140" height="100" fill="#16a34a"/>
    </svg>`;
  const alvoPng = await sharp(Buffer.from(svgAlvo)).png().toBuffer();

  // Fixture 2: JPEG 600x400 físico com faixa esquerda vermelha (#dc2626) e faixa direita azul (#2563eb)
  // com EXIF Orientation=6 (ao exibir em pé rotacionado 90° CW, vira 400x600: topo vermelho, fundo azul) + sentinela EXIF
  const svgExifRaw = `
    <svg width="600" height="400" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="600" height="400" fill="#ffffff"/>
      <rect x="0" y="0" width="240" height="400" fill="#dc2626"/>
      <rect x="360" y="0" width="240" height="400" fill="#2563eb"/>
    </svg>`;
  const exifOrient6Jpg = await sharp(Buffer.from(svgExifRaw))
    .jpeg({ quality: 92 })
    .withMetadata({
      orientation: 6,
      exif: {
        IFD0: {
          ImageDescription: SENTINELA_EXIF,
        },
      },
    })
    .toBuffer();

  assert(
    exifOrient6Jpg.includes(Buffer.from(SENTINELA_EXIF)),
    'Fixture JPEG EXIF deveria conter a string sentinela antes do preparo local',
  );
  await fs.writeFile(path.join(OUT_DIR, 'fixture-alvo.png'), alvoPng);
  await fs.writeFile(path.join(OUT_DIR, 'fixture-exif-orient6.jpg'), exifOrient6Jpg);

  return { alvoPng, exifOrient6Jpg };
}

function iniciarServidorTeste(fixtures) {
  const htmlHarness = `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Verificacao Raster B2.2</title></head>
<body style="margin:0;padding:0;background:#fff;">
  <canvas id="canvas-editor" style="display:block;border:0;margin:0;padding:0;"></canvas>
  <script type="module">
    import {
      converterArrasteExibicaoParaRetangulo,
      adicionarRetanguloPagina,
    } from '/src/dominio/ai/revisaoArquivoIA.js';
    import {
      prepararArquivoLocalParaRevisao,
      regerarBitmapAchatadoPagina,
      liberarRecursosPreparacao,
    } from '/src/infraestrutura/documentos/preparacaoLocalArquivo.js';

    let sessaoAtual = null;
    let contextoAtual = null;
    let arraste = null;
    const canvas = document.getElementById('canvas-editor');

    function desenharNoCanvas(pag) {
      canvas.width = pag.larguraNatural;
      canvas.height = pag.alturaNatural;
      canvas.style.width = Math.round(pag.larguraNatural * pag.zoom) + 'px';
      canvas.style.height = Math.round(pag.alturaNatural * pag.zoom) + 'px';
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fonte = contextoAtual?.fontesPorPaginaId?.get(pag.id);
      if (fonte) ctx.drawImage(fonte, 0, 0, pag.larguraNatural, pag.alturaNatural);
      for (const r of pag.retangulos) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = r.cor;
        ctx.fillRect(r.x, r.y, r.width, r.height);
      }
    }

    canvas.addEventListener('mousedown', (e) => {
      arraste = { tipo: 'mouse', x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('mouseup', async (e) => {
      if (!arraste || arraste.tipo !== 'mouse' || !sessaoAtual) return;
      const pag = sessaoAtual.paginas[0];
      const rect = converterArrasteExibicaoParaRetangulo({
        id: 'mouse-' + Date.now(),
        inicioX: arraste.x,
        inicioY: arraste.y,
        fimX: e.clientX,
        fimY: e.clientY,
        rectExibicao: canvas.getBoundingClientRect(),
        larguraNatural: pag.larguraNatural,
        alturaNatural: pag.alturaNatural,
      });
      arraste = null;
      if (rect) {
        sessaoAtual = adicionarRetanguloPagina(sessaoAtual, pag.id, rect);
        sessaoAtual = await regerarBitmapAchatadoPagina(sessaoAtual, pag.id, contextoAtual);
        desenharNoCanvas(sessaoAtual.paginas[0]);
      }
      window.__ultimaAtualizacao = Date.now();
    });

    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      arraste = { tipo: 'touch', x: t.clientX, y: t.clientY };
    }, { passive: false });
    canvas.addEventListener('touchend', async (e) => {
      e.preventDefault();
      if (!arraste || arraste.tipo !== 'touch' || !sessaoAtual) return;
      const t = e.changedTouches[0];
      const pag = sessaoAtual.paginas[0];
      const rect = converterArrasteExibicaoParaRetangulo({
        id: 'touch-' + Date.now(),
        inicioX: arraste.x,
        inicioY: arraste.y,
        fimX: t.clientX,
        fimY: t.clientY,
        rectExibicao: canvas.getBoundingClientRect(),
        larguraNatural: pag.larguraNatural,
        alturaNatural: pag.alturaNatural,
      });
      arraste = null;
      if (rect) {
        sessaoAtual = adicionarRetanguloPagina(sessaoAtual, pag.id, rect);
        sessaoAtual = await regerarBitmapAchatadoPagina(sessaoAtual, pag.id, contextoAtual);
        desenharNoCanvas(sessaoAtual.paginas[0]);
      }
      window.__ultimaAtualizacao = Date.now();
    }, { passive: false });

    window.__carregarFixture = async (url, nome, mime, zoom = 1) => {
      if (contextoAtual) liberarRecursosPreparacao(contextoAtual);
      const resp = await fetch(url);
      const blob = await resp.blob();
      const file = new File([blob], nome, { type: mime });
      const prep = await prepararArquivoLocalParaRevisao(file, { finalidade: 'redacao' });
      contextoAtual = prep.contextoLocal;
      sessaoAtual = prep.sessao;
      sessaoAtual.paginas[0].zoom = zoom;
      desenharNoCanvas(sessaoAtual.paginas[0]);
      const box = canvas.getBoundingClientRect();
      return {
        larguraNatural: sessaoAtual.paginas[0].larguraNatural,
        alturaNatural: sessaoAtual.paginas[0].alturaNatural,
        canvasRect: { left: box.left, top: box.top, width: box.width, height: box.height },
        base64Inicial: sessaoAtual.paginas[0].bitmapAchatadoBase64,
        mediaTypeSaida: sessaoAtual.paginas[0].mediaTypeSaida,
      };
    };

    window.__obterExportado = () => {
      const pag = sessaoAtual.paginas[0];
      return {
        larguraNatural: pag.larguraNatural,
        alturaNatural: pag.alturaNatural,
        retangulos: pag.retangulos,
        base64: pag.bitmapAchatadoBase64,
        mediaTypeSaida: pag.mediaTypeSaida,
      };
    };
  </script>
</body>
</html>`;

  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = (req.url || '/').split('?')[0];
      if (reqPath === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(htmlHarness);
        return;
      }
      if (reqPath === '/fixtures/alvo.png') {
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(fixtures.alvoPng);
        return;
      }
      if (reqPath === '/fixtures/exif-orient6.jpg') {
        res.writeHead(200, { 'Content-Type': 'image/jpeg' });
        res.end(fixtures.exifOrient6Jpg);
        return;
      }
      if (reqPath.startsWith('/src/')) {
        let relativo = reqPath.slice('/src/'.length);
        if (!relativo.endsWith('.js')) relativo += '.js';
        const arquivo = path.resolve(FRONTEND_SRC, relativo);
        if (!arquivo.startsWith(FRONTEND_SRC)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        let code = await fs.readFile(arquivo, 'utf8');
        code = code
          .replace(/from ['"]@\/([^'"]+)['"]/g, (_, p) => `from '/src/${p.endsWith('.js') ? p : `${p}.js`}'`)
          .replace(/from ['"](\.\.?\/[^'"]+)['"]/g, (m, p) => {
            if (p.endsWith('.js')) return m;
            return `from '${p}.js'`;
          });
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(code);
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function iniciarChrome() {
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'b22-chrome-'));
  const child = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1920,1400',
    'about:blank',
  ]);

  const wsUrl = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timeout aguardando DevTools URL do Chrome')), 10000);
    let stderrBuf = '';
    child.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString();
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
    child.on('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`Chrome encerrou prematuramente com código ${code}: ${stderrBuf}`));
    });
  });

  // Descobre o WebSocket da página
  const portMatch = wsUrl.match(/:(\d+)\//);
  const targetsResp = await fetch(`http://127.0.0.1:${portMatch[1]}/json/list`);
  const targets = await targetsResp.json();
  const pageTarget = targets.find((t) => t.type === 'page');
  assert(pageTarget?.webSocketDebuggerUrl, 'Target de página CDP não encontrado');

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let seq = 0;
  const pendentes = new Map();
  ws.addEventListener('message', (evt) => {
    const msg = JSON.parse(evt.data);
    if (msg.id && pendentes.has(msg.id)) {
      const { resolve, reject } = pendentes.get(msg.id);
      pendentes.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });

  const cdp = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pendentes.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalPage = async (expr) => {
    const res = await cdp('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        `Erro JS no Chrome: ${res.exceptionDetails.exception?.description || JSON.stringify(res.exceptionDetails)}`,
      );
    }
    return res.result?.value;
  };

  return {
    cdp,
    evalPage,
    fechar: async () => {
      try {
        ws.close();
      } catch {}
      // Aguarda o processo fechar antes de remover seu perfil temporário.
      if (child.exitCode === null && child.signalCode === null) {
        await new Promise(resolve => {
          child.once('close', resolve);
          child.kill('SIGKILL');
        });
      }
      await fs.rm(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    },
  };
}

async function esperar(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const fixtures = await criarFixtures();
  const { server, port } = await iniciarServidorTeste(fixtures);
  const chrome = await iniciarChrome();

  try {
    await chrome.cdp('Page.enable');
    await chrome.cdp('Runtime.enable');
    await chrome.cdp('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    await esperar(400);

    // CASO 1: Mouse + Zoom 1.5x sobre retângulo vermelho (100,80,200,120)
    const estado1 = await chrome.evalPage(
      `window.__carregarFixture('/fixtures/alvo.png', 'alvo.png', 'image/png', 1.5)`,
    );
    assert(estado1.larguraNatural === 800 && estado1.alturaNatural === 600, 'Dimensões caso 1 incorretas');
    assert(
      Math.round(estado1.canvasRect.width) === 1200 && Math.round(estado1.canvasRect.height) === 900,
      'Zoom 1.5x não refletido no bounding rect do canvas',
    );

    const mx1 = estado1.canvasRect.left + 100 * 1.5;
    const my1 = estado1.canvasRect.top + 80 * 1.5;
    const mx2 = estado1.canvasRect.left + 300 * 1.5;
    const my2 = estado1.canvasRect.top + 200 * 1.5;
    await chrome.cdp('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: mx1,
      y: my1,
      button: 'left',
      clickCount: 1,
    });
    await chrome.cdp('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: mx2,
      y: my2,
      button: 'left',
    });
    await chrome.cdp('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: mx2,
      y: my2,
      button: 'left',
      clickCount: 1,
    });
    await esperar(250);

    const export1 = await chrome.evalPage(`window.__obterExportado()`);
    assert(export1.retangulos.length === 1, 'Caso 1 deveria registrar 1 retângulo via mouse');
    const buf1 = Buffer.from(export1.base64, 'base64');
    await fs.writeFile(path.join(OUT_DIR, 'caso1-mouse-zoom15.jpg'), buf1);
    const pxCoberto1 = await lerPixelRGB(buf1, 200, 140);
    const pxControle1 = await lerPixelRGB(buf1, 590, 430);
    assertCorProxima(pxCoberto1, { r: 17, g: 24, b: 39 }, 25, 'Caso 1 área tarjada');
    assertCorProxima(pxControle1, { r: 22, g: 163, b: 74 }, 35, 'Caso 1 controle verde intacto');

    // CASO 2: Touch + Zoom 2x sobre retângulo verde (520,380,140,100)
    const estado2 = await chrome.evalPage(
      `window.__carregarFixture('/fixtures/alvo.png', 'alvo.png', 'image/png', 2)`,
    );
    assert(
      Math.round(estado2.canvasRect.width) === 1600 && Math.round(estado2.canvasRect.height) === 1200,
      'Zoom 2x não refletido no bounding rect',
    );
    const tx1 = estado2.canvasRect.left + 520 * 2;
    const ty1 = estado2.canvasRect.top + 380 * 2;
    const tx2 = estado2.canvasRect.left + 660 * 2;
    const ty2 = estado2.canvasRect.top + 480 * 2;
    await chrome.cdp('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: tx1, y: ty1, id: 1 }],
    });
    await chrome.cdp('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: tx2, y: ty2, id: 1 }],
    });
    await chrome.cdp('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [{ x: tx2, y: ty2, id: 1 }],
    });
    await esperar(250);

    const export2 = await chrome.evalPage(`window.__obterExportado()`);
    assert(export2.retangulos.length === 1, 'Caso 2 deveria registrar 1 retângulo via touch');
    const buf2 = Buffer.from(export2.base64, 'base64');
    await fs.writeFile(path.join(OUT_DIR, 'caso2-touch-zoom20.jpg'), buf2);
    const pxCoberto2 = await lerPixelRGB(buf2, 590, 430);
    const pxControle2 = await lerPixelRGB(buf2, 200, 140);
    assertCorProxima(pxCoberto2, { r: 17, g: 24, b: 39 }, 25, 'Caso 2 área tarjada touch');
    assertCorProxima(pxControle2, { r: 225, g: 29, b: 72 }, 35, 'Caso 2 controle vermelho intacto');

    // CASO 3a e 3b: EXIF Orientation=6 + remoção de sentinela + 0 retângulos vs 1 retângulo opaco
    const estado3 = await chrome.evalPage(
      `window.__carregarFixture('/fixtures/exif-orient6.jpg', 'exif.jpg', 'image/jpeg', 1)`,
    );
    assert(
      estado3.larguraNatural === 400 && estado3.alturaNatural === 600,
      `EXIF Orientation=6 deve vir em pé (400x600), veio ${estado3.larguraNatural}x${estado3.alturaNatural}`,
    );
    const buf3a = Buffer.from(estado3.base64Inicial, 'base64');
    await fs.writeFile(path.join(OUT_DIR, 'caso3a-exif-0rect-upright.jpg'), buf3a);
    assert(Buffer.compare(buf3a, fixtures.exifOrient6Jpg) !== 0, 'Bitmap com 0 tarjas deve ser novo arquivo');
    assert(
      !buf3a.includes(Buffer.from(SENTINELA_EXIF)),
      'Bitmap achatado não pode conter sentinela EXIF original',
    );
    const meta3a = await sharp(buf3a).metadata();
    assert(meta3a.width === 400 && meta3a.height === 600, 'Saída 3a deve estar em pé 400x600');
    assert(!meta3a.orientation, `Orientation EXIF deve ser removido, encontrado ${meta3a.orientation}`);
    const px3aTopo = await lerPixelRGB(buf3a, 200, 100);
    const px3aFundo = await lerPixelRGB(buf3a, 200, 500);
    assertCorProxima(px3aTopo, { r: 220, g: 38, b: 38 }, 35, 'Caso 3a topo vermelho em pé');
    assertCorProxima(px3aFundo, { r: 37, g: 99, b: 235 }, 35, 'Caso 3a base azul em pé');

    // Agora arrasta mouse cobrindo o topo vermelho (x: 20..380, y: 20..180)
    await chrome.cdp('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: estado3.canvasRect.left + 20,
      y: estado3.canvasRect.top + 20,
      button: 'left',
      clickCount: 1,
    });
    await chrome.cdp('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: estado3.canvasRect.left + 380,
      y: estado3.canvasRect.top + 180,
      button: 'left',
      clickCount: 1,
    });
    await esperar(250);

    const export3b = await chrome.evalPage(`window.__obterExportado()`);
    assert(export3b.retangulos.length === 1, 'Caso 3b deveria registrar tarja sobre imagem EXIF');
    const buf3b = Buffer.from(export3b.base64, 'base64');
    await fs.writeFile(path.join(OUT_DIR, 'caso3b-exif-1rect-topo.jpg'), buf3b);
    const px3bTopo = await lerPixelRGB(buf3b, 200, 100);
    const px3bFundo = await lerPixelRGB(buf3b, 200, 500);
    assertCorProxima(px3bTopo, { r: 17, g: 24, b: 39 }, 25, 'Caso 3b topo coberto opaco');
    assertCorProxima(px3bFundo, { r: 37, g: 99, b: 235 }, 35, 'Caso 3b base azul intacta');

    const relatorio = {
      geradoEm: new Date().toISOString(),
      chromeExecutable: CHROME_PATH,
      caso1MouseZoom15: {
        dimensoes: `${export1.larguraNatural}x${export1.alturaNatural}`,
        retangulos: export1.retangulos,
        pixelCoberto: pxCoberto1,
        pixelControlePreservado: pxControle1,
      },
      caso2TouchZoom20: {
        dimensoes: `${export2.larguraNatural}x${export2.alturaNatural}`,
        retangulos: export2.retangulos,
        pixelCoberto: pxCoberto2,
        pixelControlePreservado: pxControle2,
      },
      caso3ExifOrient6: {
        dimensoesExportadas: `${meta3a.width}x${meta3a.height}`,
        exifOrientationRemovido: !meta3a.orientation,
        sentinelaExifRemovida: !buf3a.includes(Buffer.from(SENTINELA_EXIF)),
        bufferDiferenteComZeroRetangulos: Buffer.compare(buf3a, fixtures.exifOrient6Jpg) !== 0,
        pixel3aTopoVermelho: px3aTopo,
        pixel3aFundoAzul: px3aFundo,
        pixel3bTopoTarjado: px3bTopo,
        pixel3bFundoAzulPreservado: px3bFundo,
      },
    };
    await fs.writeFile(
      path.join(OUT_DIR, 'relatorio-pixels.json'),
      JSON.stringify(relatorio, null, 2),
      'utf8',
    );
    console.log(JSON.stringify(relatorio, null, 2));
  } finally {
    await chrome.fechar();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
