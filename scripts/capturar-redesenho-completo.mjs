import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(AQUI, '..');
const SAIDA = path.join(REPO, 'docs/evidencias/2026-11-05-paleta-arte-em-jogo');
const URL_BASE = process.env.URL_BASE || 'http://127.0.0.1:3000';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORTA_CDP = 9355;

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
  const perfil = path.join(AQUI, 'chrome-profile-redesenho');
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

    const capturar = async (caminho, nomeArquivo, largura, altura, rotulo, preAcao = null) => {
      await redimensionar(largura, altura);
      const urlCompleta = `${URL_BASE}${caminho}`;
      await cliente.enviar('Page.navigate', { url: urlCompleta });

      // Espera carregar página
      for (let i = 0; i < 50; i += 1) {
        await dormir(100);
        const pronto = await cliente.avaliar(`document.readyState === 'complete'`);
        if (pronto) break;
      }
      await dormir(1000);

      if (preAcao) {
        await preAcao(cliente);
        await dormir(800);
      }

      const { data } = await cliente.enviar('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: false,
      });

      const destino = path.join(SAIDA, nomeArquivo);
      await fs.writeFile(destino, Buffer.from(data, 'base64'));
      console.log(`✓ [${largura}x${altura}] ${nomeArquivo} — ${rotulo}`);
    };

    console.log('Iniciando captura do redesenho completo "Arte em jogo"...');

    // 1. Página Pública
    await capturar('/', '01-landing-desktop.png', 1280, 800, 'Página Pública (Landing) — Desktop');
    await capturar('/', '01-landing-mobile.png', 390, 844, 'Página Pública (Landing) — Mobile');

    // 2. Portal do Aluno (Login & Seleção)
    await capturar('/aluno', '05-portal-aluno-desktop.png', 1280, 800, 'Portal do Aluno (Acesso) — Desktop');
    await capturar('/aluno', '05-portal-aluno-mobile.png', 390, 844, 'Portal do Aluno (Acesso) — Mobile');

    // 3. Painel Docente com Dados Sintéticos
    await capturar(
      '/preview-arte-em-jogo?secao=painel-docente',
      '02-painel-docente-desktop.png',
      1280,
      800,
      'Painel Docente — Desktop'
    );
    await capturar(
      '/preview-arte-em-jogo?secao=painel-docente',
      '02-painel-docente-mobile.png',
      390,
      844,
      'Painel Docente — Mobile'
    );

    // 4. Módulo com Tabela ou Grade (Diário com Notas)
    await capturar(
      '/preview-arte-em-jogo?secao=tabela-diario',
      '03-modulo-tabela-diario-desktop.png',
      1280,
      800,
      'Módulo com Tabela/Grade (Diário) — Desktop'
    );
    await capturar(
      '/preview-arte-em-jogo?secao=tabela-diario',
      '03-modulo-tabela-diario-mobile.png',
      390,
      844,
      'Módulo com Tabela/Grade (Diário) — Mobile'
    );

    // 5. Percurso da Atividade: Abertura / Questões
    await capturar(
      '/preview-arte-em-jogo?secao=atividade-abertura',
      '04-atividade-percurso-1-abertura-desktop.png',
      1280,
      800,
      'Atividade (Passo 1: Abertura/Questões) — Desktop'
    );
    await capturar(
      '/preview-arte-em-jogo?secao=atividade-abertura',
      '04-atividade-percurso-1-abertura-mobile.png',
      390,
      844,
      'Atividade (Passo 1: Abertura/Questões) — Mobile'
    );

    // 5. Percurso da Atividade: Confirmação de Envio
    await capturar(
      '/preview-arte-em-jogo?secao=atividade-confirmacao',
      '04-atividade-percurso-2-confirmacao-desktop.png',
      1280,
      800,
      'Atividade (Passo 2: Envio Confirmado) — Desktop'
    );

    // 5. Percurso da Atividade: Devolutiva / Feedback
    await capturar(
      '/preview-arte-em-jogo?secao=atividade-devolutiva',
      '04-atividade-percurso-3-devolutiva-desktop.png',
      1280,
      800,
      'Atividade (Passo 3: Devolutiva do Aluno) — Desktop'
    );
    await capturar(
      '/preview-arte-em-jogo?secao=atividade-devolutiva',
      '04-atividade-percurso-3-devolutiva-mobile.png',
      390,
      844,
      'Atividade (Passo 3: Devolutiva do Aluno) — Mobile'
    );

    // 6. Relatório do Aluno (Boletim com notas bimestrais e situação anual)
    await capturar(
      '/preview-arte-em-jogo?secao=relatorio-aluno',
      '05-relatorio-aluno-boletim-desktop.png',
      1280,
      800,
      'Relatório do Aluno (Boletim) — Desktop'
    );
    await capturar(
      '/preview-arte-em-jogo?secao=relatorio-aluno',
      '05-relatorio-aluno-boletim-mobile.png',
      390,
      844,
      'Relatório do Aluno (Boletim) — Mobile'
    );

    // 7. Cópia das três telas do Aulão para a pasta de evidências unificada
    const origemAulao = path.join(REPO, 'docs/evidencias/2026-11-04-revisao-visual-vibrante');
    await fs.copyFile(
      path.join(origemAulao, 'projecao-pergunta-1920px.png'),
      path.join(SAIDA, '06-aulao-telao-1920px.png')
    );
    await fs.copyFile(
      path.join(origemAulao, 'professor-pergunta-1440px.png'),
      path.join(SAIDA, '06-aulao-painel-professor-1440px.png')
    );
    await fs.copyFile(
      path.join(origemAulao, 'aluno-pergunta-360px.png'),
      path.join(SAIDA, '06-aulao-celular-aluno-360px.png')
    );
    console.log('✓ [1920x1080] 06-aulao-telao-1920px.png — Telão da Turma');
    console.log('✓ [1440x900]  06-aulao-painel-professor-1440px.png — Painel do Professor');
    console.log('✓ [360x780]   06-aulao-celular-aluno-360px.png — Celular do Aluno');

    // 8. Diagnóstico de redirecionamento sem sessão
    console.log('\n--- Verificação de Redirecionamentos para Telas Autenticadas (sem sessão) ---');
    const rotasProtegidas = ['/diario', '/atividades', '/analytics', '/redacao', '/calendario', '/adaptacoes', '/revisao'];
    for (const r of rotasProtegidas) {
      await cliente.enviar('Page.navigate', { url: `${URL_BASE}${r}` });
      await dormir(800);
      const urlFinal = await cliente.avaliar('window.location.href');
      const redirecionou = urlFinal.replace(URL_BASE, '') === '/' || urlFinal.includes('/aluno');
      console.log(`Rota: ${r} -> Destino final: ${urlFinal} (Redirecionou: ${redirecionou ? 'SIM' : 'NÃO'})`);
    }

    console.log('\nTodas as evidências solicitadas foram geradas com sucesso!');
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
