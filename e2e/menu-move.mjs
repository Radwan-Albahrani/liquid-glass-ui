// An open menu stays open when the page moves it, as a list reordered around a row whose menu is open does: the
// browser takes a moved popover out of the top layer, and the menu came back only after a press somewhere else. In
// Chromium and WebKit: the context menu and the button menu each moved while open, then the menu is still shown, keeps
// the keys, closes on Escape, and a right-click opens the context menu again.
// Needs the dev server: bun run dev, then node e2e/menu-move.mjs [base-url]
import { chromium, webkit } from 'playwright';

const [, , base = 'http://localhost:4320'] = process.argv;
let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`, ok ? '' : detail);
};

// moves the open menu's card to the end of its parent's parent, out of the document and back, as React moves a row
const move = (page) =>
  page.evaluate(() => {
    const card = document.querySelector('[role="menu"]');
    const holder = card?.parentElement;
    holder?.parentElement?.append(holder);
    return !!holder;
  });

const shown = (page) =>
  page.evaluate(() => {
    const card = document.querySelector('[role="menu"]');
    const host = card?.closest('[popover]');
    return !!host && host.matches(':popover-open') && card.getBoundingClientRect().width > 0;
  });

for (const [name, engine] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/harness.html?c=menu&theme=dark`);
  const area = page.getByText('Right-click or long-press here');
  await area.waitFor();

  await area.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Approve' }).waitFor();
  check(await move(page), `${name}: the context menu's card is moved`);
  await page.waitForTimeout(100);
  check(await shown(page), `${name}: the moved context menu is still shown`);
  await page.keyboard.press('ArrowDown');
  const highlighted = await page.evaluate(() => document.querySelector('[role="menuitem"][data-highlighted]')?.textContent);
  check(!!highlighted, `${name}: the moved context menu still takes the arrow keys`, highlighted);
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'hidden' });
  check(true, `${name}: Escape closes it`);
  await area.click({ button: 'right' });
  const again = await page
    .getByRole('menuitem', { name: 'Approve' })
    .waitFor({ timeout: 2000 })
    .then(
      () => true,
      () => false,
    );
  check(again, `${name}: a right-click opens it again`);
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'hidden' });

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Share' }).waitFor();
  await page.waitForTimeout(400);
  check(await move(page), `${name}: the button menu's card is moved`);
  await page.waitForTimeout(100);
  check(await shown(page), `${name}: the moved button menu is still shown`);
  const chosen = await page
    .getByRole('menuitem', { name: 'Archive' })
    .click({ timeout: 2000 })
    .then(() => page.getByRole('menu').waitFor({ state: 'hidden' }))
    .then(
      () => true,
      () => false,
    );
  check(chosen, `${name}: an item of the moved menu is chosen, and the menu closes`);
  await browser.close();
}

console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
