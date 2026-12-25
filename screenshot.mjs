// node screenshot.mjs <url> [label] [width]
// Saves a full-page PNG to "temporary screenshots/screenshot-N[-label].png"
import { existsSync } from 'node:fs';
import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';

const [url = 'http://localhost:3000', label = '', width = '1440'] = process.argv.slice(2);
const executablePath = process.env.CHROME_PATH
  ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(executablePath)) throw new Error('Google Chrome not found. Set CHROME_PATH.');

const dir = join(import.meta.dirname, 'temporary screenshots');
await mkdir(dir, { recursive: true });
const used = (await readdir(dir)).map((f) => Number(f.match(/^screenshot-(\d+)/)?.[1] ?? 0));
const suffix = label ? `-${label.replace(/[^\w-]+/g, '-')}` : '';
const file = join(dir, `screenshot-${Math.max(0, ...used) + 1}${suffix}.png`);

const browser = await puppeteer.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: Number(width), height: Number(width) < 600 ? 844 : 900 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.evaluate(async () => {
    document.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
    await document.fonts.ready;
  });
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: file, fullPage: true });
  console.log(file);
} finally {
  await browser.close();
}
