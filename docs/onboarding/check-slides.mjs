// Lists slides whose content does not fit on the slide, so the matching sections can be shortened or split.
// Needs Chrome or Edge. Set CHROME_PATH if it is not found automatically. Run "npm run build:slides" first.
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const candidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const executablePath = candidates.find(p => existsSync(p));
if (!executablePath) { console.error('No Chrome or Edge found. Set CHROME_PATH.'); process.exit(2); }

const dir = 'dist/slides';
const files = readdirSync(dir).filter(f => f.endsWith('.html')).sort();
const browser = await puppeteer.launch({ executablePath, headless: true });
let overflowing = 0;

for (const file of files) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto(pathToFileURL(resolve(dir, file)).href);
  const result = await page.evaluate(() => [...document.querySelectorAll('section')].map((s, i) => ({
    n: i + 1,
    title: (s.querySelector('h1, h2') || {}).textContent || '(no heading)',
    over: s.scrollHeight - s.clientHeight
  })));
  for (const r of result) if (r.over > 2) { overflowing++; console.log(`  ${file} slide ${r.n}: "${r.title}" overflows by ${r.over}px`); }
  await page.close();
}
await browser.close();
console.log(overflowing === 0 ? '  All slides fit.' : `\n  ${overflowing} slide(s) overflow. Shorten or split these sections in the Markdown file.`);
