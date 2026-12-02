// The navigation chrome's motion, in Chromium and WebKit, sampled on the real clock (WebKit's Web Animations don't
// follow a fake one): the search button stretches into the field and draws back into the button; a back button
// grows in on a push, springs to a new label's width and shrinks out on the pop to the root; the bar title comes in
// once the large title has gone up under the bar. Saves contact sheets of each transition (Chromium screencast).
// Needs the dev server: bun run dev, then node e2e/nav-morph.mjs [base-url] [out-dir]
import { chromium, webkit } from 'playwright';

const [, , base = 'http://localhost:4320', out = 'shots'] = process.argv;
const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';
let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, ok ? '' : JSON.stringify(detail));
};

// samples `read` (a function body run in the page) every frame for `ms` after `act` runs
async function sample(page, act, read, ms = 700) {
  await page.evaluate(
    ([body, ms]) => {
      const fn = new Function(body);
      window.__frames = [];
      const t0 = performance.now();
      const step = () => {
        window.__frames.push({ at: Math.round(performance.now() - t0), ...fn() });
        if (performance.now() - t0 < ms) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [read, ms],
  );
  await act();
  await page.waitForTimeout(ms + 100);
  return page.evaluate(() => window.__frames);
}

// records the page while `act` runs, with Chromium's screencast: every painted frame and its time
async function film(page, act, ms = 650) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => {
    frames.push({ t: f.metadata.timestamp, data: f.data });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  await page.waitForTimeout(120);
  const t0 = Date.now() / 1000;
  await act();
  await page.waitForTimeout(ms);
  await cdp.send('Page.stopScreencast');
  await cdp.detach();
  return frames.filter((f) => f.t >= t0 - 0.02).map((f) => ({ data: f.data, t: Math.round((f.t - t0) * 1000) }));
}

async function sheet(browser, frames, name, { w = 393, h = 160, top = 0, cols = 4, max = 16 } = {}) {
  const pick =
    frames.length > max
      ? Array.from({ length: max }, (_, i) => frames[Math.round((i * (frames.length - 1)) / (max - 1))])
      : frames;
  const page = await browser.newPage({ viewport: { width: w * cols, height: 100 } });
  const cells = pick.map(
    (f) =>
      `<div style="position:relative;width:${w}px;height:${h}px;overflow:hidden;outline:1px solid #888"><img src="data:image/png;base64,${f.data}" style="position:absolute;left:0;top:${-top}px;width:${w}px"><b style="position:absolute;right:2px;bottom:2px;font:11px sans-serif;background:#ff0;padding:1px 3px">${f.t}ms</b></div>`,
  );
  await page.setContent(
    `<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px)">${cells.join('')}</body>`,
  );
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await page.close();
}

const FIELD = `const f = document.querySelector('[data-search-demo] input').parentElement;
const r = f.getBoundingClientRect(); const row = f.parentElement.getBoundingClientRect();
const close = f.nextElementSibling.getBoundingClientRect();
return { w: r.width, h: r.height, right: r.right, row: row.width, rowRight: row.right, close: close.width };`;

for (const [name, engine] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await engine.launch();
  for (const width of [393, 1440]) {
    const label = `${name} ${width}px`;
    const phone = width === 393;
    const ctx = await browser.newContext({
      viewport: { width, height: 852 },
      deviceScaleFactor: 1,
      ...(phone && name === 'chromium' ? { userAgent: IOS_UA, hasTouch: true, isMobile: true } : {}),
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // the search
    await page.goto(`${base}/harness.html?c=search&theme=light`);
    const button = page.getByRole('button', { name: 'Search', exact: true });
    await button.waitFor();
    await page.waitForTimeout(300);
    const shut = (await sample(page, async () => {}, FIELD, 50)).at(-1);
    check(
      Math.abs(shut.w - shut.h) < 0.5 && Math.abs(shut.right - shut.rowRight) < 0.5,
      `${label}: closed, it is a circle in the corner`,
      shut,
    );

    const opening = await sample(page, () => button.click(), FIELD);
    const opened = opening.at(-1);
    const moving = opening.filter((f) => f.w > shut.w + 0.5 && f.w < opened.w - 0.5);
    check(
      moving.length >= 4,
      `${label}: the circle stretches out over frames`,
      moving.map((f) => Math.round(f.w)),
    );
    check(
      Math.abs(opened.w - (opened.row - opened.h - 8)) < 1 && opened.close > 0,
      `${label}: it lands as the field, with the close circle where the button was`,
      opened,
    );
    const shrinks = opening.filter((f, i) => i && f.w < opening[i - 1].w - 0.5);
    check(shrinks.length === 0, `${label}: it grows without going back`, shrinks.slice(0, 3));
    check(
      await page.evaluate(() => document.activeElement?.matches('[data-search-demo] input')),
      `${label}: the field has the caret`,
    );
    if (phone && name === 'chromium') {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
      await sheet(
        browser,
        await film(page, () => page.getByRole('button', { name: 'Search', exact: true }).click()),
        'nav-search-open',
        {
          h: 120,
        },
      );
      await sheet(browser, await film(page, () => page.keyboard.press('Escape')), 'nav-search-close', { h: 120 });
      await page.getByRole('button', { name: 'Search', exact: true }).click();
      await page.waitForTimeout(700);
    }

    const closing = await sample(page, () => page.keyboard.press('Escape'), FIELD);
    const closed = closing.at(-1);
    const mid = closing.find((f) => f.at > 60);
    check(mid && mid.w < opened.w && mid.w > closed.w, `${label}: Escape draws it back over frames`, mid);
    check(Math.abs(closed.w - closed.h) < 0.5 && closed.close === 0, `${label}: it is the button again`, closed);
    check(
      await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Search'),
      `${label}: the button has the focus back`,
    );

    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.keyboard.type('northwind');
    await page.mouse.click(5, 5);
    await page.waitForTimeout(500);
    check((await sample(page, async () => {}, FIELD, 30)).at(-1).w > 100, `${label}: with text, it stays open when left`);
    await page.getByRole('button', { name: 'Close search' }).click();
    await page.waitForTimeout(700);
    const cleared = await page.evaluate(() => document.querySelector('[data-search-demo] input')?.value ?? 'gone');
    check(cleared === '', `${label}: the close button empties it and closes it`, { cleared, errors });

    // the bar, in a phone frame
    if (phone) {
      await page.goto(`${base}/harness.html?c=navigation&theme=light`);
      await page.getByRole('button', { name: 'Approvals' }).waitFor();
      await page.waitForTimeout(300);
      const named = () =>
        page.evaluate(() => document.querySelector('[data-nav-demo] header > div:nth-child(2)').hasAttribute('data-named'));
      check(!(await named()), `${label}: the bar has no title while the large one shows`);
      const scrollBy = (y) =>
        page.evaluate((y) => document.querySelector('[data-nav-demo] [data-glisse-backdrop]').scrollTo({ top: y }), y);
      const titleRead = `const t = document.querySelector('[data-nav-demo] header > div:nth-child(2)'); const s = getComputedStyle(t);
return { opacity: Number(s.opacity), y: new DOMMatrix(s.transform).m42 };`;
      const rising = await sample(page, () => scrollBy(120), titleRead, 400);
      const half = rising.find((f) => f.opacity > 0.05 && f.opacity < 0.95);
      check(await named(), `${label}: scrolled under the bar, the title is named`);
      check(
        half && half.y > 0 && rising.at(-1).opacity === 1 && rising.at(-1).y === 0,
        `${label}: it rises 4px into place as it fades in`,
        half,
      );
      if (name === 'chromium') {
        await scrollBy(0);
        await page.waitForTimeout(400);
        await sheet(browser, await film(page, () => scrollBy(120), 400), 'nav-title-named', { h: 100, max: 12 });
        await scrollBy(0);
        await page.waitForTimeout(300);
      }

      const backRead = `const b = document.querySelector('[data-nav-demo] header button[aria-label="Back"], [data-nav-demo] header button[data-label]');
if (!b) return { gone: true }; const r = b.getBoundingClientRect(); return { w: r.width, scale: r.height / b.offsetHeight, ow: b.offsetWidth };`;
      const pushing = await sample(page, () => page.getByRole('button', { name: 'Approvals' }).click(), backRead, 700);
      const growing = pushing.find((f) => !f.gone && f.scale < 0.95);
      check(growing, `${label}: the back button grows in on a push`, pushing.slice(0, 4));
      check(Math.abs((pushing.at(-1).scale ?? 0) - 1) < 0.01, `${label}: and settles at its size`, pushing.at(-1));
      const circle = pushing.at(-1).ow;

      const deeper = await sample(page, () => page.getByRole('button', { name: 'Invoice #2041' }).click(), backRead, 700);
      const between = deeper.find((f) => f.ow > circle + 4 && f.ow < deeper.at(-1).ow - 4);
      check(between && deeper.at(-1).ow > circle + 30, `${label}: a label springs the back button to its new width`, {
        circle,
        between,
        end: deeper.at(-1),
      });
      await page.waitForTimeout(200);
      if (name === 'chromium') {
        await page.getByRole('button', { name: 'Approvals' }).click();
        await page.waitForTimeout(600);
        await page.getByRole('button', { name: 'Back' }).click();
        await page.waitForTimeout(700);
        await sheet(browser, await film(page, () => page.getByRole('button', { name: 'Approvals' }).click()), 'nav-back-in', {
          h: 70,
          max: 12,
        });
        await sheet(
          browser,
          await film(page, () => page.getByRole('button', { name: 'Invoice #2041' }).click()),
          'nav-back-label',
          {
            h: 70,
            max: 12,
          },
        );
        await sheet(
          browser,
          await film(page, () => page.getByRole('button', { name: 'Approvals' }).click()),
          'nav-back-unlabel',
          {
            h: 70,
            max: 12,
          },
        );
        await sheet(browser, await film(page, () => page.getByRole('button', { name: 'Back' }).click()), 'nav-back-out', {
          h: 70,
          max: 12,
        });
        await page.getByRole('button', { name: 'Approvals' }).click();
        await page.waitForTimeout(600);
        await page.getByRole('button', { name: 'Invoice #2041' }).click();
        await page.waitForTimeout(600);
      }
      await page.getByRole('button', { name: 'Approvals' }).click();
      await page.waitForTimeout(600);
      const popping = await sample(page, () => page.getByRole('button', { name: 'Back' }).click(), backRead, 700);
      const leaving = popping.find((f) => !f.gone && f.scale < 0.95);
      check(leaving && popping.at(-1).gone, `${label}: on the pop to the root it shrinks out, then goes`, popping.slice(0, 4));
    }
    check(errors.length === 0, `${label}: no page errors`, errors);
    await ctx.close();
  }
  await browser.close();
}

console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
