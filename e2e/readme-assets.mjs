// Builds the README images in .github/assets from the dev server: bun run dev, then node e2e/readme-assets.mjs [base-url] [only]
// One Chromium, one page at a time. Chromium's canvas encodes the WebP; animated WebP is muxed here (RIFF VP8X/ANIM/ANMF).
// only: hero, screens, gallery, motion (comma-separated; default all).
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright';

const [, , base = 'http://localhost:4320', only = 'hero,screens,gallery,motion'] = process.argv;
const OUT = new URL('../.github/assets/', import.meta.url);
mkdirSync(new URL('gallery/', OUT), { recursive: true });
const THEMES = ['light', 'dark'];
const phone = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

const browser = await chromium.launch();
const encoder = await browser.newPage();
await encoder.setContent('<title>encoder</title>');
await encoder.evaluate(() => {
  const toB64 = (blob) =>
    new Promise((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result).split(',')[1]);
      reader.readAsDataURL(blob);
    });
  // diff: crop to the box that changed since the last frame (even x/y, as ANMF needs); null when nothing did.
  window.encode = async (png, quality, diff) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const { width: w, height: h } = img;
    const canvas = new OffscreenCanvas(w, h);
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    let box = { x: 0, y: 0, w, h };
    if (diff) {
      const data = g.getImageData(0, 0, w, h).data;
      if (window.prev?.length === data.length) {
        let x0 = w,
          y0 = h,
          x1 = -1,
          y1 = -1;
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const d = Math.max(
              Math.abs(data[i] - prev[i]),
              Math.abs(data[i + 1] - prev[i + 1]),
              Math.abs(data[i + 2] - prev[i + 2]),
            );
            if (d > 6) {
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
          }
        if (x1 < 0) return null;
        x0 -= x0 % 2;
        y0 -= y0 % 2;
        box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
      }
      window.prev = data;
    }
    const out = new OffscreenCanvas(box.w, box.h);
    out.getContext('2d').drawImage(canvas, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
    return { ...box, webp: await toB64(await out.convertToBlob({ type: 'image/webp', quality })) };
  };
  window.resetDiff = () => {
    window.prev = undefined;
  };
});

const encode = async (png, quality = 0.86, diff = false) => {
  const r = await encoder.evaluate(([b, q, d]) => window.encode(b, q, d), [png.toString('base64'), quality, diff]);
  return r && { ...r, webp: Buffer.from(r.webp, 'base64') };
};
const save = (name, buf) => {
  writeFileSync(new URL(name, OUT), buf);
  console.log(`${name}: ${(buf.length / 1024).toFixed(0)} KB`);
};
const dataUrl = (png) => `data:image/png;base64,${png.toString('base64')}`;

async function shoot(url, opts, act) {
  const ctx = await browser.newContext({ ...opts, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', url, e.message));
  await page.goto(url);
  await page.waitForTimeout(1300);
  if (act) await act(page);
  const png = await page.screenshot();
  await ctx.close();
  return png;
}

// The demo's states, as e2e/shoot.mjs drives them.
const context = async (page) => {
  const box = await page.locator('[data-context-card]').first().boundingBox();
  await page.mouse.click(box.x + box.width * 0.6, box.y + 50, { button: 'right' });
  await page.waitForTimeout(900);
};
const toasts = async (page) => {
  await page.getByRole('button', { name: 'Later' }).first().click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: 'Later' }).nth(1).click();
  await page.waitForTimeout(1000);
};
const demo = (qs) => `${base}/demo.html?${qs}`;

