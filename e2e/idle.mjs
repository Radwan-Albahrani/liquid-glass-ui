// A page left alone does no work, however much glass it has: over 3 s with nothing changing, no rAF callbacks and
// (in Chromium) next to no main-thread time, on the production build, as an iPhone (Safari's user agent, so Glisse's
// WebKit paths run, and a 4x slowed CPU) and on a desktop, and in WebKit itself. Then a scroll wakes the glass, and
// it goes back to sleep. bun run build:site, then node e2e/idle.mjs [base-url]
import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';

let [, , base] = process.argv;
let server = null;
if (!base) {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4396', '--strictPort'], {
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

const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA };
const desktop = { viewport: { width: 1440, height: 900 } };
// rAF callbacks per second and main-thread ms per second allowed at rest
const RAF = 1;
const BUSY = 25;

const pages = [
  ['demo', 'demo.html?theme=light'],
  ['demo dark agents', 'demo.html?theme=dark&section=agents'],
  ['harness glass', 'harness.html?c=glass'],
  ['harness tab-bar', 'harness.html?c=tab-bar'],
  ['harness search-dock', 'harness.html?c=search-dock'],
];
const runs = [
  ['chromium phone', chromium, phone],
  ['chromium desktop', chromium, desktop],
  ['webkit phone', webkit, { viewport: phone.viewport, deviceScaleFactor: 2 }],
];

let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, detail === undefined ? '' : JSON.stringify(detail));
};

const counting = () => {
  const raf = window.requestAnimationFrame.bind(window);
  window.__frames = 0;
  window.requestAnimationFrame = (callback) =>
    raf((t) => {
      window.__frames++;
      callback(t);
    });
  // when a first press or lift was last drawn ahead on a copy (Glisse's understudy)
  window.__readied = 0;
  const readying = (nodes) => [...nodes].some((node) => node.nodeType === 1 && node.hasAttribute('data-glisse-understudy'));
  new MutationObserver((records) => {
    if (records.some((record) => readying(record.addedNodes) || readying(record.removedNodes)))
      window.__readied = performance.now();
  }).observe(document, { childList: true, subtree: true });
};

for (const [run, engine, options] of runs) {
  const browser = await engine.launch();
  for (const [label, path] of pages) {
    const context = await browser.newContext(options);
    await context.addInitScript(counting);
    const page = await context.newPage();
    const cdp = engine === chromium ? await context.newCDPSession(page) : null;
    await cdp?.send('Performance.enable');
    await page.goto(base + path, { waitUntil: 'load' });
    // past the first presses and lifts the page readies while idle: software-drawn WebKit takes seconds over each
    await page.waitForTimeout(6000);
    await page.waitForFunction(
      () => !document.querySelector('[data-glisse-understudy]') && performance.now() - window.__readied > 1500,
      null,
      { timeout: 60000, polling: 250 },
    );
    if (cdp && options === phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const busy = async () =>
      cdp ? (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value * 1000 : 0;
    const rest = async () => {
      const frames = await page.evaluate(() => window.__frames);
      const task = await busy();
      await page.waitForTimeout(3000);
      return {
        raf: ((await page.evaluate(() => window.__frames)) - frames) / 3,
        busy: Math.round(((await busy()) - task) / 3),
      };
    };
    const first = await rest();
    check(first.raf <= RAF && first.busy <= BUSY, `${run} ${label}: idle`, first);
    // a scroll wakes it; left alone again, it sleeps
    const woke = await page.evaluate(
      () =>
        new Promise((done) => {
          const was = window.__frames;
          scrollBy(0, 120);
          setTimeout(() => done(window.__frames - was), 300);
        }),
    );
    // the frames it woke for end four frames on, which in software-drawn WebKit can take past a second, and controls
    // the scroll brought near ready their first press: waited out, as at the start, then until a second has no frame
    await page.waitForTimeout(1500);
    await page.waitForFunction(
      () => !document.querySelector('[data-glisse-understudy]') && performance.now() - window.__readied > 1500,
      null,
      { timeout: 60000, polling: 250 },
    );
    await page.evaluate(
      () =>
        new Promise((done) => {
          const deadline = performance.now() + 10000;
          let was = window.__frames;
          const look = () => {
            if (window.__frames === was || performance.now() > deadline) return done();
            was = window.__frames;
            setTimeout(look, 1000);
          };
          setTimeout(look, 500);
        }),
    );
    const again = await rest();
    check(again.raf <= RAF && again.busy <= BUSY, `${run} ${label}: idle after a scroll (${woke} frames awake)`, again);
    await context.close();
  }
  await browser.close();
}
server?.kill();
console.log(failures ? `${failures} failed` : 'all passed');
process.exit(failures ? 1 : 0);
