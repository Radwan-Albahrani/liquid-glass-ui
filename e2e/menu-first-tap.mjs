// A chip's menu sits on its chip, and a tap on one of its items chooses it, while the page's first press is still
// bringing Glisse in. That press has the chip rehearse its first lift on a copy of itself laid inside it, and the copy
// took the chip's CSS anchor name with the rest of its inline style: the menu, anchored by that name, followed the copy,
// and when the next press took the copy away the menu jumped back between that press and its release, so the tap's
// release landed on the row underneath and the item was never chosen. Here the copy is moved off the chip as it comes,
// and the menu must stay on the chip. Each run is a fresh page on a 4x slower CPU, in Chromium, with a mouse and a finger.
// bun run build:site, then node e2e/menu-first-tap.mjs [base-url] [runs]. Without a base URL it serves dist itself.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const PORT = 4398;
let [, , base, runs = '10'] = process.argv;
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

const devices = [
  ['desktop', { viewport: { width: 1440, height: 900 } }],
  ['phone', { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
];

let failures = 0;
const browser = await chromium.launch();
for (const [name, options] of devices) {
  const context = await browser.newContext(options);
  let lost = 0;
  for (let run = 0; run < Number(runs); run++) {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    // the chip's rehearsal copy is moved 300px down as it comes, and where the menu then stands against the chip is noted
    await page.addInitScript(() => {
      const w = window;
      new MutationObserver((records) => {
        for (const record of records)
          for (const copy of record.addedNodes) {
            if (!(copy instanceof HTMLElement) || !copy.hasAttribute('data-glisse-understudy')) continue;
            const chip = copy.parentElement;
            const menu = document.querySelector('[role="menu"]');
            if (!menu || !chip?.getAttribute('aria-label')?.startsWith('Needs you')) continue;
            copy.style.marginTop = '300px';
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                if (copy.isConnected)
                  w.__offset = Math.round(menu.getBoundingClientRect().top - chip.getBoundingClientRect().top);
              }),
            );
          }
      }).observe(document, { subtree: true, childList: true });
    });
    await page.goto(`${base}harness.html?c=chip-menu&theme=dark`);
    const chip = page.getByRole('button', { name: 'Needs you: Show' });
    await chip.waitFor();
    // the page's first press: Glisse comes in, and the chip rehearses as its menu morphs out of it
    if (name === 'phone') await chip.tap();
    else await chip.click();
    const offset = await page
      .waitForFunction(() => window.__offset !== undefined, null, { timeout: 5000 })
      .then(() => page.evaluate(() => window.__offset))
      .then(
        (px) => px,
        () => null,
      );
    const item = page.getByRole('menuitemradio', { name: 'Always hide', exact: true });
    if (name === 'phone') await item.tap();
    else await item.click();
    const chosen = await page
      .getByRole('button', { name: 'Needs you: Always hide' })
      .waitFor({ timeout: 3000 })
      .then(
        () => true,
        () => false,
      );
    // the menu morphs out of its chip, so it stands where the chip stands (offset 0); null when the chip never rehearsed
    if (offset !== 0 || !chosen) {
      lost++;
      const where = offset === null ? 'chip never rehearsed while its menu was open' : `menu ${offset}px off its chip`;
      console.log(`FAIL ${name} run ${run + 1}: ${where}, item chosen ${chosen}`);
    }
    // opened again while it morphs back, the menu comes back out and is marked settled only once that has finished,
    // unmarked as it starts to close, and opened again mid-way back once more, it settles again
    if (chosen && run === 0) {
      const again = page.getByRole('button', { name: 'Needs you: Always hide' });
      const open = () => (name === 'phone' ? again.tap() : again.click());
      const settles = () =>
        page
          .locator('[role="menu"][data-settled]')
          .waitFor({ timeout: 5000 })
          .then(
            () => true,
            () => false,
          );
      await open();
      const menu = page.locator('[role="menu"]');
      const early = await menu.evaluate((el) => el.hasAttribute('data-settled'));
      const first = await settles();
      const still = await menu.evaluate(
        (el) =>
          new Promise((resolve) => {
            const top = el.getBoundingClientRect().top;
            requestAnimationFrame(() =>
              resolve(el.firstElementChild.style.cssText === '' && el.getBoundingClientRect().top === top),
            );
          }),
      );
      await page.keyboard.press('Escape');
      const kept = await menu.evaluate((el) => el.hasAttribute('data-settled')).catch(() => false);
      await open();
      const back = await settles();
      if (early || !first || !still || kept || !back) {
        failures++;
        console.log(
          `FAIL ${name}: settled early ${early}, settled ${first}, still once settled ${still}, kept while closing ${kept}, settled when opened mid-way back ${back}`,
        );
      }
    }
    await page.close();
  }
  failures += lost;
  console.log(
    `${lost ? 'FAIL' : 'ok  '} ${name}: ${Number(runs) - lost} of ${runs} menus stayed on their chip and chose the item`,
  );
  await context.close();
}
await browser.close();
server?.kill();

console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