// Device frames and a soft backdrop for the composed images.
const PAGE = (theme, body) => `<!doctype html><html><head><style>
:root { color-scheme: ${theme}; --fg: ${theme === 'light' ? '#0b0b0f' : '#f5f5f7'}; --muted: ${theme === 'light' ? '#4a4a55' : '#b4b4be'};
  --frame: ${theme === 'light' ? '#16161a' : '#2c2c31'}; --bar: ${theme === 'light' ? '#ececf1' : '#1f1f24'};
  --chip: ${theme === 'light' ? 'rgb(255 255 255 / 0.55)' : 'rgb(255 255 255 / 0.10)'}; --rim: ${theme === 'light' ? 'rgb(255 255 255 / 0.9)' : 'rgb(255 255 255 / 0.22)'}; }
* { box-sizing: border-box; margin: 0; }
body { width: var(--w); height: var(--h); overflow: hidden; position: relative; color: var(--fg);
  font-family: 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif;
  background: ${
    theme === 'light'
      ? 'radial-gradient(circle at 12% 18%, #ffd3e6 0, transparent 38%), radial-gradient(circle at 88% 8%, #bfe0ff 0, transparent 42%), radial-gradient(circle at 72% 96%, #d7c8ff 0, transparent 45%), radial-gradient(circle at 6% 98%, #ffe6bf 0, transparent 40%), #f3f4fa'
      : 'radial-gradient(circle at 12% 18%, #3a1d55 0, transparent 40%), radial-gradient(circle at 88% 8%, #0f3c63 0, transparent 44%), radial-gradient(circle at 72% 96%, #2b2470 0, transparent 46%), radial-gradient(circle at 6% 98%, #4a2430 0, transparent 40%), #0a0b12'
  }; }
.phone { position: absolute; width: 300px; padding: 9px; border-radius: 50px; background: var(--frame);
  box-shadow: 0 0 0 1.5px rgb(255 255 255 / 0.12) inset, 0 30px 70px rgb(0 0 0 / ${theme === 'light' ? 0.28 : 0.6}), 0 6px 18px rgb(0 0 0 / 0.18); }
.phone img { display: block; width: 100%; border-radius: 41px; }
.window { position: absolute; border-radius: 14px; overflow: hidden; background: var(--bar);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.08), 0 30px 80px rgb(0 0 0 / ${theme === 'light' ? 0.22 : 0.55}); }
.window .bar { height: 34px; display: flex; align-items: center; gap: 8px; padding-inline: 14px; }
.window .bar i { width: 12px; height: 12px; border-radius: 50%; background: #ff5f57; }
.window .bar i:nth-child(2) { background: #febc2e; } .window .bar i:nth-child(3) { background: #28c840; }
.window img { display: block; width: 100%; }
.chip { display: inline-flex; align-items: center; height: 38px; padding-inline: 18px; border-radius: 999px; font-size: 17px; font-weight: 600;
  background: var(--chip); backdrop-filter: blur(18px) saturate(1.6); box-shadow: 0 0 0 1px var(--rim) inset, 0 8px 24px rgb(0 0 0 / 0.08); }
</style></head><body>${body}</body></html>`;

async function compose(theme, w, h, body, name) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 });
  const page = await ctx.newPage();
  await page.setContent(PAGE(theme, body).replace('<body>', `<body style="--w:${w}px;--h:${h}px">`));
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  const png = await page.screenshot();
  await ctx.close();
  save(name, (await encode(png, 0.86)).webp);
}

if (only.includes('hero')) {
  const light = await shoot(demo('theme=light'), phone);
  const dark = await shoot(demo('theme=dark&scroll=900'), phone);
  for (const theme of THEMES) {
    const wide = await shoot(demo(theme === 'light' ? 'theme=light' : 'theme=dark&scroll=240'), desk);
    await compose(
      theme,
      1600,
      860,
      `<div style="position:absolute;left:84px;top:76px;display:grid;gap:18px;width:560px">
         <h1 style="font-size:66px;font-weight:800;letter-spacing:-1.5px;line-height:1">Liquid Glass UI</h1>
         <p style="font-size:24px;line-height:1.35;color:var(--muted)">Liquid Glass components for React,<br>built on UI SDK.</p>
         <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px"><span class="chip">React 19</span><span class="chip">UI SDK</span><span class="chip">StyleX</span><span class="chip">Spring motion</span></div>
       </div>
       <div class="window" style="left:600px;top:96px;width:940px"><div class="bar"><i></i><i></i><i></i></div><img src="${dataUrl(wide)}"></div>
       <div class="phone" style="left:96px;top:330px;transform:rotate(-2deg)"><img src="${dataUrl(light)}"></div>
       <div class="phone" style="left:392px;top:368px;transform:rotate(2deg)"><img src="${dataUrl(dark)}"></div>`,
      `hero-${theme}.webp`,
    );
  }
}

