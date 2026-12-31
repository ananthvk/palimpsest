// Runs one world of the suite and measures it. Part of a fixed suite: see bench/README.md before changing a letter here.
import { createHash } from 'node:crypto';
import { createWorld } from '../../src/sim/create';
import { step } from '../../src/sim/step';
import type { MapConfig } from '../../src/sim/terrain';
import type { Result, Suite, WorldPlan } from '../runs';
import { DRAMA, drama, measure, note, openDiary, portrait, variety } from './drama';
import { begin, close, EVERY, read } from './ledger';
import { ASIDE, grade, METRICS } from './metrics';
import { badNews, contradictions, runaway, sizes } from './nonsense';

/** What every number of this suite is called. */
export const SAYS: Record<string, string> = {
  ...Object.fromEntries([...METRICS, ...ASIDE, ...DRAMA].map(m => [m.key, m.says])),
  apart: 'how far a world is from the others of its kind',
};
/** Diversity: how different each world is from the others like it. Known only once all have run. */
export function together(results: Result[]) {
  for (const r of results) {
    if (!r.portrait) continue;
    const others = results.filter(o => o !== r && o.portrait && o.plan.nature === r.plan.nature && o.plan.years === r.plan.years);
    if (others.length) r.drama.apart = others.reduce((s, o) => s + variety([r.portrait!, o.portrait!]), 0) / others.length;
  }
}
/** Points that a world loses for each kind of nonsense. */
const NONSENSE = 4;

export function judge(plan: WorldPlan, map: Suite['map']): Result {
  const { seed, nature, years } = plan;
  const cfg = { seed, ...map, ...(nature === 'earth' ? {} : { nature }) } as unknown as MapConfig;
  const w = createWorld(cfg);
  const l = begin();
  const diary = openDiary();
  const nonsense: Result['nonsense'] = {};
  const tell = (what: string, example: string) => {
    (nonsense[what] ??= { n: 0, example: `in ${w.year}: ${example}` }).n++;
  };
  const marks: Record<string, number>[] = [];
  const end = createHash('sha1');
  const start = performance.now();
  while (w.year < years) {
    step(w);
    for (const e of w.out) {
      badNews(w, e, tell);
      note(diary, e);
      end.update(`${e.y}${e.k}${e.s}`);
    }
    w.out.length = 0;
    if (w.year % EVERY === 0) {
      read(w, l);
      measure(diary, w);
    }
    if (w.year % 20 === 0) contradictions(w, tell);
    if (w.year % Math.floor(years / 6) === 0) marks.push(sizes(w));
  }
  const ms = (performance.now() - start) / years;
  close(w, l);
  const numbers: Result['numbers'] = {};
  let [sum, weight] = [0, 0];
  for (const m of METRICS) {
    if (m.earthly && nature !== 'earth') continue;
    const g = grade(m, l);
    if (!g) continue;
    numbers[m.key] = g;
    sum += g.g * (m.weight ?? 1);
    weight += m.weight ?? 1;
  }
  // The first engines multiply smoke, towns and coins for a few centuries. That is history. Later it is a mistake.
  const calm = (l.firsts.steam ?? -Infinity) + (2 * years) / 6 < years;
  const wild = calm ? runaway(marks) : [];
  return {
    world: `${nature} ${seed}`,
    plan,
    score: (100 * sum) / weight - NONSENSE * (Object.keys(nonsense).length + wild.length),
    numbers,
    aside: Object.fromEntries(ASIDE.map(m => [m.key, m.of(l)])),
    drama: { ...drama(diary, years) },
    portrait: portrait(l, years),
    nonsense,
    runaway: wild,
    end: end.update(w.own.join()).digest('hex').slice(0, 12),
    ms,
  };
}
