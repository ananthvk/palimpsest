// The map of the largest town in the real game, seen at an angle, with the page of the town and the page on building.
// Needs the preview server. node scripts/town.mjs <year> <out without ending> [phone] [seed]
import { MAPS } from './setup.ts';
import { openBrowser, tellErrors, worldReady } from './browser.mjs';

const [year = '1600', out = '.shots/town', size = 'wide', seed = '42'] = process.argv.slice(2);
const phone = size === 'phone';
const browser = await openBrowser();
const context = await browser.newContext(
  phone
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
    : { viewport: { width: 1366, height: 768 } },
);
const page = await context.newPage();
tellErrors(page);
await page.goto(process.env.URL ?? 'http://localhost:4173/');
await page.waitForFunction(() => window.elsewhen);
await page.evaluate(
  ([y, map, seed]) => {
    localStorage.setItem('elsewhen-hint-sandbox', '1');
    window.elsewhen.start({ v: 1, cfg: { seed, ...map }, acts: [], year: y, mode: 'sandbox' }, 'play');
  },
  [+year, MAPS.played, +seed],
);
await page.waitForTimeout(500);
await worldReady(page);
await page.evaluate(() => {
  const E = window.elsewhen;
  E.run(0);
  const [big] = E.f.cities.filter(c => !c.dead).sort((a, b) => b.pop - a.pop);
  E.select({ kind: 'city', id: big.id });
  E.bump();
});
await page.waitForTimeout(2500);
await page.screenshot({ path: `${out}-page.png` });
await page.evaluate(() => {
  const E = window.elsewhen;
  E.plan = E.f.cities.filter(c => !c.dead).sort((a, b) => b.pop - a.pop)[0].id;
  E.bump();
});
await page.locator('canvas.planc').waitFor();
const slant = page.getByRole('button', { name: 'At an angle' });
if ((await slant.getAttribute('aria-pressed')) === 'false') await slant.click();
// Closer, the way a finger or a wheel would do it.
const box = await page.locator('canvas.planc').boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
for (let k = 0; k < 6 && !phone; k++) await page.mouse.wheel(0, -200);
await page.waitForTimeout(2500);
await page.screenshot({ path: `${out}-angle.png` });
await browser.close();
