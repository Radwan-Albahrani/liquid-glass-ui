// Screenshots of the demo app in each state: node e2e/shoot.mjs [engines] [filter] [base-url] [out-dir]
// engines: chromium, webkit (Windows WebKit paints no backdrop-filter), iossim (Chromium posing as iPhone Safari,
// so it takes the WebKit code paths while still painting the blur).
import { chromium, webkit } from 'playwright';

const [, , which = 'chromium', filter = '', base = 'http://localhost:4320/demo.html', out = 'shots'] = process.argv;
const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';
const phone = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

const shots = [
  ['phone-light', phone, 'theme=light'],
  ['phone-dark', phone, 'theme=dark'],
  ['phone-light-scrolled', phone, 'theme=light&scroll=420'],
  ['phone-dark-scrolled', phone, 'theme=dark&scroll=900'],
  ['phone-light-menu', phone, 'theme=light&open=more'],
  ['phone-dark-menu', phone, 'theme=dark&open=more'],
  ['phone-light-title', phone, 'theme=light&open=title'],
  ['phone-light-context', phone, 'theme=light', 'context'],
  ['phone-dark-context', phone, 'theme=dark', 'context'],
  ['phone-light-sheet', phone, 'theme=light&open=sheet'],
  ['phone-dark-sheet', phone, 'theme=dark&open=sheet&scroll=300'],
  ['phone-light-toast', phone, 'theme=light&scroll=200', 'toast'],
  ['phone-light-solid', phone, 'theme=light&solid=1&scroll=420'],
  ['phone-dark-system', phone, 'theme=dark&section=system'],
  ['phone-light-agents', phone, 'theme=light&section=agents'],
  ['desktop-light', desk, 'theme=light'],
  ['desktop-dark', desk, 'theme=dark&scroll=240'],
  ['desktop-light-menu', desk, 'theme=light&open=more'],
  ['desktop-dark-context', desk, 'theme=dark', 'context'],
  ['desktop-light-sheet', desk, 'theme=light&open=sheet'],
  ['desktop-light-system', desk, 'theme=light&section=system'],
].filter(([label]) => label.includes(filter));

const engines = { chromium, webkit, iossim: chromium };
for (const name of which.split(',')) {
  const browser = await engines[name].launch();
  for (const [label, opts, qs, action] of shots) {
    const ctx = await browser.newContext({ ...opts, ...(name === 'iossim' && opts === phone ? { userAgent: IOS_UA } : {}) });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(`${base}?${qs}`);
    await page.waitForTimeout(1300);
    if (action === 'context') {
      const box = await page.locator('[data-context-card]').first().boundingBox();
      await page.mouse.click(box.x + box.width * 0.6, box.y + 50, { button: 'right' });
      await page.waitForTimeout(900);
    }
    if (action === 'toast') {
      await page.getByRole('button', { name: 'Later' }).first().click();
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: 'Later' }).nth(1).click();
      await page.waitForTimeout(1000);
    }
    await page.screenshot({ path: `${out}/${name}-${label}.png` });
    if (errors.length) console.log(name, label, 'errors:', errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  console.log(name, browser.version(), 'done');
  await browser.close();
}
