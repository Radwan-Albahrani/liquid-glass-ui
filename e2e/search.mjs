// The docked search and the tab badge in a browser. Docked, the open field rides the foot of the visible viewport:
// as the window shrinks (a keyboard coming up), under a pinch zoom (the visual viewport smaller than the layout one,
// and scrolled), and lets go of it on close; open, its glass is flat. A tab's badge sits on its icon's top end, is
// drawn again in the lens's copy, and is read in the tab's name. Saves screenshots, phone (iPhone Safari's user
// agent) and desktop, light and dark. node e2e/search.mjs [base-url] [out-dir]
import { chromium } from 'playwright';

const [, , base = 'http://localhost:4320', out = 'shots'] = process.argv;
const root = base.replace(/\/?$/, '/');
const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';
const devices = [
  ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA }],
  ['desktop', { viewport: { width: 1440, height: 900 } }],
];

let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, detail === undefined ? '' : JSON.stringify(detail));
};

// where the docked field and the results lie against the visual viewport, in layout px
const docking = () => {
  const view = window.visualViewport;
  const dock = document.querySelector('[data-docked]');
  const field = document.querySelector('[data-dock-demo] [data-open]');
  if (!dock || !field) return null;
  const f = field.getBoundingClientRect();
  const d = dock.getBoundingClientRect();
  const results = dock.querySelector('[data-room]')?.parentElement?.getBoundingClientRect();
  return {
    viewBottom: view.offsetTop + view.height,
    viewTop: view.offsetTop,
    dockTop: d.top,
    dockBottom: d.bottom,
    fieldBottom: f.bottom,
    fieldTop: f.top,
    gap: parseFloat(getComputedStyle(dock).paddingBottom),
    resultsBottom: results?.bottom,
    flat: field.querySelector('[data-glisse-refraction]')?.getAttribute('data-glisse-refraction'),
  };
};

const browser = await chromium.launch();
for (const [device, options] of devices) {
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const where = `${device} ${theme}`;

    // the docked search
    await page.goto(`${root}harness.html?c=search-dock&theme=${theme}`);
    const opener = page.getByRole('button', { name: 'Search' });
    await opener.waitFor();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/search-dock-${device}-${theme}-closed.png` });
    await opener.click();
    await page.keyboard.type('in');
    await page.waitForTimeout(900);
    let m = await page.evaluate(docking);
    check(
      m && Math.abs(m.dockBottom - m.viewBottom) <= 1 && Math.abs(m.fieldBottom - (m.viewBottom - m.gap)) <= 1,
      `${where}: docked at the visual viewport's foot`,
      m,
    );
    check(m?.flat === 'off', `${where}: open, the field's glass is flat`, m?.flat);
    check(m && m.resultsBottom !== undefined && m.resultsBottom <= m.fieldTop + 0.5, `${where}: results above the field`, m);
    await page.screenshot({ path: `${out}/search-dock-${device}-${theme}-open.png` });

    // a keyboard comes up: the window (and so the visual viewport) shrinks
    const { width, height } = options.viewport;
    await page.setViewportSize({ width, height: Math.round(height * 0.55) });
    await page.waitForTimeout(400);
    m = await page.evaluate(docking);
    check(
      m && Math.abs(m.dockBottom - m.viewBottom) <= 1 && Math.abs(m.fieldBottom - (m.viewBottom - m.gap)) <= 1,
      `${where}: still at the foot of a shorter viewport`,
      m,
    );
    if (theme === 'light') await page.screenshot({ path: `${out}/search-dock-${device}-keyboard.png` });
    await page.setViewportSize({ width, height });

    // pinch zoomed and panned: the visual viewport is smaller than the layout viewport and moved down it
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(500);
    m = await page.evaluate(docking);
    const zoomed = await page.evaluate(() => ({
      scale: visualViewport.scale,
      top: visualViewport.offsetTop,
      height: visualViewport.height,
    }));
    check(
      m && zoomed.scale > 1.5 && Math.abs(m.dockBottom - m.viewBottom) <= 1 && Math.abs(m.dockTop - m.viewTop) <= 1,
      `${where}: zoomed, it covers the visual viewport (offsetTop ${zoomed.top.toFixed(1)}, height ${zoomed.height.toFixed(1)})`,
      m,
    );
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    await page.waitForTimeout(200);

    // closed, it's back in the page and no longer follows the viewport
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    // the dock is the field's grandparent: the field, in its line, in the dock
    const placed = () => {
      const dock = document.querySelector('[data-dock-demo] input[type="search"]')?.parentElement?.parentElement?.parentElement;
      return { docked: dock?.hasAttribute('data-docked'), style: dock?.getAttribute('style') ?? null };
    };
    const after = await page.evaluate(placed);
    await page.setViewportSize({ width, height: Math.round(height * 0.6) });
    await page.waitForTimeout(200);
    const resized = await page.evaluate(placed);
    check(!after.docked && !after.style && !resized.style, `${where}: closed, undocked and no longer placed`, { after, resized });

    // the badges: on the icon's top end, again in the lens's copy, and in the tab's name
    await page.setViewportSize({ width, height });
    await page.goto(`${root}harness.html?c=tab-bar&theme=${theme}`);
    const needs = page.getByRole('tab', { name: 'Needs you, 3' });
    await needs.waitFor();
    check(await page.getByRole('tab', { name: 'Alerts, new' }).isVisible(), `${where}: a dot's tab is named "Alerts, new"`);
    await page.waitForTimeout(800);
    const badge = await page.evaluate(() => {
      const bar = document.querySelector('[data-test="badges"]');
      const tab = [...bar.querySelectorAll('[role="tab"]')].find((t) => t.textContent.includes('Needs you'));
      const icon = tab.querySelector('.lg-tab-icon').getBoundingClientRect();
      const mark = tab.querySelector('[data-badge]').getBoundingClientRect();
      const copy = bar.querySelectorAll('.lg-tab-lensed [data-badge]')[0].getBoundingClientRect();
      return {
        overIcon: mark.left > icon.left + icon.width / 2 && mark.top < icon.top && mark.bottom > icon.top,
        copyOff: Math.max(Math.abs(copy.left - mark.left), Math.abs(copy.top - mark.top)),
        size: [mark.width, mark.height],
      };
    });
    check(badge.overIcon && badge.copyOff <= 1, `${where}: the badge on the icon's top end, its lens copy over it`, badge);
    await page.locator('[data-test="badges"]').screenshot({ path: `${out}/tab-badge-${device}-${theme}.png` });
    // held: the lens lifts over the tab and draws its copy, badge and all
    const box = await needs.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(450);
    await page.locator('[data-test="badges"]').screenshot({ path: `${out}/tab-badge-${device}-${theme}-held.png` });
    const shown = await page.evaluate(() => {
      const bar = document.querySelector('[data-test="badges"]');
      return bar.hasAttribute('data-lensing') && getComputedStyle(bar.querySelector('.lg-tab-lensed')).visibility !== 'hidden';
    });
    check(shown, `${where}: held, the lens shows its copy`);
    await page.mouse.up();
    check(!errors.length, `${where}: no console errors`, errors.slice(0, 3));
    await context.close();
  }
}
await browser.close();

console.log(failures ? `${failures} failed` : 'all passed');
process.exit(failures ? 1 : 0);
