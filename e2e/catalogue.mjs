// Full-page screenshots of the catalogue: node e2e/catalogue.mjs [out-dir]
import { chromium } from 'playwright';
const [, , out = 'shots'] = process.argv;
const browser = await chromium.launch();
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto('http://localhost:4320/');
  await page.emulateMedia({ colorScheme: theme });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/catalogue-${theme}.png`, fullPage: true });
  await page.close();
}
await browser.close();
