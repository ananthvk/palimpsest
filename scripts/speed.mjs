// Frame times and main-thread hot spots at phone size with a slowed processor. Usage: node scripts/speed.mjs [slowdown] [zoom] [speed] [year]
import { chromium } from 'playwright-core';
const [slow = 4, zoom = 9, speed = 8, year = 1100] = process.argv.slice(2).map(Number);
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
  await b.newContext({
    viewport: { width: 390, height: 844 },
    // Drawing is done by the processor here, so a small screen shows more of the other work. Set DPR=2.6 for a real phone.
    deviceScaleFactor: +(process.env.DPR ?? 1),
    hasTouch: true,
    isMobile: true,
  })
).newPage();
await p.goto('http://localhost:4173/');
await p.waitForFunction(() => window.elsewhen?.f);
await p.evaluate(y => {
  for (const mode of ['sandbox', 'gods']) localStorage.setItem(`elsewhen-hint-${mode}`, '1');
  const cfg = { seed: 77, w: 132, h: 82, shape: 'continents', land: 0.38 };
  window.elsewhen.start({ v: 1, cfg, acts: [], year: y, mode: 'sandbox' }, 'play');
}, year);
await p.waitForTimeout(500);
await p.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 90000 });
await p.evaluate(z => {
  const E = window.elsewhen;
  const c = E.f.cities.filter(c => !c.dead).sort((a, b) => b.pop - a.pop)[0];
  E.fly = { x: E.m.sx[c.cell], y: E.m.sy[c.cell], z };
  E.run(0);
}, zoom);
await p.waitForTimeout(5000);
const c = await p.context().newCDPSession(p);
await c.send('Emulation.setCPUThrottlingRate', { rate: slow });
await p.evaluate(s => {
  window.elsewhen.run(s);
  window.F = [];
  let l = performance.now();
  const f = n => {
    window.F.push(n - l);
    l = n;
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}, speed);
const y0 = await p.evaluate(() => window.elsewhen.f.year);
await c.send('Profiler.enable');
await c.send('Profiler.start');
const T = (type, x, y) =>
  c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
await T('touchStart', 300, 400);
const until = Date.now() + 6000;
for (let i = 0; Date.now() < until; i++) {
  await T('touchMove', 200 + 90 * Math.cos(i / 12), 400 + 60 * Math.sin(i / 12));
  await p.waitForTimeout(45);
}
await T('touchEnd');
const { profile } = await c.send('Profiler.stop');
const r = await p.evaluate(() => {
  const a = window.F.slice(3).sort((x, y) => x - y);
  return {
    frames: a.length,
    median: a[a.length >> 1],
    p95: a[Math.floor(a.length * 0.95)],
    worst: a.at(-1),
    year: window.elsewhen.f.year,
  };
});
console.log(
  `x${slow} slower, zoom ${zoom}: median ${r.median.toFixed(0)} ms, 95% ${r.p95.toFixed(0)}, worst ${r.worst.toFixed(0)}, ${r.frames} frames, ${r.year - y0} years`,
);
const self = new Map();
const by = new Map(profile.nodes.map(n => [n.id, n]));
let tot = 0;
profile.samples.forEach((id, i) => {
  const n = by.get(id).callFrame;
  const k = `${n.functionName || '(anonymous)'} ${n.url.split('/').pop()}:${n.lineNumber}:${n.columnNumber}`;
  self.set(k, (self.get(k) ?? 0) + profile.timeDeltas[i]);
  tot += profile.timeDeltas[i];
});
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 16)) {
  console.log(`${((100 * v) / tot).toFixed(1).padStart(5)}%  ${k}`);
}
await b.close();