if (only.includes('screens'))
  for (const theme of THEMES) {
    const states = [
      ['Menu', await shoot(demo(`theme=${theme}&open=more`), phone)],
      ['Context menu', await shoot(demo(`theme=${theme}`), phone, context)],
      ['Sheet', await shoot(demo(`theme=${theme}&open=sheet`), phone)],
      ['Toasts', await shoot(demo(`theme=${theme}&scroll=200`), phone, toasts)],
    ];
    await compose(
      theme,
      1600,
      780,
      states
        .map(
          ([label, png], i) =>
            `<div class="phone" style="left:${80 + i * 380}px;top:36px"><img src="${dataUrl(png)}"></div>
             <span class="chip" style="position:absolute;left:${230 + i * 380}px;top:702px;transform:translateX(-50%)">${label}</span>`,
        )
        .join(''),
      `screens-${theme}.webp`,
    );
  }

// One tile per catalogue entry, opened where the entry is a popup.
const OPEN = {
  menu: (p) => p.getByRole('button', { name: 'More' }).click(),
  sheet: (p) => p.getByRole('button', { name: 'Open decision' }).click(),
  dialog: (p) => p.getByRole('button', { name: 'Rename agent' }).click(),
  toast: (p) => p.getByRole('button', { name: 'With action' }).click(),
  popover: (p) => p.getByRole('button', { name: 'Why am I asked?' }).click(),
};
const GALLERY = [
  'glass',
  'buttons',
  'segmented',
  'tabs',
  'tab-bar',
  'menu',
  'sheet',
  'dialog',
  'toast',
  'popover',
  'choices',
  'fields',
  'content',
];
if (only.includes('gallery'))
  for (const id of GALLERY)
    for (const theme of THEMES) {
      const png = await shoot(
        `${base}/harness.html?c=${id}&theme=${theme}`,
        { viewport: { width: 400, height: 300 }, deviceScaleFactor: 1.75 },
        async (p) => {
          // Centre short entries in the tile; tall ones keep their top.
          await p.addStyleTag({ content: 'main { min-height: 100dvh; box-sizing: border-box; align-content: safe center; }' });
          if (OPEN[id]) await OPEN[id](p);
          await p.waitForTimeout(1000);
        },
      );
      save(`gallery/${id}-${theme}.webp`, (await encode(png, 0.82)).webp);
    }

