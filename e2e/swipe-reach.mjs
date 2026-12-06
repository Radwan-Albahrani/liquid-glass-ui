// A swipe row's actions for a mouse and a key sit over the row's end, out of sight until wanted: a hover shows them,
// unless the row asks for none (`hover={false}`, a row with its own controls), a key's focus shows them, and a click on
// one leaves them hidden once the mouse has gone, instead of keeping them over the row through its focus.
// bun run build:site, then node e2e/swipe-reach.mjs [base-url]. Without a base URL it serves dist itself.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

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
      const url = out.match(/http:\/\/localhost:\d+\/\S*/);
      if (url) resolve(url[0]);
    });
    server.on('exit', (code) => reject(new Error(`vite preview exited (${code})`)));
  });
}
base = base.replace(/\/?$/, '/');

let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, detail === undefined ? '' : JSON.stringify(detail));
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${base}harness.html?c=settings&theme=dark`);
const reach = (name) => page.getByRole('group', { name: 'Actions' }).filter({ has: page.getByRole('button', { name }) });
await reach('Later').waitFor({ state: 'attached' });
const shown = (name) => reach(name).evaluate((el) => getComputedStyle(el).clipPath === 'none');
const rowOf = (title) => page.getByRole('listitem').filter({ hasText: title });

check(!(await shown('Later')) && !(await shown('Pause')), 'at rest no action shows');
await rowOf('Quiet hours').hover();
check(await shown('Later'), 'a hover shows a row’s actions');
await rowOf('Backups').hover();
check(!(await shown('Pause')), 'a hover leaves a row with its own controls as it is');
await rowOf('Quiet hours').hover();
await reach('Later').getByRole('button', { name: 'Later' }).click();
await page.mouse.move(5, 5);
check(!(await shown('Later')), 'a clicked action hides once the mouse has gone');
await page.keyboard.press('Shift+Tab');
await page.keyboard.press('Tab');
check(await shown('Later'), 'a key’s focus shows the actions');
for (let i = 0; i < 6 && !(await page.evaluate(() => document.activeElement?.textContent === 'Pause')); i++)
  await page.keyboard.press('Tab');
check(await shown('Pause'), 'a key reaches a row with its own controls too');

await browser.close();
server?.kill();
if (failures) {
  console.log(`${failures} failed`);
  process.exit(1);
}
