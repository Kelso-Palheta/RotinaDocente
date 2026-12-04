import React from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import SlideVisual from '@/components/apresentacoes/SlideVisual';
import PlayerSlides from '@/components/apresentacoes/PlayerSlides';

vi.mock('framer-motion', async () => ({
  ...await vi.importActual('framer-motion'), useReducedMotion: () => true,
}));

// Opt-in browser geometry: supply an existing Playwright module; no dependency installation.
const browserModule = process.env.ROTINA_SLIDES_BROWSER_MODULE;
const require = createRequire(path.join(process.cwd(), 'package.json'));
const curto = { id: 'curto', layout: 'conteudo', titulo: 'Arte urbana', pontos: ['A cidade como espaço de expressão.'], midia: {} };
const denso = { ...curto, id: 'denso', titulo: 'Leitura e interpretação da cidade', pontos: Array.from({ length: 5 }, (_, i) => `${i + 1}. ${'Observe a paisagem urbana e relacione seus elementos aos contextos históricos, culturais e sociais da comunidade. '.repeat(10)}`) };
let browser, css;
const metrics = [];

describe.skipIf(!browserModule)('S-R6 — geometria real do palco compartilhado', () => {
  beforeAll(async () => {
    const { chromium } = require(browserModule);
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const postcss = require('postcss');
    const tailwind = require('@tailwindcss/postcss');
    css = (await postcss([tailwind({ base: process.cwd() })]).process('@import "tailwindcss";', { from: path.join(process.cwd(), 'src/app/globals.css') })).css;
  }, 30_000);
  afterAll(async () => { await browser?.close(); cleanup(); });

  it('enquadra conteúdo curto em16:9 no desktop e mantém conteúdo longo/móvel acessível inclusive no player e tela cheia', async () => {
    const output = process.env.ROTINA_SLIDES_EVIDENCIAS;
    if (output) await mkdir(output, { recursive: true });
    for (const width of [390, 768, 1280, 1440]) {
      for (const player of [false, true]) {
        for (const longo of [false, true]) {
          cleanup();
          const slide = longo ? denso : curto;
          const { container } = render(player
            ? <PlayerSlides projeto={{ id: 'projeto', temaVisual: 'vibrante', slides: [slide] }} onFechar={() => {}} />
            : <SlideVisual slide={slide} />);
          const page = await browser.newPage({ viewport: { width, height: 900 } });
          const html = `<style>${css}</style><main style="padding:24px">${container.innerHTML}</main>`;
          await page.route('http://localhost:48387/**', route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
          await page.goto('http://localhost:48387/');
          const read = () => page.evaluate(() => {
            const a = document.querySelector('article'); const r = a.getBoundingClientRect();
            return { width: r.width, height: r.height, ratio: r.width / r.height, scrollHeight: a.scrollHeight, clientHeight: a.clientHeight, docWidth: document.documentElement.scrollWidth, viewport: innerWidth, text: a.textContent };
          });
          const m = await read(); metrics.push({ viewportWidth: width, player, longo, ...m });
          expect(m.docWidth).toBeLessThanOrEqual(width);
          expect(m.scrollHeight).toBeLessThanOrEqual(m.clientHeight + 1);
          if (width >= 768 && !longo) expect(Math.abs(m.ratio - 16 / 9)).toBeLessThan(0.01);
          if (longo) {
            expect(m.text).toContain(denso.pontos[0]);
            if (!player) expect(m.height).toBeGreaterThan(m.width * 9 / 16);
          }
          if (output) await page.screenshot({ path: path.join(output, `${width}-${player ? 'player' : 'preview'}-${longo ? 'longo' : 'curto'}.png`), fullPage: true });
          if (player && width === 1440 && !longo) {
            // Static captured markup: native API measures fullscreen when the host permits it.
            await page.getByRole('button', { name: 'Tela cheia', exact: true }).evaluate(button => {
              button.addEventListener('click', () => button.closest('section').requestFullscreen().catch(error => {
                window.fullscreenDeniedForGeometry = error.message;
              }));
            });
            await page.getByRole('button', { name: 'Tela cheia', exact: true }).click();
            await page.waitForFunction(() => Boolean(document.fullscreenElement || window.fullscreenDeniedForGeometry));
            const status = await page.evaluate(() => ({ active: Boolean(document.fullscreenElement), denied: window.fullscreenDeniedForGeometry || null }));
            expect(status.active).toBe(true);
            const full = await read(); metrics.push({ viewportWidth: width, player, longo, fullscreen: status.active, fullscreenDenied: status.denied, ...full });
            expect(Math.abs(full.ratio - 16 / 9)).toBeLessThan(0.01);
            expect(full.scrollHeight).toBeLessThanOrEqual(full.clientHeight + 1);
          }
          await page.close();
        }
      }
    }
    if (output) await writeFile(path.join(output, 'viewport-metricas.json'), JSON.stringify(metrics, null, 2));
  }, 60_000);
});
