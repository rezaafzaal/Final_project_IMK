// Drives the Tutorial through all 4 practice steps to completion, screenshotting
// each. Dev-only helper. Requires the dev server running (BASE_URL).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL || 'http://localhost:4319';
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../screenshots');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: 430, height: 920 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('PAGEERROR:', e.message));

const shot = async (name) => {
  await page.waitForTimeout(450);
  await page.screenshot({ path: resolve(OUT, `${name}.png`) });
  console.log('✓', name);
};

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForFunction(() => !!window.__ts, null, { timeout: 15000 });
await page.evaluate(() => window.__ts.ui.getState().go('tutorial'));
await page.waitForTimeout(400);

// --- Tahap 1: Navigasi ---
await shot('08-tutorial-navigasi');
{
  const a = page.getByRole('button', { name: /Tombol A/ });
  await a.focus();
  await a.press('Enter'); // keyboard activation = konfirmasi langsung
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Selanjutnya/ }).click();
  await page.waitForTimeout(400);
}

// --- Tahap 2: Dadu ---
await shot('09-tutorial-dadu');
{
  const dice = page.getByRole('button', { name: /Lingkaran dadu latihan/ });
  await dice.focus();
  await dice.press('Enter'); // melempar dadu
  await page.waitForTimeout(1600); // tunggu animasi spin + tandai selesai
  await shot('10-tutorial-dadu-hasil');
  await page.getByRole('button', { name: /Selanjutnya/ }).click();
  await page.waitForTimeout(400);
}

// --- Tahap 3: Scan ---
await shot('11-tutorial-scan');
{
  const hint = await page.getByText('Geser ke atas di sini').boundingBox();
  if (hint) {
    const cx = hint.x + hint.width / 2;
    const cy = hint.y + hint.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 130, { steps: 10 }); // swipe up
    await page.mouse.up();
    await page.waitForTimeout(500);
  }
  await shot('12-tutorial-scan-terbuka');
  await page.getByRole('button', { name: /Selanjutnya/ }).click();
  await page.waitForTimeout(400);
}

// --- Tahap 4: Kuis ---
await shot('13-tutorial-kuis');
{
  const optB = page.getByRole('button', { name: 'Pilihan B, 5' });
  await optB.focus();
  await optB.press('Enter'); // jawab benar (5)
  await page.waitForTimeout(500);
  await shot('14-tutorial-selesai'); // success banner + "Mulai Bermain!"
}

await browser.close();
console.log('Tutorial screenshots in', OUT);
