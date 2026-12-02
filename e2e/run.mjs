// Browser checks a DOM test can't make: the selection thumb lands exactly on the checked segment (within 1px) at
// full width and at its own width, after every change and after a resize, in Chromium and WebKit. Also saves
// mid-animation frames of the pill. Needs the dev server: bun run dev, then node e2e/run.mjs [base-url] [out-dir]
import { chromium, webkit } from 'playwright';

const [, , base = 'http://localhost:4320', out = 'shots'] = process.argv;
let failures = 0;

const measure = (page, which) =>
  page.evaluate((which) => {
    const root = document.querySelector(`[data-test="${which}"]`);
    // the thumb sits inside the checked segment by --lg-thumb-inset on every side, as iOS's does
    const inset = parseFloat(getComputedStyle(root).getPropertyValue('--lg-thumb-inset')) || 0;
    const rect = (el, by = 0) => {
      const r = el.getBoundingClientRect();
      return { x: r.x + by, y: r.y + by, w: r.width - 2 * by, h: r.height - 2 * by };
    };
    return {
      pill: rect(root.querySelector('[data-liquid-pill]')),
      on: rect(root.querySelector('[role="radio"][data-checked]'), inset),
    };
  }, which);

const off = ({ pill, on }) =>
  Math.max(Math.abs(pill.x - on.x), Math.abs(pill.y - on.y), Math.abs(pill.w - on.w), Math.abs(pill.h - on.h));

