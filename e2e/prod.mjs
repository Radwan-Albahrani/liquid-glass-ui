// Checks on the production build, which the dev server can't stand in for (a bundler tree-shook Glisse's stylesheet
// out of v0.2.0, and the press's hidden first-press copies were laid over the wrong box). For the catalogue, the
// demo and every harness entry, on a phone (iPhone Safari's user agent, so Glisse's WebKit paths run) and a desktop:
// no console errors; Glisse's stylesheet is in; while the page readies its first presses and lifts, each hidden copy
// lies exactly over its control; the labels the lens and the tint draw stay hidden or clipped outside a hold.
// bun run build:site, then node e2e/prod.mjs [base-url]. Without a base URL it serves dist with vite preview itself.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PORT = 4399;
let [, , base] = process.argv;
let server = null;
if (!base) {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  base = await new Promise((resolve, reject) => {
    let out = '';
    server.stdout.on('data', (chunk) => {
      out += String(chunk).replace(/\x1b\[[\d;]*m/g, '');
      // vite prints the URL it serves on, base path included
      const url = out.match(/http:\/\/localhost:\d+\/\S*/);
      if (url) resolve(url[0]);
    });
    server.on('exit', (code) => reject(new Error(`vite preview exited (${code})`)));
  });
}
base = base.replace(/\/?$/, '/');

// every catalogue entry, read from its source so a new one is checked too
const ids = [
  ...readFileSync(new URL('../src/showcase/catalogue.tsx', import.meta.url), 'utf8').matchAll(/\bid: '([\w-]+)'/g),
].map((m) => m[1]);
const pages = [
  ['catalogue', 'index.html', 4000],
  ['demo', 'demo.html?theme=light', 4000],
  ['demo dark', 'demo.html?theme=dark&section=system', 4000],
  ...ids.map((id) => [`harness ${id}`, `harness.html?c=${id}`, 2500]),
];
const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';
const devices = [
  ['phone', { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS_UA }],
  ['desktop', { viewport: { width: 1440, height: 900 } }],
];

let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  if (!ok) console.log(`FAIL ${label}`, detail === undefined ? '' : JSON.stringify(detail));
  return ok;
};

// what's wrong on the page right now: hidden copies off their control, lens labels showing outside a hold
const inspect = () => {
  const wrong = [];
  const name = (el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 24)}"`;
  // a first press or lift drawn ahead on a copy (Glisse's understudy): inert, aria-hidden, all but transparent
  for (const copy of document.querySelectorAll('[inert][aria-hidden="true"]')) {
    if (!copy.style.opacity || Number(copy.style.opacity) >= 0.05) continue;
    const control = copy.parentElement;
    if (
      copy.offsetParent !== control ||
      Math.abs(copy.offsetWidth - control.offsetWidth) > 2 ||
      Math.abs(copy.offsetHeight - control.offsetHeight) > 2
    )
      wrong.push(
        `copy of ${name(control)} isn't over it (${copy.offsetWidth}x${copy.offsetHeight} at ${copy.offsetLeft},${copy.offsetTop} in ${copy.offsetParent?.tagName} vs ${control.offsetWidth}x${control.offsetHeight})`,
      );
  }
  for (const bar of document.querySelectorAll('.lg-segmented, .lg-tab-bar')) {
    if (bar.closest('[inert]')) continue;
    const lensing = bar.hasAttribute('data-lensing');
    const lensed = bar.querySelector(':scope > .lg-tab-lensed');
    if (lensed && !lensing && getComputedStyle(lensed).visibility !== 'hidden')
      wrong.push(`the lens's labels show on ${name(bar)}`);
    const tint = bar.querySelector(':scope > .lg-tab-tint');
    if (tint && getComputedStyle(tint).overflow !== 'hidden') wrong.push(`the tint's labels aren't clipped on ${name(bar)}`);
  }
  return wrong;
};

const browser = await chromium.launch();
for (const [device, options] of devices) {
  for (const [label, path, watch] of pages) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(base + path, { waitUntil: 'load' });
    const where = `${device} ${label}`;
    const styled = await page.evaluate(() =>
      [...document.styleSheets].some((sheet) => {
        try {
          return [...sheet.cssRules].some((rule) => rule.cssText.startsWith('.lg-tab-lensed'));
        } catch {
          return false;
        }
      }),
    );
    check(styled, `${where}: Glisse's stylesheet is missing`);
    // watched through the page's idle time, where the copies come and go
    const wrong = new Set();
    let copies = 0;
    for (const end = Date.now() + watch; Date.now() < end;) {
      for (const w of await page.evaluate(inspect)) wrong.add(w);
      copies = Math.max(copies, await page.evaluate(() => document.querySelectorAll('[inert][aria-hidden="true"]').length));
      await page.waitForTimeout(40);
    }
    for (const w of wrong) check(false, `${where}: ${w}`);
    check(!errors.length, `${where}: console errors`, errors.slice(0, 3));
    if (!wrong.size && styled && !errors.length) console.log(`ok   ${where} (${copies ? 'copies seen' : 'no copies seen'})`);
    await context.close();
  }
}
await browser.close();
server?.kill();

console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
