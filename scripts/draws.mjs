// Counts what the map asks of the canvas in a frame, sheet by sheet, and how long the frame's script takes. Run it before and
// after a change to the drawing. The world is the same every time. Usage: node scripts/draws.mjs [year] [zoom,zoom,…] [out.png prefix]
// PHONE=1 looks through a phone. SLOW=4 slows the processor down four times.
import { MAPS } from './setup.ts';
import { openBrowser, tellErrors, worldReady } from './browser.mjs';

const [year = '1100', zooms = '9,16', out = ''] = process.argv.slice(2);
const SCREEN = process.env.PHONE
  ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
  : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 };
const browser = await openBrowser();
const page = await (await browser.newContext(SCREEN)).newPage();
tellErrors(page);

// Every call that leaves paint is counted, under the name of the sheet it lands on.
await page.addInitScript(() => {
  const SHEETS = ['land', 'soft', 'low', 'moving', 'top'];
  const COUNTED = [
    'fill',
    'stroke',
    'fillRect',
    'strokeRect',
    'fillText',
    'strokeText',
    'drawImage',
    'clearRect',
  ];
  window.calls = {};
  window.spent = 0;
  const sheetOf = canvas => {
    const map = canvas.parentElement;
    if (!map?.classList.contains('map')) return 'elsewhere';
    return SHEETS[[...map.querySelectorAll(':scope > canvas')].indexOf(canvas)];
  };
  for (const name of COUNTED) {
    const real = CanvasRenderingContext2D.prototype[name];
    CanvasRenderingContext2D.prototype[name] = function (...a) {
      const key = `${sheetOf(this.canvas)} ${name}`;
      window.calls[key] = (window.calls[key] ?? 0) + 1;
      return real.apply(this, a);
    };
  }
  const later = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = f =>
    later(t => {
      const t0 = performance.now();
      f(t);
      window.spent += performance.now() - t0;
    });
});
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
await worldReady(page);
if (process.env.SLOW) {
  const c = await page.context().newCDPSession(page);
  await c.send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW });
}
for (const zoom of zooms.split(',').map(Number)) {
  await page.evaluate(z => {
    const E = window.elsewhen;
    const big = E.f.cities.filter(c => !c.dead).sort((a, b) => b.pop - a.pop)[0];
    E.fly = { x: E.m.sx[big.cell], y: E.m.sy[big.cell], z };
    E.run(0);
  }, zoom);
  await page.waitForTimeout(6000);
  const seen = await page.evaluate(
    () =>
      new Promise(done => {
        const before = { ...window.calls };
        const spent = window.spent;
        setTimeout(() => {
          const calls = Object.entries(window.calls).map(([k, n]) => [k, n - (before[k] ?? 0)]);
          done({ calls: calls.filter(q => q[1]).sort((a, b) => b[1] - a[1]), ms: window.spent - spent });
        }, 4000);
      }),
  );
  const times = sheet => seen.calls.find(q => q[0] === `${sheet} clearRect`)?.[1] ?? 0;
  const frames = times('moving') || 1;
  console.log(
    `\nzoom ${zoom}: in 4 seconds the moving sheet was drawn ${times('moving')} times, towns and names ${times('top')}`,
  );
  console.log(`script ${(seen.ms / frames).toFixed(2)} ms a drawing`);
  for (const [k, n] of seen.calls) console.log(`${(n / frames).toFixed(1).padStart(8)} a drawing  ${k}`);
  if (out) await page.screenshot({ path: `${out}-${zoom}.png` });
}
await browser.close();