// Animated WebP: each frame's VP8/ALPH chunks wrapped in ANMF, drawn without blending over the last.
const riffChunks = (buf) => {
  const out = [];
  for (let p = 12; p < buf.length;) {
    const n = buf.readUInt32LE(p + 4);
    out.push({ id: buf.toString('ascii', p, p + 4), data: buf.subarray(p + 8, p + 8 + n) });
    p += 8 + n + (n & 1);
  }
  return out;
};
const chunk = (id, data) => {
  const head = Buffer.alloc(8);
  head.write(id, 0, 'ascii');
  head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data, Buffer.alloc(data.length & 1)]);
};
const u24 = (n) => {
  const b = Buffer.alloc(3);
  b.writeUIntLE(n, 0, 3);
  return b;
};
function animatedWebp(frames, width, height) {
  let alpha = false;
  const anmf = frames.map((f) => {
    const body = riffChunks(f.webp).filter((c) => ['ALPH', 'VP8 ', 'VP8L'].includes(c.id));
    if (body.some((c) => c.id !== 'VP8 ')) alpha = true;
    const head = Buffer.concat([
      u24(f.x / 2),
      u24(f.y / 2),
      u24(f.w - 1),
      u24(f.h - 1),
      u24(Math.round(f.ms)),
      Buffer.from([0b10]),
    ]);
    return chunk('ANMF', Buffer.concat([head, ...body.map((c) => chunk(c.id, c.data))]));
  });
  const vp8x = Buffer.concat([Buffer.from([0x02 | (alpha ? 0x10 : 0), 0, 0, 0]), u24(width - 1), u24(height - 1)]);
  const body = Buffer.concat([Buffer.from('WEBP'), chunk('VP8X', vp8x), chunk('ANIM', Buffer.alloc(6)), ...anmf]);
  const head = Buffer.alloc(8);
  head.write('RIFF', 0, 'ascii');
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

// Slow the page down (CSS animations through CDP, springs through the clock they read), then screenshot at a steady
// virtual frame rate while the script plays the interaction in real time.
const RATE = 0.25;
const FPS = 30;
async function record(url, viewport, prepare, play, name) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  await ctx.addInitScript((rate) => {
    const now = performance.now.bind(performance);
    const t0 = now();
    const slow = (t) => t0 + (t - t0) * rate;
    performance.now = () => slow(now());
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => cb(slow(t)));
  }, RATE);
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForTimeout(1300);
  const clip = await prepare(page);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: RATE });
  const wait = (ms) => page.waitForTimeout(ms / RATE);

  const shots = [];
  let done = false;
  const t0 = Date.now();
  const loop = (async () => {
    for (let k = 0; !done;) {
      const due = t0 + (k * 1000) / FPS / RATE;
      if (due > Date.now()) await sleep(due - Date.now());
      shots.push({ at: (Date.now() - t0) * RATE, png: await page.screenshot({ clip }) });
      k = Math.max(k + 1, Math.ceil(((Date.now() - t0) * RATE * FPS) / 1000));
    }
  })();
  await play(page, wait);
  done = true;
  await loop;
  await ctx.close();

  await encoder.evaluate(() => window.resetDiff());
  const frames = [];
  for (const [i, s] of shots.entries()) {
    const ms = (shots[i + 1]?.at ?? s.at + 1000) - s.at;
    const f = await encode(s.png, 0.8, true);
    if (f) frames.push({ ...f, ms });
    else frames[frames.length - 1].ms += ms;
  }
  const first = frames[0];
  save(name, animatedWebp(frames, first.w, first.h));
  console.log(`  ${shots.length} shots, ${frames.length} frames, ${(shots.at(-1).at / 1000).toFixed(1)} s`);
}

if (only.includes('motion'))
  for (const theme of THEMES) {
    await record(
      `${base}/harness.html?c=segmented&theme=${theme}`,
      { width: 560, height: 400 },
      async (page) => {
        // More of the photo behind the control, so the glass has something to show.
        await page.addStyleTag({ content: ':has(> [data-test="full"]) { min-height: 150px; align-content: center; }' });
        const b = await page.locator('[data-test="full"]').locator('..').boundingBox();
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      },
      async (page, wait) => {
        const seg = (name) => page.locator('[data-test="full"]').getByRole('radio', { name });
        const middle = async (name) => {
          const b = await seg(name).boundingBox();
          return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        };
        await wait(500);
        await seg('Approvals').click({ delay: 90 / RATE });
        await wait(1100);
        // held, the thumb lifts into a lens; dragged, it follows, and it settles where it's let go
        const from = await middle('Approvals');
        const to = await middle('All');
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        await wait(450);
        for (let i = 1; i <= 24; i++) {
          await page.mouse.move(from.x + ((to.x - from.x) * i) / 24, from.y);
          await wait(28);
        }
        await wait(350);
        await page.mouse.up();
        await wait(1100);
      },
      `liquid-selection-${theme}.webp`,
    );
    await record(
      `${base}/harness.html?c=menu&theme=${theme}`,
      { width: 520, height: 420 },
      async (page) => {
        // Give the menu a photo to float over: the entry's stage, made taller.
        await page.addStyleTag({ content: 'main > div > div:first-child { min-height: 300px; align-content: start; }' });
        const b = await page.locator('main > div > div:first-child').boundingBox();
        return { x: b.x, y: b.y, width: Math.min(b.width, 380), height: b.height };
      },
      async (page, wait) => {
        await wait(400);
        await page.getByRole('button', { name: 'More' }).click();
        await wait(700);
        for (const name of ['Share', 'Archive', 'Delete']) {
          await page.getByRole('menuitem', { name }).hover();
          await wait(380);
        }
        await page.keyboard.press('Escape');
        await wait(700);
      },
      `menu-morph-${theme}.webp`,
    );
  }

await browser.close();