async function check(page, label, which) {
  await page.waitForTimeout(900);
  const m = await measure(page, which);
  const d = off(m);
  const ok = d <= 1;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}: off by ${d.toFixed(3)}px`, ok ? '' : JSON.stringify(m));
}

for (const [name, engine] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await engine.launch();
  for (const width of [393, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
    await page.goto(`${base}/harness.html?c=segmented`);
    await page.locator('[data-test="intrinsic"] [role="radio"]').first().waitFor();
    for (const which of ['full', 'intrinsic']) {
      const radios = page.locator(`[data-test="${which}"] [role="radio"]`);
      const count = await radios.count();
      await check(page, `${name} ${width}px ${which} at rest`, which);
      for (let i = count - 1; i >= 0; i--) {
        await radios.nth(i).click();
        if (which === 'full' && width === 393 && i === count - 1 && name === 'chromium') {
          // the pill mid-flight: stretched toward the last segment, then settling on it
          for (const t of [40, 90, 160, 260]) {
            await page.waitForTimeout(t === 40 ? 40 : 50);
            await page.locator('[data-test="full"]').screenshot({ path: `${out}/pill-frame-${t}ms.png` });
          }
        }
        await check(page, `${name} ${width}px ${which} → segment ${i + 1} of ${count}`, which);
      }
    }
    // a fourth segment and a narrower window: the pill re-measures and re-places without travelling
    await page.getByRole('switch', { name: 'Four segments' }).click();
    await check(page, `${name} ${width}px full with four segments`, 'full');
    await page.locator('[data-test="full"] [role="radio"]').last().click();
    await page.setViewportSize({ width: Math.round(width * 0.8), height: 900 });
    await check(page, `${name} ${width}px full after a resize`, 'full');
    await page.getByRole('switch', { name: 'Full width' }).click();
    await check(page, `${name} ${width}px glass, intrinsic width`, 'full');
    await page.close();
  }
  // tabs whose labels carry an icon and a count, in a row that scrolls sideways: the thumb on the selected tab, and
  // each tab's label centred in it, at rest, on another tab and after a late font swaps in wider letters
  for (const width of [393, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
    await page.goto(`${base}/harness.html?c=tabs`);
    const tabs = page.locator('[data-test="scrolling"] [role="tab"]');
    await tabs.first().waitFor();
    const centred = async (label) => {
      await page.waitForTimeout(900);
      const m = await page.evaluate(() => {
        const bar = document.querySelector('[data-test="scrolling"]');
        const inset = parseFloat(getComputedStyle(bar).getPropertyValue('--lg-thumb-inset')) || 0;
        const box = (el) => el.getBoundingClientRect();
        const pill = box(bar.querySelector('[data-liquid-pill]'));
        const on = box(bar.querySelector('[role="tab"][data-selected]'));
        const thumb = Math.max(
          Math.abs(pill.x - on.x - inset),
          Math.abs(pill.y - on.y - inset),
          Math.abs(pill.width - on.width + 2 * inset),
          Math.abs(pill.height - on.height + 2 * inset),
        );
        // the label's box (icon, text, count) against its tab's middle
        const labels = [...bar.querySelectorAll('[role="tab"]')].map((tab) => {
          const range = document.createRange();
          range.selectNodeContents(tab.querySelector('.lg-tab-face'));
          const r = range.getBoundingClientRect();
          const t = box(tab);
          return Math.max(Math.abs(r.x + r.width / 2 - (t.x + t.width / 2)), Math.abs(r.y + r.height / 2 - (t.y + t.height / 2)));
        });
        return { thumb, label: Math.max(...labels) };
      });
      const ok = m.thumb <= 1 && m.label <= 1;
      if (!ok) failures++;
      console.log(
        `${ok ? 'ok  ' : 'FAIL'} ${name} ${width}px scrolling tabs ${label}: thumb off by ${m.thumb.toFixed(3)}px, label by ${m.label.toFixed(3)}px`,
      );
    };
    await centred('at rest');
    await tabs.nth(3).click();
    await centred('on the fourth tab');
    await page.addStyleTag({ content: '[data-test="scrolling"] { font-family: Georgia, serif; letter-spacing: 0.04em; }' });
    await centred('after a late font');
    // stretched tabs: the row as wide as its container, each tab an equal share, the thumb on the chosen one
    await page.locator('[data-test="stretch"] [role="tab"]').last().click();
    await page.waitForTimeout(900);
    const s = await page.evaluate(() => {
      const bar = document.querySelector('[data-test="stretch"]');
      const inset = parseFloat(getComputedStyle(bar).getPropertyValue('--lg-thumb-inset')) || 0;
      const widths = [...bar.querySelectorAll('[role="tab"]')].map((tab) => tab.getBoundingClientRect().width);
      const pill = bar.querySelector('[data-liquid-pill]').getBoundingClientRect();
      const on = bar.querySelector('[role="tab"][data-selected]').getBoundingClientRect();
      return {
        fill: Math.abs(bar.getBoundingClientRect().width - bar.parentElement.getBoundingClientRect().width),
        spread: Math.max(...widths) - Math.min(...widths),
        thumb: Math.max(Math.abs(pill.x - on.x - inset), Math.abs(pill.width - on.width + 2 * inset)),
      };
    });
    const stretched = s.fill <= 1 && s.spread <= 1 && s.thumb <= 1;
    if (!stretched) failures++;
    console.log(`${stretched ? 'ok  ' : 'FAIL'} ${name} ${width}px stretched tabs: ${JSON.stringify(s)}`);
    await page.close();
  }
  // under reduced motion the pill jumps: it is already in place on the next frame
  const still = await browser.newPage({ viewport: { width: 393, height: 900 }, reducedMotion: 'reduce' });
  await still.goto(`${base}/harness.html?c=segmented`);
  await still.locator('[data-test="full"] [role="radio"]').last().click();
  await still.waitForTimeout(50);
  const d = off(await measure(still, 'full'));
  if (d > 1) failures++;
  console.log(`${d <= 1 ? 'ok  ' : 'FAIL'} ${name} reduced motion: in place after 50ms, off by ${d.toFixed(3)}px`);
  await browser.close();
}

console.log(failures ? `${failures} failed` : 'all passed');
process.exit(failures ? 1 : 0);
