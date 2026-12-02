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
