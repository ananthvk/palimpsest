// Pictures of the encyclopedia. node scripts/pages.mjs <earth|magic|wild> <sandbox|pantheon|oracle> <year> <wide|phone> [seed]
import { SAY } from '../src/words/screen.ts';
import { chromium } from 'playwright-core';
const [kind = 'wild', mode = 'sandbox', year = '600', size = 'wide', seed = '77'] = process.argv.slice(2);
const phone = size === 'phone';
const out = t => `.shots/ency-${kind}-${mode}-${size}-${t}.png`;
const b = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});
const p = await (
  await b.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
      : { viewport: { width: 1366, height: 768 } },
  )
).newPage();
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.goto(process.env.URL ?? 'http://localhost:4173/');
await p.waitForTimeout(1500);
await p.getByRole('radio', { name: { earth: 'Earth', magic: /magic/, wild: /nothing/ }[kind] }).click();
await p.getByLabel(SAY.seed).first().fill(seed);
await p
  .getByRole('button', { name: { sandbox: /Sandbox/, pantheon: /Pantheon/, oracle: /The Oracle/ }[mode] })
  .first()
  .click();
await p.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 90000 });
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
const tabs = await p.locator('.ency nav button').allTextContents();
for (const t of tabs.slice(1)) {
  await p.locator('.ency nav button', { hasText: t }).first().click();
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
