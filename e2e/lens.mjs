// The press and the hold lens (Glisse's), in Chromium and WebKit, at phone and desktop widths, on the real clock:
// a held segmented control, tab bar and switch lift into a lens and follow a drag, the drag chooses where it's let
// go and the selection settles exactly there; a held button grows and lights, and springs back. Saves the held drag
// frame by frame as one contact sheet per control and engine.
// Needs the dev server: bun run dev, then node e2e/lens.mjs [base-url] [out-dir]
import { chromium, webkit } from 'playwright';

const [, , base = 'http://localhost:4320', out = 'shots'] = process.argv;
let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, ok ? '' : JSON.stringify(detail));
};

const middle = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

// the selection's parts, as drawn: its lens, its resting thumb or well, and the chosen choice
const selection = (page, root) =>
  page.locator(root).evaluate((bar) => {
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const inset = parseFloat(getComputedStyle(bar).getPropertyValue('--lg-thumb-inset')) || 0;
    const lens = bar.querySelector('.lg-tab-lens');
    const chosen = bar.querySelector('.lg-tab:is([data-checked], [data-selected])');
    const on = rect(chosen);
    return {
      lifted: bar.hasAttribute('data-lifted'),
      lift: parseFloat(lens.style.getPropertyValue('--lg-lift')) || 0,
      lens: rect(lens),
      on: { x: on.x + inset, y: on.y + inset, w: on.w - 2 * inset, h: on.h - 2 * inset },
      chosen: chosen.textContent,
      ring: document.activeElement?.matches(':focus-visible') ?? false,
    };
  });

const off = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h));

/** Holds the choice named `from`, drags to `to` and lets go; returns the selection while held and at the far end. */
async function drag(page, root, from, to, frames) {
  const a = middle(await page.locator(root).getByText(from, { exact: true }).first().boundingBox());
  const b = middle(await page.locator(root).getByText(to, { exact: true }).first().boundingBox());
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.waitForTimeout(350);
  // the lift is a spring stepped at most 100ms a frame, and WebKit's first lift takes a frame longer than that: the
  // lens is read once it has lifted, not at a fixed time; one that never lifts is read as it is and fails below
  await page
    .waitForFunction(
      (lens) => parseFloat(document.querySelector(lens)?.style.getPropertyValue('--lg-lift') ?? '') > 0.99,
      `${root} .lg-tab-lens`,
      { timeout: 2000 },
    )
    .catch(() => undefined);
  const held = await selection(page, root);
  const clip = await page.locator(root).boundingBox();
  const pad = 24;
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(a.x + ((b.x - a.x) * i) / 12, a.y, { steps: 2 });
    if (frames)
      frames.push(
        await page.screenshot({
          clip: { x: clip.x - pad, y: clip.y - pad, width: clip.width + 2 * pad, height: clip.height + 2 * pad },
        }),
      );
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(200);
  const far = await selection(page, root);
  await page.mouse.up();
  return { held, far };
}

async function sheet(browser, frames, name) {
  if (!frames.length) return;
  const page = await browser.newPage();
  const imgs = frames.map((png) => `<img src="data:image/png;base64,${png.toString('base64')}" style="width:100%">`);
  await page.setContent(
    `<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;width:1200px">${imgs.join('')}</body>`,
  );
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await page.close();
}

