// A sheet or dialog that starts to close gives the page its taps at once: a tap on the page's own button while the
// sheet still slides away (or the dialog still fades) lands on that button, the first time. On a touch screen
// (Chromium, touch through the browser's own input) and in WebKit. Needs the dev server: bun run dev, then
// node e2e/sheet-close.mjs [base-url]
import { chromium, webkit } from 'playwright';

const [, , base = 'http://localhost:4320'] = process.argv;
let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, detail === undefined ? '' : JSON.stringify(detail));
};

// every animation in the popup done
const settled = (popup) =>
  popup.evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.timeline === document.timeline)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );

for (const [name, engine] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await engine.launch();
  const context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
    isMobile: name === 'chromium',
    hasTouch: true,
  });
  for (const [entry, opener, closer] of [
    ['sheet', 'Open decision', 'Not now'],
    ['dialog', 'Rename agent', 'Cancel'],
  ]) {
    const page = await context.newPage();
    await page.goto(`${base}/harness.html?c=${entry}`);
    const trigger = page.getByRole('button', { name: opener });
    await trigger.waitFor();
    const at = await trigger.boundingBox();
    const tapTrigger = () => page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
    await tapTrigger();
    const popup = page.getByRole('dialog');
    await popup.waitFor();
    await settled(popup);
    // closed from its own button, then the page's button is tapped while it's still leaving
    await popup.getByRole('button', { name: closer }).tap();
    await page.waitForTimeout(50);
    const leaving = await page.evaluate(() => !!document.querySelector('[role="dialog"][data-closed]'));
    await tapTrigger();
    await page.waitForTimeout(600);
    const open = await page.evaluate(() => !!document.querySelector('[role="dialog"][data-open]'));
    check(leaving && open, `${name} ${entry}: a tap on the page while it closes opens it again`, { leaving, open });
    await page.close();
  }
  await browser.close();
}

if (failures) {
  console.error(`${failures} failed`);
  process.exit(1);
}
