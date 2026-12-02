// The menu's glass leaves its button and goes back into it, in Chromium and WebKit, at phone and desktop widths:
// on a stepped clock, the glass starts on the button, lands exactly on the card, the button hands its glass over
// and gets it back. Saves the opening frame by frame as one contact sheet per engine.
// Needs the dev server: bun run dev, then node e2e/menu-morph.mjs [base-url] [out-dir]
import { chromium, webkit } from 'playwright';

const [, , base = 'http://localhost:4320', out = 'shots'] = process.argv;
const FRAME = 1000 / 60;
let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, ok ? '' : detail);
};

const state = (page) =>
  page.evaluate(() => {
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const trigger = document.querySelector('[aria-label="More"]');
    const card = document.querySelector('[role="menu"]');
    const glass = card?.firstElementChild;
    return {
      trigger: rect(trigger),
      opacity: Number(getComputedStyle(trigger).opacity),
      card: card && rect(card),
      glass: glass && rect(glass),
    };
  });

const center = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const apart = (a, b) => Math.hypot(center(a).x - center(b).x, center(a).y - center(b).y);
const off = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h));

for (const [name, engine] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await engine.launch();
  for (const width of [393, 1440]) {
    const label = `${name} ${width}px`;
    const page = await browser.newPage({ viewport: { width, height: 700 }, deviceScaleFactor: 2 });
    await page.clock.install();
    await page.goto(`${base}/harness.html?c=menu&theme=dark`);
    await page.getByRole('button', { name: 'More' }).waitFor();
    // held still between steps, so screenshots taking real time don't move it on
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);

    await page.getByRole('button', { name: 'More' }).click();
    await page.clock.runFor(FRAME);
    const first = await state(page);
    check(first.glass && apart(first.glass, first.trigger) < first.trigger.w, `${label}: the glass starts on the button`, first);

    const sheet = [];
    // every frame of the opening (it lands in about a quarter of a second)
    for (let i = 0; i < 16; i++) {
      if (width === 393 && i < 12) sheet.push(await page.screenshot({ clip: { x: 0, y: 0, width: 393, height: 260 } }));
      await page.clock.runFor(FRAME);
    }
    await page.clock.runFor(600);
    const open = await state(page);
    check(open.card && off(open.glass, open.card) <= 1, `${label}: the glass lands as the card`, open);
    check(open.opacity === 0, `${label}: the button has handed its glass over`, open.opacity);

    // closing on the real clock: WebKit's Web Animations, which keep the card mounted, don't follow a fake one
    const real = await browser.newPage({ viewport: { width, height: 700 }, deviceScaleFactor: 2 });
    await real.goto(`${base}/harness.html?c=menu&theme=dark`);
    await real.getByRole('button', { name: 'More' }).click();
    await real.waitForTimeout(800);
    const card = await state(real);
    await real.keyboard.press('Escape');
    const frames = await real.evaluate(async () => {
      const out = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 700) {
        await new Promise((r) => requestAnimationFrame(r));
        const c = document.querySelector('[role="menu"]');
        const g = c?.firstElementChild?.getBoundingClientRect();
        out.push({ at: performance.now() - t0, glass: g && g.width > 0 ? { x: g.x, y: g.y, w: g.width, h: g.height } : null });
      }
      return out;
    });
    const back = frames.filter((f) => f.glass && f.at > 60);
    const last = back.at(-1)?.glass;
    check(
      back.length > 3 && last.w < card.card.w / 2 && apart(last, card.trigger) < card.trigger.w,
      `${label}: closing draws the glass back into the button`,
      { card: card.card, last },
    );
    const closed = await state(real);
    check(!closed.card, `${label}: the card is gone`, closed);
    check(closed.opacity === 1, `${label}: the button has its glass back`, closed.opacity);
    await real.close();

    if (sheet.length) {
      // the frames side by side, as one picture
      const sheetPage = await browser.newPage({ viewport: { width: 393 * 4, height: 260 * 3 } });
      const imgs = sheet.map((b) => `<img src="data:image/png;base64,${b.toString('base64')}" style="width:393px;height:260px">`);
      await sheetPage.setContent(
        `<body style="margin:0;display:grid;grid-template-columns:repeat(4,393px)">${imgs.join('')}</body>`,
      );
      await sheetPage.screenshot({ path: `${out}/menu-morph-${name}.png`, fullPage: true });
      await sheetPage.close();
    }
    await page.close();
  }
  await browser.close();
}

console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
