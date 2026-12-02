// Frame rates and main-thread time on the production build, as a phone sees them: Chromium with iPhone Safari's
// user agent and touch (so Glisse takes its WebKit paths) and a 4x slowed CPU, or WebKit itself for relative checks.
// Per scenario: idle (main-thread ms and rAF callbacks per second, the page left alone), scroll, switching a list or
// tab panel, menus, a select and a popover opening and closing, a sheet. Prints a table; measures, and fails only
// when a select on Chromium's phone profile moves under 55 fps or takes over 250 ms to settle, either way.
// bun run build:site, then node e2e/perf.mjs [chromium|webkit] [flat] [base-url]; PERF_ONLY=select runs only the
// scenarios whose name holds it.
// `flat` turns refraction off (data-glisse-refraction="off"): frost only, the "solid on phones" fallback.
import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';

const [, , engine = 'chromium', variant = '', given] = process.argv;
const flat = variant === 'flat';
let base = given;
let server = null;
if (!base) {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4398', '--strictPort'], {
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

// counts the page's rAF callbacks and their time; a frame counter of its own, uncounted
const instrument = (flatten) => {
  const raf = window.requestAnimationFrame.bind(window);
  const perf = (window.__perf = { raf: 0, rafMs: 0 });
  window.requestAnimationFrame = (callback) =>
    raf((t) => {
      const start = performance.now();
      perf.raf++;
      try {
        callback(t);
      } finally {
        perf.rafMs += performance.now() - start;
      }
    });
  // a popup opening or closing, timed on uncounted frames: `lag`, from the press (or key) to the first frame its
  // motion runs; `ms`, from then until nothing animates in it (opening) or it is gone (closing); and the frame rate
  // and the longest frame while it moves
  const popups = ['menu', 'select', 'popover', 'tooltip'].map((p) => `[data-slot="${p}-content"]`).join(', ');
  window.__popup = (closing) => {
    let t0 = null;
    const made = performance.now();
    const start = () => (t0 ??= performance.now());
    for (const type of ['pointerdown', 'mousedown', 'keydown', 'click'])
      document.addEventListener(type, start, { capture: true, once: true });
    return new Promise((resolve) => {
      let shown = null;
      const frames = [];
      const done = (end) => {
        frames.push(end);
        let worst = 0;
        for (let i = 1; i < frames.length; i++) worst = Math.max(worst, frames[i] - frames[i - 1]);
        const span = end - frames[0];
        resolve({ lag: frames[0] - t0, ms: span, fps: span > 0 ? ((frames.length - 1) * 1000) / span : 0, worst });
      };
      const tick = (t) => {
        if (performance.now() - (t0 ?? made) > 2000) return resolve({ lag: NaN, ms: NaN, fps: 0, worst: NaN });
        if (t0 !== null) {
          const popup = [...document.querySelectorAll(popups)].find((p) => p.matches('[data-open], [data-ending-style]'));
          if (closing && !popup && frames.length) return done(t);
          if (popup) {
            // a popup can be swapped for a fresh element as it opens: follow the one on screen
            if (shown !== popup) frames.length = 0;
            shown = popup;
            const moving = popup.getAnimations({ subtree: true }).some((a) => a.playState === 'running');
            if (!closing && !moving && frames.length) return done(t);
            if (moving || frames.length) frames.push(t);
          }
        }
        raf(tick);
      };
      raf(tick);
    });
  };
  let frames = null;
  window.__fps = {
    start(scroll = 0) {
      const mine = (frames = []);
      let down = true;
      const next = (t) => {
        if (frames !== mine) return;
        frames.push(t);
        if (scroll) {
          const max = document.documentElement.scrollHeight - innerHeight;
          if (scrollY >= max - 1) down = false;
          if (scrollY <= 0) down = true;
          scrollBy(0, down ? scroll : -scroll);
        }
        raf(next);
      };
      raf(next);
    },
    stop() {
      const got = frames ?? [];
      frames = null;
      let worst = 0;
      for (let i = 1; i < got.length; i++) worst = Math.max(worst, got[i] - got[i - 1]);
      const ms = got.length > 1 ? got.at(-1) - got[0] : 0;
      return { fps: ms ? ((got.length - 1) * 1000) / ms : 0, worst };
    },
  };
  // the root element isn't there yet when this runs: set once the page has been parsed, before its scripts run
  if (flatten)
    document.addEventListener('readystatechange', () => document.documentElement.setAttribute('data-glisse-refraction', 'off'), {
      once: true,
    });
};

const browser = await (engine === 'webkit' ? webkit : chromium).launch();

async function open(path) {
  const context = await browser.newContext(phone);
  await context.addInitScript(instrument, flat);
  const page = await context.newPage();
  let cdp = null;
  if (engine === 'chromium') {
    cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
  }
  await page.goto(base + path, { waitUntil: 'load' }); // past the first presses and lifts the page readies while idle
  await page.waitForTimeout(6000);
  if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.waitForTimeout(500);
  return { page, cdp, context };
}

const busy = async (cdp) => {
  if (!cdp) return 0;
  const { metrics } = await cdp.send('Performance.getMetrics');
  return metrics.find((m) => m.name === 'TaskDuration').value * 1000;
};

// what a stretch of time cost the main thread, and the frames it showed while `act` ran
async function during({ page, cdp }, ms, act = null, scroll = 0) {
  const before = await page.evaluate(() => ({ ...window.__perf }));
  const task = await busy(cdp);
  const t0 = Date.now();
  if (act || scroll) await page.evaluate((s) => window.__fps.start(s), scroll);
  if (act) await act();
  const left = ms - (Date.now() - t0);
  if (left > 0) await page.waitForTimeout(left);
  const frames = act || scroll ? await page.evaluate(() => window.__fps.stop()) : null;
  const seconds = (Date.now() - t0) / 1000;
  const after = await page.evaluate(() => ({ ...window.__perf }));
  return {
    busy: (((await busy(cdp)) - task) / seconds).toFixed(0),
    raf: ((after.raf - before.raf) / seconds).toFixed(1),
    rafMs: ((after.rafMs - before.rafMs) / seconds).toFixed(1),
    fps: frames ? frames.fps.toFixed(0) : '',
    worst: frames ? frames.worst.toFixed(0) : '',
  };
}

// a popup opening (600 ms from the press) and closing (500 ms from Escape), three times over: the frames over each
// window (fps, worst), and medians of the press to its first moving frame (lag), its motion's length (ms) and frame
// rate (moving); a menu morphing out of its button runs its spring in script, so its opening isn't timed (NaN).
// Main-thread ms/s and rAF/s over the whole
async function popup(s, press) {
  const open = [];
  const close = [];
  const opening = [];
  const closing = [];
  const whole = await during(s, 0, async () => {
    for (let i = 0; i < 3; i++) {
      await s.page.evaluate(() => {
        window.__timed = window.__popup(false);
        window.__fps.start();
      });
      await press();
      await s.page.waitForTimeout(600);
      open.push(await s.page.evaluate(() => window.__fps.stop()));
      opening.push(await s.page.evaluate(() => window.__timed));
      await s.page.evaluate(() => {
        window.__timed = window.__popup(true);
        window.__fps.start();
      });
      await s.page.keyboard.press('Escape');
      await s.page.waitForTimeout(500);
      close.push(await s.page.evaluate(() => window.__fps.stop()));
      closing.push(await s.page.evaluate(() => window.__timed));
      await s.page.waitForTimeout(300);
    }
    await s.page.evaluate(() => window.__fps.start());
  });
  const mean = (all) => all.reduce((sum, f) => sum + f.fps, 0) / all.length;
  const worst = (all) => Math.max(...all.map((f) => f.worst)).toFixed(0);
  const median = (all, key) => all.map((t) => t[key]).sort((a, b) => a - b)[1];
  const both = (key) => `${median(opening, key).toFixed(0)} / ${median(closing, key).toFixed(0)}`;
  return {
    busy: whole.busy,
    raf: whole.raf,
    rafMs: whole.rafMs,
    fps: `${mean(open).toFixed(0)} / ${mean(close).toFixed(0)}`,
    worst: `${worst(open)} / ${worst(close)}`,
    lag: both('lag'),
    ms: both('ms'),
    moving: both('fps'),
    numbers: {
      fps: [median(opening, 'fps'), median(closing, 'fps')],
      ms: [median(opening, 'ms'), median(closing, 'ms')],
    },
  };
}

const tap = (page, selector) => () => page.locator(selector).first().click();
const clickIn = (page, selector) => () => page.evaluate((selector) => document.querySelector(selector)?.click(), selector);

// a select is held to iOS's pace on the phone profile: its motion each way at 55 fps or more and settled within
// 250 ms of its first frame (the lag before it, the page reacting to the press, is printed, not held)
const misses = [];
function guard(name, { numbers: n }) {
  if (engine !== 'chromium' || flat) return;
  const fails = [];
  if (!n.fps.every((f) => f >= 55)) fails.push(`${n.fps.map((f) => f.toFixed(0)).join(' / ')} fps, under 55`);
  if (!n.ms.every((ms) => ms <= 250)) fails.push(`settled in ${n.ms.map((ms) => ms.toFixed(0)).join(' / ')} ms, over 250`);
  if (fails.length) misses.push(`${name}: ${fails.join(', ')}`);
}

const clickEvery = (page, selector, gap, times) => async () => {
  for (let i = 0; i < times; i++) {
    await page.evaluate(
      ([s, n]) => {
        const all = [...document.querySelectorAll(s)];
        all[n % all.length]?.click();
      },
      [selector, i + 1],
    );
    await page.waitForTimeout(gap);
  }
};

const rows = [];
const row = (page, scenario, { numbers, ...result }) => {
  rows.push({ page, scenario, ...result });
  console.log(page.padEnd(22), scenario.padEnd(14), JSON.stringify(result));
};

const scenarios = [
  [
    'demo inbox',
    'demo.html?theme=light',
    async (s) => {
      row('demo inbox', 'idle', await during(s, 3000));
      row('demo inbox', 'scroll', await during(s, 3000, null, 14));
      await s.page.evaluate(() => scrollTo(0, 0));
      await s.page.waitForTimeout(500);
      row('demo inbox', 'filter switch', await during(s, 3000, clickEvery(s.page, '.lg-segmented [role=radio]', 500, 6)));
      await s.page.waitForTimeout(800);
      // fps: opening / closing
      // fps and ms: opening / closing
      row('demo inbox', 'title menu', await popup(s, clickIn(s.page, '[aria-label$="switch section"]')));
      row('demo inbox', 'button menu', await popup(s, clickIn(s.page, '[data-more]')));
      row(
        'demo inbox',
        'sheet',
        await during(s, 3000, async () => {
          await s.page.evaluate(() =>
            [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Review')?.click(),
          );
          await s.page.waitForTimeout(1300);
          await s.page.keyboard.press('Escape');
        }),
      );
      row('demo inbox', 'idle after', await during(s, 3000));
    },
  ],
  [
    'demo agents',
    'demo.html?theme=dark&section=agents',
    async (s) => {
      row('demo agents', 'idle', await during(s, 3000));
      row('demo agents', 'tab switch', await during(s, 3000, clickEvery(s.page, '[role=tab]', 500, 6)));
    },
  ],
  [
    'harness tab-bar',
    'harness.html?c=tab-bar',
    async (s) => {
      row('harness tab-bar', 'idle', await during(s, 3000));
      row('harness tab-bar', 'tab switch', await during(s, 3000, clickEvery(s.page, '.lg-tab-bar [role=tab]', 400, 7)));
    },
  ],
  [
    'harness glass',
    'harness.html?c=glass',
    async (s) => {
      row('harness glass', 'idle', await during(s, 3000));
    },
  ],
  [
    'harness menu',
    'harness.html?c=menu',
    async (s) => {
      row('harness menu', 'idle', await during(s, 3000));
    },
  ],
  [
    'harness select',
    'harness.html?c=fields',
    async (s) => {
      const select = await popup(s, tap(s.page, '[aria-label="Refresh every"]'));
      row('harness select', 'select', select);
      guard('select', select);
    },
  ],
  [
    'catalogue select',
    'index.html?theme=light',
    async (s) => {
      // over the whole marked catalogue, whose skeletons shimmer: a page that is never still
      await s.page.locator('[aria-label="Refresh every"]').first().scrollIntoViewIfNeeded();
      await s.page.waitForTimeout(800);
      row('catalogue select', 'select', await popup(s, tap(s.page, '[aria-label="Refresh every"]')));
    },
  ],
  [
    'harness popover',
    'harness.html?c=popover&theme=dark',
    async (s) => {
      row('harness popover', 'popover', await popup(s, tap(s.page, 'button:has-text("Why am I asked?")')));
    },
  ],
];

const only = process.env.PERF_ONLY;
for (const [name, path, run] of scenarios) {
  if (only && !name.includes(only)) continue;
  const s = await open(path);
  await run(s);
  await s.context.close();
}
await browser.close();
server?.kill();
console.log(
  `\n${engine}${flat ? ' flat' : ''}: busy = main-thread ms/s (Chromium), raf = rAF callbacks/s, rafMs = their ms/s, ms = to settled`,
);
console.table(rows);
if (misses.length) {
  console.error(`\nmissed: ${misses.join('; ')}`);
  process.exitCode = 1;
}
