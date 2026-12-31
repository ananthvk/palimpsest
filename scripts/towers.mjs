// Every kind of tower and town on one sheet: a row for each outline, with roofs, patterns, materials and fashions mixed.
// The lower half shows small towns of one style as the pages about building show them.
// node scripts/towers.mjs <out.png>
import { build } from 'esbuild';
import { openBrowser, tellErrors } from './browser.mjs';

const [out = '.shots/towers.png'] = process.argv.slice(2);
const code = `
import { PARTS } from './src/sim/building/shapes';
import { painted } from './src/game/looks';
import { cover } from './src/render/city/roofing';
import { square } from './src/render/city/blocks';
import { sample } from './src/render/city/sample';
import { up } from './src/render/city/tilt';
import { hex } from './src/render/city/tint';
import { tower } from './src/render/city/towers';
const HUES = [0xb5473a, 0x2f6f8a, 0xd0a03a, 0x4f7f4a, 0x8a4f7a, 0x3a4a6a, 0xc9713f];
const FRAMES = ['concrete', 'glass', 'framed', 'pressed', 'printed'];
const HOUSES = ['mud', 'wood', 'stone', 'brick', 'glass', 'framed', 'pressed', 'printed', 'marble'];
const of = (part, k) => Object.keys(PARTS[part])[k % Object.keys(PARTS[part]).length];
const look = (k, tower, stuffs) => {
  const style = {
    name: '', hue: HUES[k % 7], dress: ((k * 37) % 100) / 100, second: k % 3 ? undefined : HUES[(k + 3) % 7],
    genes: { roof: of('roof', k), door: of('door', k * 3), tower, plan: of('plan', k * 5), trim: of('trim', k * 7) },
  };
  const stuff = stuffs[k % stuffs.length];
  return { ...style, stuff, wall: painted(stuff, style), era: 2 + (k % 9) };
};
const sheet = (W, H) => {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  document.body.append(c);
  return c.getContext('2d');
};
window.go = () => {
  const kinds = Object.keys(PARTS.tower);
  const g = sheet(1800, kinds.length * 190);
  const z = 13;
  kinds.forEach((kind, row) => {
    for (let k = 0; k < 14; k++) {
      const l = look(k + row * 14, kind, FRAMES);
      g.setTransform(z, 0, 0, z, 70 + k * 125, 165 + row * 190);
      tower({ g, z }, square([0, 0], 1.5), 8, l, cover(l, hex('#c26a49')), 0.1 + (k % 3) * 0.2);
    }
  });
  for (let k = 0; k < 18; k++) sample(sheet(300, 200), look(k * 11 + 3, kinds[k % 7], HOUSES), 300, 200, k % 4 === 0);
};`;
const bundle = await build({
  stdin: { contents: code, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  write: false,
  format: 'iife',
});
const browser = await openBrowser(false);
const page = await browser.newPage({ viewport: { width: 1800, height: 900 } });
tellErrors(page);
await page.setContent('<body style="margin:0;background:#e9ead8;line-height:0"></body>');
await page.addScriptTag({ content: bundle.outputFiles[0].text });
await page.evaluate(() => window.go());
await page.screenshot({ path: out, fullPage: true });
await browser.close();
