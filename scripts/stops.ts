// Does a world whose knowledge stops go stale? npx tsx scripts/stops.ts <seed> <years> <until 0..10 | steam | green | -> [nature]
import { createWorld } from '../src/sim/create';
import type { Age, RoadKey } from '../src/sim/ages';
import type { NatureKind } from '../src/sim/nature';
import { step } from '../src/sim/step';
import { ERAS, TECHS, bitcount, has } from '../src/sim/tech';

const [seed, years, what = '-'] = [+process.argv[2], +process.argv[3], process.argv[4]];
const nature = process.argv[5] as NatureKind | undefined;
const age: Age | undefined =
  what === '-'
    ? undefined
    : Number.isInteger(+what)
      ? { until: +what, from: Math.max(0, +what - 1) }
      : { road: what as RoadKey };
const cfg = { seed, shape: 'continents' as const, w: 88, h: 56, land: 0.38, age, nature };
const w = createWorld(cfg);
const heard = new Map<string, number>();
let events = 0;
let fresh = 0;
let wars = w.wars.length;
let realms = w.pol.length;
let faiths = w.religions.length;
let heavy = 0;
while (w.year < years) {
  step(w);
  for (const e of w.out) {
    if (e.i < 1) continue;
    events++;
    if (e.i > 1) heavy++;
    // The names are taken out, so that the same line about somebody else counts as the same line.
    const line = e.s.replace(/\[\[.*?\]\]|[A-Z][\p{L}’'-]+|\d+/gu, '_');
    heard.set(line, (heard.get(line) ?? 0) + 1);
    if (heard.get(line) === 1) fresh++;
  }
  w.out.length = 0;
  if (w.year % 500) continue;
  const most = Math.max(0, ...w.alive.map(i => w.pol[i].cells)) / w.m.landCells.length;
  console.log(
    `${w.year}: ${Math.round(w.stats.pop / 1000)}M people, ${w.alive.length} realms, largest ${Math.round(most * 100)}%, ` +
      `${w.pol.length - realms} new realms, ${w.wars.length - wars} wars, ${w.religions.length - faiths} new faiths, ` +
      `${heavy} large events, ${Math.round((100 * fresh) / Math.max(1, events))}% of ${events} lines not heard before`,
  );
  [events, fresh, heavy, wars, realms, faiths] = [0, 0, 0, w.wars.length, w.pol.length, w.religions.length];
}
const at = [...w.m.landCells].sort(
  (a, b) => bitcount(w.k0[b]) + bitcount(w.k1[b]) - bitcount(w.k0[a]) - bitcount(w.k1[a]),
)[0];
const known = TECHS.filter(t => has(w.k0[at], w.k1[at], t.id));
console.log(
  `The best informed know ${known.length} things, the last being ${known
    .slice(-6)
    .map(t => `${t.name} (${ERAS[t.era]})`)
    .join(', ')}`,
);