for (const [name, engine] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await engine.launch();
  for (const width of [393, 1440]) {
    const label = `${name} ${width}px`;
    const shoot = width === 393;
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });

    // the segmented control: held, the thumb lifts into a lens 24px wider; dragged, it chooses where it's let go
    await page.goto(`${base}/harness.html?c=segmented&theme=dark`);
    const seg = '[data-test="intrinsic"]';
    await page.locator(`${seg} [role="radio"]`).first().waitFor();
    await page.waitForTimeout(600);
    const rest = await selection(page, seg);
    const frames = [];
    const moved = await drag(page, seg, 'List', 'Board', shoot ? frames : null);
    check(moved.held.lifted && moved.held.lift > 0.9, `${label}: a held segment lifts`, moved.held);
    check(moved.held.lens.w > rest.on.w + 18, `${label}: the lifted lens is wider than the thumb`, {
      rest: rest.on,
      lens: moved.held.lens,
    });
    check(moved.far.lens.x > rest.on.x + rest.on.w, `${label}: the lens follows the drag`, moved.far.lens);
    await page.waitForTimeout(900);
    const landed = await selection(page, seg);
    check(landed.chosen === 'Board', `${label}: the drag chose where it was let go`, landed.chosen);
    check(!landed.lifted && landed.lift === 0, `${label}: the lens set down`, landed);
    check(off(landed.lens, landed.on) <= 1, `${label}: the selection settled on the segment`, landed);
    await sheet(browser, frames, `lens-segmented-${name}`);

    // a tap chooses without travel through a drag, and leaves no focus ring behind
    await page.locator(seg).getByRole('radio', { name: 'Grid' }).click();
    await page.waitForTimeout(900);
    const tapped = await selection(page, seg);
    check(tapped.chosen === 'Grid' && off(tapped.lens, tapped.on) <= 1, `${label}: a tap chooses and settles`, tapped);
    if (name === 'chromium') check(!tapped.ring, `${label}: a press leaves no focus ring`, tapped);

    // the tab bar: the same lens over icons and labels
    await page.goto(`${base}/harness.html?c=tab-bar&theme=dark`);
    const bar = '[data-test="icons"]';
    await page.locator(`${bar} [role="tab"]`).first().waitFor();
    await page.waitForTimeout(600);
    const barFrames = [];
    const across = await drag(page, bar, 'Home', 'Library', shoot ? barFrames : null);
    check(across.held.lifted && across.held.lens.h > 60, `${label}: a held tab lifts into a lens 16px taller`, across.held);
    await page.waitForTimeout(900);
    const tab = await selection(page, bar);
    check(tab.chosen === 'Library' && off(tab.lens, tab.on) <= 1, `${label}: the tab bar's drag chose and settled`, tab);
    if (name === 'chromium') check(!tab.ring, `${label}: the tab bar's press leaves no focus ring`, tab);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(900);
    const keyed = await selection(page, bar);
    check(keyed.chosen === 'Search' && off(keyed.lens, keyed.on) <= 1, `${label}: the arrow keys move it`, keyed);
    await sheet(browser, barFrames, `lens-tab-bar-${name}`);

    // the switch: held, the thumb grows into a lens; dragged across, it turns off where it's let go; tapped, back on
    await page.goto(`${base}/harness.html?c=choices&theme=dark`);
    const sw = page.getByRole('switch', { name: 'Notifications' });
    await sw.waitFor();
    await page.waitForTimeout(600);
    const thumb = () => page.locator('[aria-label="Notifications"] .lg-switch-thumb').boundingBox();
    const at = await sw.boundingBox();
    const small = await thumb();
    await page.mouse.move(at.x + at.width * 0.7, at.y + at.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(350);
    const big = await thumb();
    check(big.width > small.width * 1.3, `${label}: a held switch's thumb lifts`, { small, big });
    await page.mouse.move(at.x - 10, at.y + at.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(600);
    check((await sw.getAttribute('aria-checked')) === 'false', `${label}: a drag turns the switch off`);
    await sw.click();
    await page.waitForTimeout(600);
    check((await sw.getAttribute('aria-checked')) === 'true', `${label}: a tap turns it on`);

    // a glass button: grows and lights while held, springs back on release
    await page.goto(`${base}/harness.html?c=buttons&theme=dark`);
    const button = page.getByRole('button', { name: 'Glass pill' });
    await button.waitFor();
    const pill = middle(await button.boundingBox());
    const pressed = () =>
      button.evaluate((el) => ({
        scale: el.style.scale,
        lit: el.querySelector(':scope > .lg-glass')?.hasAttribute('data-pressed') ?? false,
      }));
    await page.mouse.move(pill.x, pill.y);
    await page.mouse.down();
    await page.waitForTimeout(300);
    const held = await pressed();
    check(parseFloat(held.scale) > 1.02 && held.lit, `${label}: a held button grows and lights`, held);
    await page.mouse.up();
    await page.waitForTimeout(900);
    const released = await pressed();
    check(Math.abs(parseFloat(released.scale) - 1) < 0.005 && !released.lit, `${label}: it springs back`, released);
    await page.close();
  }
  await browser.close();
}

console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
