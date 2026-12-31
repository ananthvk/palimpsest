// Towns of one world at an angle, the same towns in every row and a later year in each row. Shows whether building
// changes with time and differs between peoples.
// node scripts/angles.mjs <seed> <years, with commas> <out.png> [towns] [nature] [zoom]
import { build } from 'esbuild';
import { MAPS } from './setup.ts';
import { openBrowser, tellErrors } from './browser.mjs';

const [
  seed = '42',
  years = '600,1400,2000',
  out = '.shots/angles.png',
  towns = '4',
  nature = '',
  zoom = '2.2',
] = process.argv.slice(2);
const code = `
import { createWorld } from './src/sim/create';
import { step } from './src/sim/step';
import { cityNow } from './src/game/citylife';
import { plan } from './src/game/plan';
import { show, paintBuilt, paintGround } from './src/render/plan';
window.go = (seed, years, towns, nature, zoom) => {
  const w = createWorld({ seed, ...${JSON.stringify(MAPS.played)}, ...(nature ? { nature } : {}) });
  let chosen = null;
  const notes = [];
  for (const year of years) {
    while (w.year < year) { step(w); w.out.length = 0; }
    const living = w.cities.filter(c => c && !c.dead && c.built).sort((a, b) => b.pop - a.pop);
    // Large towns of different peoples say more than the largest ones, which are often neighbours.
    if (!chosen) {
      const peoples = new Set();
      chosen = living.filter(c => !peoples.has(w.cul[c.cell]) && peoples.add(w.cul[c.cell])).slice(0, towns).map(c => c.id);
    }
    for (const [k, id] of chosen.entries()) {
      const c = w.cities[id].dead ? living[k] : w.cities[id];
      const now = cityNow(w, c.id);
      const p = plan(now.plan);
      const s = show(p, now.life, now.plan.now, null);
      const W = Math.floor(2000 / towns) - 8;
      const H = Math.round(W * 0.72);
      const d = document.createElement('canvas');
      d.width = W;
      d.height = H;
      d.style.margin = '4px';
      const v = { x: 0, y: 0, z: (H / (2 * p.r + 30)) * zoom, W, H, k: 1, tilt: true };
      const over = document.createElement('canvas');
      over.width = W;
      over.height = H;
      const g = d.getContext('2d');
      const t = performance.now();
      paintGround(g, s, v);
      paintBuilt(over.getContext('2d'), s, v);
      const ms = Math.round(performance.now() - t);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(over, 0, 0);
      const style = w.styles[c.built.style - 1];
      const say = year + ' ' + c.name + ' ' + Math.round(c.pop) + 'k, era ' + now.life.era + ', ' + c.built.stuff + ', ' + style.name;
      g.fillStyle = 'rgba(255,255,255,.8)';
      g.fillRect(0, 0, W, 20);
      g.fillStyle = '#16313b';
      g.font = '600 13px sans-serif';
      g.fillText(say, 6, 14);
      notes.push(say + ' | ' + Object.values(style.genes).join(' ') + ' | ' + ms + ' ms');
      document.body.append(d);
    }
  }
  return notes;
};`;
const bundle = await build({
  stdin: { contents: code, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  write: false,
  format: 'iife',
});
const browser = await openBrowser(false);
const page = await browser.newPage({ viewport: { width: 2020, height: 900 } });
tellErrors(page);
await page.setContent('<body style="margin:0;background:#eef3ef;line-height:0"></body>');
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const notes = await page.evaluate(
  a => window.go(...a),
  [+seed, years.split(',').map(Number), +towns, nature, +zoom],
);
console.log(notes.join('\n'));
await page.screenshot({ path: out, fullPage: true });
await browser.close();
