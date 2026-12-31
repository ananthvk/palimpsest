// One picture of one moment. NATURE=magic or wild picks the kind of world. Usage: node scripts/look.mjs <sandbox|pantheon|oracle> <year> <out.png> [phone|wide] [zoom] [seed] [js to run first]
import { SAY } from '../src/words/screen.ts';
import { chromium } from 'playwright-core';
const [
  mode = 'sandbox',
  year = '600',
  out = '.shots/look.png',
  size = 'wide',
  zoom = '0',
  seed = '77',
  js = '',
] = process.argv.slice(2);
const phone = size === 'phone';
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
await p.waitForTimeout(2000);
if (year === '0') {
  await p.screenshot({ path: out });
  await b.close();
  process.exit();
}
if (process.env.NATURE) {
  await p.getByRole('radio', { name: { magic: /magic/, wild: /nothing/ }[process.env.NATURE] }).click();
}
await p.getByLabel(SAY.seed).first().fill(seed);
await p
  .getByRole('button', { name: { sandbox: /Sandbox/, pantheon: /Pantheon/, oracle: /The Oracle/ }[mode] })
  .first()
  .click();
await p.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 90000 });
await p.waitForTimeout(1200);
const ok = p.getByRole('button', { name: SAY.gotIt });
if (await ok.count()) await ok.first().click();
await p.evaluate(() => window.elsewhen.run(400));
await p.waitForFunction(y => window.elsewhen.f.year >= y, +year, { timeout: 110000 });
await p.evaluate(() => window.elsewhen.run(0));
if (js) await p.evaluate(js);
if (+zoom) {
  await p.evaluate(z => {
    const E = window.elsewhen;
    const c = E.f.cities.filter(c => !c.dead).sort((a, b) => b.pop - a.pop)[0];
    if (c) E.fly = { x: E.m.sx[c.cell], y: E.m.sy[c.cell], z };
    E.bump();
  }, +zoom);
  await p.waitForTimeout(9000);
} else await p.waitForTimeout(2500);
await p.screenshot({ path: out });
console.log('year', await p.evaluate(() => window.elsewhen.f.year));
await b.close();
