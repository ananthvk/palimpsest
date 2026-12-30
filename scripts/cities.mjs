// Plans of several cities of one world on one sheet. node scripts/cities.mjs <seed> <year> <out.png> [columns] [skip]
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
const [seed = '42', year = '1500', out = '.shots/cities.png', cols = '3', skip = '0'] = process.argv.slice(2);
const code = `import { createWorld } from './src/sim/create'; import { step } from './src/sim/step'; import { planIn } from './src/game/view'; import { plan, alive } from './src/game/plan'; import { drawPlan, namePlan } from './src/render/plan';
window.go = (seed, year, cols, skip) => { const w = createWorld({ seed, w: 136, h: 86, shape: 'continents', land: 0.38 }); while (w.year < year) { step(w); w.out.length = 0; } const a = w.cities.filter(c => c && !c.dead).sort((x, y) => y.pop - x.pop), over = a.filter(c => c.over).slice(0, 1), dead = w.cities.filter(c => c && c.dead && c.peak > 25).slice(0, 1), pick = [a[0], a[1], a[3], a[8], a[20], a[45], a[90], ...over, ...dead].filter(Boolean).slice(skip); let ms = 0;
for (const c of pick) { const q = planIn(w, c), t = performance.now(), p = plan(q); ms = Math.max(ms, performance.now() - t); const d = document.createElement('canvas'), S = Math.floor(1500 / cols) - 8; d.width = S * 2; d.height = S * 1.5; d.style.cssText = 'margin:4px;width:' + S + 'px'; const g = d.getContext('2d'); g.scale(2, 2); const e = { x: 0, y: 0, z: (S * 0.75) / (2 * p.r + 30) }; drawPlan(g, p, S, S * 0.75, e, q.now, alive(q), -1, q.over ? plan(q.over) : null); namePlan(g, p, S, S * 0.75, e, q.now, 'Alegreya Sans, sans-serif'); g.font = '600 15px sans-serif'; g.textAlign = 'left'; g.fillStyle = '#16313b'; g.fillText(c.name + ' ' + Math.round(c.pop) + 'k, ' + c.founded + (c.dead ? ' dead ' + c.dead : '') + ', era ' + q.rings.map(r => r[2]).join(''), 8, 18); document.body.append(d); } return Math.round(ms); };`;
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
console.log('slowest plan', await p.evaluate(a => window.go(...a), [+seed, +year, +cols, +skip]), 'ms');
await p.screenshot({ path: out, fullPage: true });
await b.close();
