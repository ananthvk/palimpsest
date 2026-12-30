// The letters of every people of a world on one sheet, each on the thing it is written on, and how some signs changed.
// npx tsx scripts/scripts.ts <seed> <years> <out.html> [magic|wild]
import { writeFileSync } from 'node:fs';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { natureOf, type NatureKind } from '../src/sim/nature';
import { surfaces } from '../src/sim/surfaces';
import { lore } from '../src/game/lore';
import { drawSign, hand, page, pictured } from '../src/game/glyphs';
import { rulesOf } from '../src/sim/surfaces';
import { slate, slateSvg } from '../src/render/slate';
const [seed, years, out, nature] = process.argv.slice(2);
const cfg = { seed: +seed, w: 136, h: 86, shape: 'continents' as const, land: 0.38 };
const w = createWorld(nature ? { ...cfg, nature: nature as NatureKind } : cfg);
const said: string[] = [];
while (w.year < +years) {
  step(w);
  for (const e of w.out) {
    if (/letters|writing on|to write|could read|paper|in writing/.test(e.s)) {
      said.push(`${e.y} ${e.s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1')}`);
    }
  }
  w.out.length = 0;
}
const n = natureOf(w.cfg, w.m);
const o: string[] = [];
for (const c of w.cultures) {
  if (!c?.scr) continue;
  const s = c.scr;
  const h = hand(s, n);
  const l = lore(w, c.id).song?.lines.map(x => x[0].replace(/[?.,]/g, '')) ?? [c.name];
  const p = page(h, l, 14, 10);
  const pic = slateSvg(slate(h.on, p, h.dir === 'down', s.seed ^ c.id), p, 380);
  const tree = ['k', 'm', 't', 's']
    .map(t => {
      const row = s.steps.map((_, i) => drawSign(h.then(t, i + 1), h.rulesAt[i]));
      const first = drawSign(h.then(t, 0), { ...rulesOf(surfaces(n).get('metal')!) });
      return `<div>${pictured(h, t)?.what ?? '?'} ${[first, ...row].map(d => `<svg viewBox="-.3 -.3 1.5 1.6" width="42"><path d="${d}"/></svg>`).join(' ')} ${t}</div>`;
    })
    .join('');
  o.push(
    `<div style="width:390px;margin:10px"><b>${c.name}</b> ${h.kind} ${h.dir} ${s.how}<br>${s.steps.map(q => `${q.y} ${q.on}`).join(' > ')}<br>${pic}${tree}</div>`,
  );
}
console.log(said.join('\n'));
console.log(w.cultures.filter(c => c?.scr).length, 'of', w.cultures.length - 1, 'write');
writeFileSync(
  out,
  `<body style="background:#e1eae6;font:14px sans-serif;display:flex;flex-wrap:wrap">${o.join('')}`,
);
