// A row of tabs wider than its scroller, on a touch screen (Chromium, touch through the browser's own input): a quick
// sideways swipe scrolls the row and leaves the selection; a hold, then a drag, moves the selection's lens and keeps
// the row still. A row that fits keeps Glisse's pan-y. Needs the dev server: bun run dev, then node e2e/swipe.mjs [base-url]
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
});
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
// what scrolls a row sideways
await context.addInitScript(() => {
  window.scrollerOf = (el) => {
    for (let at = el; at; at = at.parentElement) if (/auto|scroll/.test(getComputedStyle(at).overflowX)) return at;
    return document.scrollingElement;
  };
});
await page.goto(`${base}/harness.html?c=tabs`);
const row = page.locator('[data-test="scrolling"]');
await row.locator('[role="tab"]').first().waitFor();
await page.waitForTimeout(1200);

const touch = (type, x, y) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
const state = () =>
  row.evaluate((bar) => ({
    scrolled: scrollerOf(bar).scrollLeft,
    chosen: bar.querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? '',
    action: getComputedStyle(bar).touchAction,
  }));

const before = await state();
check(before.action === 'pan-x pan-y', 'a row wider than its scroller lets a touch pan it', before);
const fits = await page.locator('[data-test="stretch"]').evaluate((bar) => getComputedStyle(bar).touchAction);
check(fits === 'pan-y', 'a row that fits keeps pan-y', fits);

// a quick swipe from the second tab leftwards
const second = await row.locator('[role="tab"]').nth(1).boundingBox();
const y = second.y + second.height / 2;
await touch('touchStart', second.x + second.width / 2, y);
for (let i = 1; i <= 10; i++) {
  await touch('touchMove', second.x + second.width / 2 - i * 18, y);
  await page.waitForTimeout(8);
}
await touch('touchEnd');
await page.waitForTimeout(700);
const swiped = await state();
check(swiped.scrolled > 40 && swiped.chosen === before.chosen, 'a quick swipe scrolls the row and chooses nothing', swiped);

// back to the start, then hold the chosen tab and drag it one tab along
await row.evaluate((bar) => (scrollerOf(bar).scrollLeft = 0));
await page.waitForTimeout(300);
const chosen = await row.locator('[role="tab"][aria-selected="true"]').boundingBox();
const next = await row.locator('[role="tab"][aria-selected="true"] + [role="tab"]').boundingBox();
const from = chosen.x + chosen.width / 2;
const to = next.x + next.width / 2;
await touch('touchStart', from, y);
await page.waitForTimeout(400);
const lifted = await row.evaluate((bar) => bar.hasAttribute('data-lifted'));
for (let i = 1; i <= 10; i++) {
  await touch('touchMove', from + ((to - from) * i) / 10, y);
  await page.waitForTimeout(16);
}
await touch('touchEnd');
await page.waitForTimeout(700);
const dragged = await state();
check(lifted, 'held, the selection lifts into the lens');
check(
  dragged.scrolled <= 1 && dragged.chosen !== before.chosen,
  'a hold then a drag moves the selection and not the row',
  dragged,
);

await browser.close();
console.log(failures ? `${failures} failed` : 'all passed');
process.exit(failures ? 1 : 0);
