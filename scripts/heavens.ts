// What peoples make of the sky: figures, calendars and signs over a whole history.
// NATURE=magic|wild picks the kind of world. Usage: tsx scripts/heavens.ts <seed> <years>
import { buildMap, type MapConfig } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { freeze, thaw } from '../src/sim/snapshot';
import { heavens } from '../src/sim/heavens';
import { figuresOf } from '../src/sim/figures';
import {
  calendarDate,
  calendarOf,
  howItCounts,
  layoutOf,
  monthsOf,
  newYear,
  weekOf,
} from '../src/sim/calendar';
import { heavensOf } from '../src/sim/sky';
const seed = +(process.argv[2] ?? 42);
const years = +(process.argv[3] ?? 1500);
const cfg: MapConfig = {
  seed,
  w: 176,
  h: 110,
  shape: 'continents',
  land: 0.38,
  ...(process.env.NATURE ? { nature: process.env.NATURE as 'magic' } : {}),
};
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const w = createWorld(cfg, buildMap(cfg));
const count = [0, 0, 0, 0];
let ms = 0;
for (let y = 0; y < years; y++) {
  // Every tenth year the sky is measured on a copy, so that the history itself is not disturbed.
  if (y % 100 < 10) {
    const c = thaw(freeze(w), w.m);
    c.year++;
    const t = performance.now();
    heavens(c);
    ms += performance.now() - t;
  }
  step(w);
  for (const e of w.out) {
    if (!/\b(sun|star|stars|comet|calendar|eclipse|moon|moons|sky|astrolog|astronom)/i.test(e.s)) continue;
    count[e.i]++;
    if (e.i) console.log(`${e.y}`.padStart(5), e.i, plain(e.s));
  }
  w.out.length = 0;
}
console.log('by importance', count.join('/'), ' cost', (ms / (years / 10)).toFixed(3), 'ms a year');
const h = heavensOf(cfg);
for (const c of w.cultures
  .filter(c => c && !c.died)
  .sort((a, b) => b.pop - a.pop)
  .slice(0, 5)) {
  const cal = calendarOf(w, c)!;
  console.log(
    `\n== ${c.name}, knows ${c.stars!.know.toFixed(1)}, foretold ${c.stars!.told}, sun ${c.stars!.sun}. Band: ${c.stars!.band.join('. ')}`,
  );
  for (const f of figuresOf(w, c)) {
    console.log(
      `  ${f.name}, ${f.gloss} [${f.lines.length}] ${f.since}${f.of ? ` from ${w.cultures[f.of].name}` : ''}: ${f.tale}. ${plain(f.why)}`,
    );
  }
  const d = calendarDate(w, c)!;
  console.log(
    ` ${cal.kind}/${cal.years}/${cal.level} by ${w.cultures[cal.by].name} ${cal.y}: ${plain(d.say)}, day ${d.day} of ${d.month}. ${howItCounts(w, cal)} New year: ${newYear(cal, h)}. Slip ${cal.slip.toFixed(1)}, mended ${cal.mended.join(' ')} err ${layoutOf(cal, h).err.toFixed(4)}`,
  );
  console.log(
    `  ${monthsOf(w, cal, c)
      .map(m => `${m.name} (${m.gloss}, ${m.days})`)
      .join(', ')}. Week ${JSON.stringify(weekOf(w, cal))}`,
  );
}
const kinds: Record<string, number> = {};
for (const c of w.heavens!.cals) kinds[`${c.kind}/${c.years}`] = (kinds[`${c.kind}/${c.years}`] ?? 0) + 1;
console.log('\ncalendars ever', kinds, 'posts', w.heavens!.posts.length, 'cultures', w.cultures.length);
console.log(
  Object.entries(w.firsts)
    .filter(([k]) => /astro|observ|eclipse|sun|calendar/.test(k))
    .join(' '),
);
