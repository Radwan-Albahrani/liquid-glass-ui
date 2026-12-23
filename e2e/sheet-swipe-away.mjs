// A sheet swiped down is gone once it leaves the screen: the next swipe scrolls the page, and doesn't pull the sheet
// back up. On a touch screen (Chromium as an iPhone, touch through the browser's own input). On iOS UI SDK closes the
// sheet only 120px below the screen's edge, and iOS glides there slowly; Chromium doesn't, so the glide is held there
// by hand. Needs the dev server: bun run dev, then node e2e/sheet-swipe-away.mjs [base-url]
import { chromium } from 'playwright';

const [, , base = 'http://localhost:4320'] = process.argv;
let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, detail === undefined ? '' : JSON.stringify(detail));
};

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
});
await context.addInitScript(() => {
  Object.defineProperty(navigator, 'platform', { get: () => 'iPhone' });
  Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
});

for (const glide of [false, true]) {
  const label = glide ? 'a swipe that glides on' : 'a drag off the screen';
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const touch = (type, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y, id: 1 }] });
  const swipe = async (from, to) => {
    await touch('touchStart', from);
    for (let i = 1; i <= 12; i++) {
      await touch('touchMove', from + ((to - from) * i) / 12);
      await page.waitForTimeout(12);
    }
    await touch('touchEnd');
  };
  await page.goto(`${base}/harness.html?c=sheet`);
  const trigger = page.getByRole('button', { name: 'Open decision' });
  await trigger.waitFor();
  await page.evaluate(() => (document.body.style.minHeight = '300vh'));
  const popup = page.getByRole('dialog');
  const open = async () => {
    await trigger.tap();
    await popup.waitFor();
    await page.waitForTimeout(1200);
    return popup.boundingBox();
  };
  const box = await open();
  await swipe(box.y + 14, glide ? box.y + 60 : 850);
  if (glide)
    await page.evaluate(() => {
      const host = document.querySelector('[data-slot="drawer-viewport"]');
      host.style.scrollSnapType = 'none';
      host.scrollTop = 60;
    });
  await page.waitForTimeout(100);
  await swipe(600, 300);
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({
    scrolled: Math.round(scrollY),
    sheet: !!document.querySelector('[role="dialog"][data-open]'),
  }));
  check(after.scrolled > 100 && !after.sheet, `after ${label}, the next swipe scrolls the page`, after);
  if (!after.sheet) {
    // and it opens again as ever, at rest where it was before
    await page.evaluate(() => scrollTo(0, 0));
    const again = await open();
    check(Math.abs(again.y - box.y) < 2, `after ${label}, it opens again in its place`, { before: box.y, now: again.y });
  }
  await page.close();
}
await browser.close();

if (failures) {
  console.error(`${failures} failed`);
  process.exit(1);
}
