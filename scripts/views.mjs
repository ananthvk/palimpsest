// A picture of every map view of one late world, all on one sheet, to see which of them are crowded.
// Usage: npx tsx scripts/views.mjs [year] [zooms, such as 3,9,20] [out.png] [phone] [views, such as land,climate]
import { MAPS } from './setup.ts';
import { openBrowser, tellErrors } from './browser.mjs';
import { MODES } from '../src/render/paint.ts';

const [year = '5000', zooms = '9', out = '.shots/views.png', size = 'wide', only = ''] =
  process.argv.slice(2);
const phone = size === 'phone';
const browser = await openBrowser();
const page = await browser.newPage({
  viewport: phone ? { width: 390, height: 844 } : { width: 1100, height: 700 },
});
tellErrors(page);
await page.goto(process.env.URL ?? 'http://localhost:4173/');
await page.waitForFunction(() => window.elsewhen);
await page.evaluate(
  ([y, map]) => {
    localStorage.setItem('elsewhen-hint-sandbox', '1');
    window.elsewhen.start({ v: 1, cfg: { seed: 77, ...map }, acts: [], year: y, mode: 'sandbox' }, 'play');
  },
  [+year, MAPS.score],
);
await page.waitForTimeout(500);
// Thousands of years take minutes, longer than `worldReady` waits.
await page.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 900000 });
await page.evaluate(() => window.elsewhen.run(0));
const shots = [];
const wanted = MODES.filter(q => !only || only.split(',').includes(q.key));
for (const z of zooms.split(',').map(Number)) {
  // Near the greatest town.
  await page.evaluate(z => {
    const E = window.elsewhen;
    const [big] = E.f.cities.filter(c => !c.dead).sort((a, b) => b.pop - a.pop);
    E.fly = { x: E.m.sx[big.cell], y: E.m.sy[big.cell], z };
  }, z);
  await page.waitForTimeout(3500);
  for (const { key, name } of wanted) {
    await page.evaluate(k => window.elsewhen.setMode(k), key);
    await page.waitForTimeout(700);
    const shot = await page.screenshot({ type: 'jpeg', quality: 80 });
    shots.push([`${name}, zoom ${z}`, shot.toString('base64')]);
  }
}
const columns = phone ? 6 : 3;
const wide = phone ? 260 : 620;
await page.setViewportSize({ width: columns * (wide + 6), height: 400 });
await page.setContent(
  `<body style="margin:0;display:grid;grid-template-columns:repeat(${columns},${wide}px);gap:6px;font:16px sans-serif">${shots
    .map(([name, b]) => `<div>${name}<br><img width=${wide} src="data:image/jpeg;base64,${b}"></div>`)
    .join('')}`,
);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
