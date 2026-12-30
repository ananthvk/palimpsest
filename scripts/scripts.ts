// The letters of every people of a world on one sheet. npx tsx scripts/scripts.ts <seed> <years> <out.html>
import { writeFileSync } from 'node:fs';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { lore } from '../src/game/lore';
import { hand, page } from '../src/game/glyphs';
const [s, y] = process.argv.slice(2).map(Number);
const w = createWorld({ seed: s, w: 136, h: 86, shape: 'continents', land: 0.38 });
const said: string[] = [];
while (w.year < y) {
  step(w);
  for (const e of w.out) {
    if (/letters|writing|to write|could read/.test(e.s)) {
      said.push(`${e.y} ${e.s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1')}`);
    }
  }
  w.out.length = 0;
}
const o: string[] = [];
for (const c of w.cultures) {
  if (!c?.scr) continue;
  const h = hand(c.scr);
  const l = lore(w, c.id).song?.lines.map(x => x[0].replace(/[?.,]/g, '')) ?? [c.name];
  const p = page(h, l, 14, 10);
  o.push(
    `<div style="width:360px;margin:12px"><b>${c.name}</b> ${h.kind} ${h.pen} ${h.dir} ${c.scr.how} ${c.scr.chain.length}<br><svg viewBox="-.2 ${-p.top - 0.1} ${p.w + 0.4} ${p.h + 0.4}" width="${Math.min(360, p.w * 23)}"><path d="${p.d}" fill="#16313b"/></svg></div>`,
  );
}
console.log(said.join('\n'));
console.log(w.cultures.filter(c => c?.scr).length, 'of', w.cultures.length - 1, 'write');
writeFileSync(
  process.argv[4],
  `<body style="background:#eef3ef;font:15px sans-serif;display:flex;flex-wrap:wrap">${o.join('')}`,
);
