import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(AQUI, '..');
const SAIDA = path.join(REPO, 'docs/evidencias/2026-11-05-paleta-arte-em-jogo');
const URL_BASE = process.env.URL_BASE || 'http://127.0.0.1:3000';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORTA_CDP = 9338;

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function esperarDevTools() {
  for (let tentativa = 0; tentativa < 100; tentativa += 1) {
    try {
      const resposta = await fetch(`http://127.0.0.1:${PORTA_CDP}/json/version`);
      if (resposta.ok) return resposta.json();
    } catch {
      /* aguardando */
    }
    await dormir(100);
  }
  throw new Error('Chrome DevTools não respondeu');
}

async function alvoDaPagina() {
  const lista = await (await fetch(`http://127.0.0.1:${PORTA_CDP}/json/list`)).json();
  const pagina = lista.find((t) => t.type === 'page');
  if (!pagina) throw new Error('Nenhuma aba disponível no Chrome');
  return pagina.webSocketDebuggerUrl;
}

function criarClienteCDP(url) {
  const ws = new WebSocket(url);
  let proximoId = 0;
  const pendentes = new Map();

  const pronto = new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  ws.onmessage = (evento) => {
    const mensagem = JSON.parse(evento.data);
    if (mensagem.id && pendentes.has(mensagem.id)) {
      const { resolver, rejeitar } = pendentes.get(mensagem.id);
      pendentes.delete(mensagem.id);
      if (mensagem.error) rejeitar(new Error(JSON.stringify(mensagem.error)));
      else resolver(mensagem.result);
    }
  };

  const enviar = async (method, params = {}) => {
    await pronto;
    const id = (proximoId += 1);
    return new Promise((resolver, rejeitar) => {
      pendentes.set(id, { resolver, rejeitar });
      ws.send(JSON.stringify({ id, method, params }));
    });
  };

  const avaliar = async (expressao) => {
    const resultado = await enviar('Runtime.evaluate', {
      expression: expressao,
      returnByValue: true,
      awaitPromise: true,
    });
    if (resultado.exceptionDetails) {
      throw new Error(resultado.exceptionDetails.text || 'Erro ao avaliar expressão');
    }
    return resultado.result?.value;
  };

  return { enviar, avaliar, fechar: () => ws.close() };
}

async function principal() {
  await fs.mkdir(SAIDA, { recursive: true });
  const perfil = path.join(AQUI, 'chrome-profile-paleta');
  await fs.rm(perfil, { recursive: true, force: true });

  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--force-device-scale-factor=1',
      `--remote-debugging-port=${PORTA_CDP}`,
      `--user-data-dir=${perfil}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let cliente;
  try {
    await esperarDevTools();
    cliente = criarClienteCDP(await alvoDaPagina());
    await cliente.enviar('Page.enable');
    await cliente.enviar('Runtime.enable');

    const redimensionar = async (largura, altura) => {
      await cliente.enviar('Emulation.setDeviceMetricsOverride', {
        width: largura,
        height: altura,
        deviceScaleFactor: 1,
        mobile: largura < 600,
      });
      await dormir(200);
    };

    const capturar = async (caminho, nomeArquivo, largura, altura, rotulo) => {
      await redimensionar(largura, altura);
      const urlCompleta = `${URL_BASE}${caminho}`;
      await cliente.enviar('Page.navigate', { url: urlCompleta });

      // Espera carregar página
      for (let i = 0; i < 40; i += 1) {
        await dormir(100);
        const pronto = await cliente.avaliar(`document.readyState === 'complete'`);
        if (pronto) break;
      }
      // Espera eventuais spinners de autenticação/carregamento inicial terminarem
      for (let i = 0; i < 40; i += 1) {
        const temSpinner = await cliente.avaliar(`Boolean(document.querySelector('.animate-spin'))`);
        if (!temSpinner) break;
        await dormir(150);
      }
      await dormir(800); // aguarda hidratação do Next.js e renderização de estilos

      const { data } = await cliente.enviar('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: false,
      });

      const destino = path.join(SAIDA, nomeArquivo);
      await fs.writeFile(destino, Buffer.from(data, 'base64'));
      console.log(`✓ [${largura}x${altura}] ${nomeArquivo} — ${rotulo}`);
    };

    console.log('Capturando telas da nova paleta Arte em jogo...');

    // 1. Landing Page (Desktop e Mobile)
    await capturar('/', '01-landing-desktop.png', 1280, 800, 'Landing Page — Desktop');
    await capturar('/', '01-landing-mobile.png', 390, 844, 'Landing Page — Mobile');

    // 2. Diário de Classe (Desktop e Mobile)
    await capturar('/diario', '02-diario-desktop.png', 1280, 800, 'Diário de Classe — Desktop');
    await capturar('/diario', '02-diario-mobile.png', 390, 844, 'Diário de Classe — Mobile');

    // 3. Analytics Pedagógico (Desktop)
    await capturar('/analytics', '03-analytics-desktop.png', 1280, 800, 'Analytics Pedagógico — Desktop');

    // 4. Módulo de Redação (Desktop)
    await capturar('/redacao', '04-redacao-desktop.png', 1280, 800, 'Redação — Desktop');

    // 5. Portal do Aluno (Desktop e Mobile)
    await capturar('/aluno', '05-portal-aluno-desktop.png', 1280, 800, 'Portal do Aluno — Desktop');
    await capturar('/aluno', '05-portal-aluno-mobile.png', 390, 844, 'Portal do Aluno — Mobile');
    await capturar('/aluno/notas', '05-portal-aluno-notas-desktop.png', 1280, 800, 'Portal do Aluno Notas — Desktop');

    // 6. Atividades (Desktop)
    await capturar('/atividades', '06-atividades-desktop.png', 1280, 800, 'Atividades — Desktop');

    // 7. Adaptações Inclusivas PEI (Desktop)
    await capturar('/adaptacoes', '07-adaptacoes-desktop.png', 1280, 800, 'Adaptações PEI — Desktop');

    // 8. Calendário e Planejamento (Desktop)
    await capturar('/calendario', '08-calendario-desktop.png', 1280, 800, 'Calendário — Desktop');

    // 9. Revisão ENEM (Desktop e Mobile)
    await capturar('/revisao', '09-revisao-desktop.png', 1280, 800, 'Revisão ENEM Hub — Desktop');
    await capturar('/revisao', '09-revisao-mobile.png', 390, 844, 'Revisão ENEM Hub — Mobile');

    console.log('Todas as evidências visuais foram capturadas com sucesso!');
  } finally {
    if (cliente) cliente.fechar();
    chrome.kill('SIGKILL');
    await fs.rm(perfil, { recursive: true, force: true }).catch(() => {});
  }
}

principal().catch((err) => {
  console.error('Erro na captura:', err);
  process.exit(1);
});
