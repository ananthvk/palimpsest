// Plans of several cities of one world on one sheet, with their people in the streets.
// node scripts/cities.mjs <seed> <year> <out.png> [columns] [skip] [nature] [zoom] [hour 0 to 24] [how many]
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
const [
  seed = '42',
  year = '1500',
  out = '.shots/cities.png',
  cols = '3',
  skip = '0',
  nature = '',
  zoom = '1',
  hour = '11',
  most = '9',
] = process.argv.slice(2);
const code = `
import { createWorld } from './src/sim/create';
import { step } from './src/sim/step';
import { cityNow } from './src/game/citylife';
import { plan } from './src/game/plan';
import { show, paintBuilt, paintGround, namePlan } from './src/render/plan';
import { Crowd } from './src/render/city/crowd';
window.go = (seed, year, cols, skip, nature, zoom, hour, most) => {
  const w = createWorld({ seed, w: 136, h: 86, shape: 'continents', land: 0.38, ...(nature ? { nature } : {}) });
  while (w.year < year) { step(w); w.out.length = 0; }
  const a = w.cities.filter(c => c && !c.dead).sort((x, y) => y.pop - x.pop);
  const over = a.filter(c => c.over).slice(0, 1);
  const dead = w.cities.filter(c => c && c.dead && c.peak > 25).slice(0, 1);
  const pick = [a[0], a[1], a[3], a[8], a[20], a[45], a[90], ...over, ...dead].filter(Boolean).slice(skip, skip + most);
  let ms = 0;
  for (const c of pick) {
    const n = cityNow(w, c.id);
    const t = performance.now();
    const p = plan(n.plan);
    const s = show(p, n.life, n.plan.now, n.plan.over ? plan(n.plan.over) : null);
    const d = document.createElement('canvas');
    const S = Math.floor(1500 / cols) - 8;
    d.width = S * 2;
    d.height = S * 1.5;
    d.style.cssText = 'margin:4px;width:' + S + 'px';
    const g = d.getContext('2d');
    const H = S * 0.75;
    const v = { x: 0, y: 0, z: (H / (2 * p.r + 30)) * zoom, W: S, H, k: 2 };
    const over = document.createElement('canvas');
    over.width = d.width;
    over.height = d.height;
    paintGround(g, s, v);
    paintBuilt(over.getContext('2d'), s, v);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(over, 0, 0);
    const crowd = new Crowd(s, 300);
    for (let i = 0; i < 400; i++) crowd.tick(0.05);
    crowd.draw(g, v, hour > 6 && hour < 18 ? 0 : 1);
    namePlan(g, s, v, 'sans-serif');
    ms = Math.max(ms, performance.now() - t);
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.font = '600 15px sans-serif';
    g.textAlign = 'left';
    g.fillStyle = '#16313b';
    g.fillText(c.name + ' ' + Math.round(c.pop) + 'k, ' + c.founded + (c.dead ? ' dead ' + c.dead : '') + ', era ' + n.life.era, 8, 18);
    document.body.append(d);
  }
  return Math.round(ms);
};`;
const r = await build({
  stdin: { contents: code, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  write: false,
  format: 'iife',
});
const b = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
});
const p = await b.newPage({ viewport: { width: 1520, height: 900 } });
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.setContent('<body style="margin:0;background:#eef3ef"></body>');
await p.addScriptTag({ content: r.outputFiles[0].text });
console.log(
  'slowest plan',
  await p.evaluate(a => window.go(...a), [+seed, +year, +cols, +skip, nature, +zoom, +hour, +most]),
  'ms',
);
await p.screenshot({ path: out, fullPage: true });
await b.close();
