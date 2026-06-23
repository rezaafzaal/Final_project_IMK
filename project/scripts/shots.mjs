// Drives the running dev server with Playwright (system Edge/Chrome) and writes
// one screenshot per screen into ./screenshots. Dev-only helper.
// Tutorial screens (08–14) are captured by scripts/shots-tutorial.mjs.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL || 'http://localhost:4319';
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../screenshots');
mkdirSync(OUT, { recursive: true });

const channel = process.env.PW_CHANNEL || 'msedge';
const browser = await chromium.launch({ channel, headless: true });
const ctx = await browser.newContext({
  viewport: { width: 430, height: 920 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('PAGEERROR:', e.message));

const shot = async (name) => {
  await page.waitForTimeout(450);
  await page.screenshot({ path: resolve(OUT, `${name}.png`) });
  console.log('✓', name);
};
const go = (screen) => page.evaluate((s) => window.__ts.ui.getState().go(s), screen);

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForFunction(() => !!window.__ts, null, { timeout: 15000 });
await page.waitForSelector('text=Tangga Suara');

// 01 — Home
await shot('01-home');

// 02–04 — Setup (3 langkah)
await go('setup');
await shot('02-setup-step1');
await page.getByRole('button', { name: 'Lanjut' }).click();
await page.getByRole('button', { name: /Pengetahuan Umum/ }).click();
await page.getByRole('button', { name: /Matematika/ }).click();
await shot('03-setup-step2');
await page.getByRole('button', { name: 'Lanjut' }).click();
await page.getByRole('button', { name: /Sedang/ }).click();
await shot('04-setup-step3');

// 05 — Gameplay
await page.evaluate(() => window.__ts.seedGame());
await go('gameplay');
await shot('05-gameplay');

// 06 — Scan Mode (overlay)
await page.evaluate(() => window.__ts.openScan());
await shot('06-scanmode');
await page.evaluate(() => window.__ts.game.getState().closeScan());
await page.waitForTimeout(300);

// 07 — Kuis (overlay)
await page.evaluate(() => window.__ts.openQuiz());
await shot('07-kuis');

// (08–14 Tutorial → scripts/shots-tutorial.mjs)

// 15–17 — Mode Guru (PIN → dashboard → form)
await go('modeGuru');
await shot('15-modeguru-pin');
for (const d of ['1', '2', '3', '4']) {
  await page.getByRole('button', { name: `Angka ${d}` }).click();
}
await page.waitForTimeout(500);
await shot('16-modeguru-dashboard');
try {
  await page.getByRole('button', { name: /Tambah Soal/ }).click();
  await shot('17-modeguru-form');
  await page.getByRole('button', { name: 'Tutup' }).click();
} catch (e) {
  console.error('form open failed:', e.message);
}

// 18 — Skor Akhir
await page.evaluate(() => window.__ts.seedFinished());
await shot('18-skorakhir');

// 19 — Pengaturan
await go('settings');
await shot('19-settings');

await browser.close();
console.log('Screenshots in', OUT);
