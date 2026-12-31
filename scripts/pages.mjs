// Pictures of the encyclopedia. node scripts/pages.mjs <earth|magic|wild> <sandbox|pantheon|oracle> <year> <wide|phone> [seed]
import { SAY } from '../src/words/screen.ts';
import { startWorld, openBrowser, tellErrors } from './browser.mjs';
const [kind = 'wild', mode = 'sandbox', year = '600', size = 'wide', seed = '77'] = process.argv.slice(2);
const phone = size === 'phone';
const out = t => `.shots/ency-${kind}-${mode}-${size}-${t}.png`;
const b = await openBrowser();
const p = await (
  await b.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
      : { viewport: { width: 1366, height: 768 } },
  )
).newPage();
tellErrors(p);
await p.goto(process.env.URL ?? 'http://localhost:4173/');
await p.waitForTimeout(1500);
await startWorld(p, { kind, mode, seed });
await p.waitForTimeout(800);
if (mode === 'pantheon') {
  const c = p.locator('.cards button, .choice button, .right button').first();
  await p.evaluate(() => window.elsewhen.choose?.(window.elsewhen.f.cards[0].id, 'Testa'));
  await p.waitForTimeout(500);
  void c;
}
const ok = p.getByRole('button', { name: SAY.gotIt });
if (await ok.count()) await ok.first().click();
await p.evaluate(() => window.elsewhen.run(60));
await p.waitForFunction(y => window.elsewhen.f.year >= y, +year, { timeout: 100000 });
await p.evaluate(() => window.elsewhen.run(0));
await p.getByRole('button', { name: SAY.encyclopedia }).click();
await p.waitForTimeout(1200);
await p.screenshot({ path: out('world') });
const picker = p.locator('.tabpick select');
const tabs = await picker.locator('option').allTextContents();
for (const t of tabs.slice(1)) {
  // The list is there on a wide screen too, only hidden.
  await picker.selectOption({ label: t }, { force: true });
  await p.waitForTimeout(500);
  const c = p.locator('.plate:not(:disabled)');
  if (await c.count()) {
    await c.nth(Math.min(1, (await c.count()) - 1)).click();
    await p.waitForTimeout(500);
  }
  await p.screenshot({ path: out(t.toLowerCase().split(' ')[0]) });
}
console.log(tabs.join(' | '), 'pages', await p.evaluate(() => window.elsewhen.pages.met.size));
await b.close();
