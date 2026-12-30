// Takes each setting of the world builder to both ends and lets four centuries pass. Do people live, and does it matter?
// Usage: npx tsx scripts/extremes.ts [years=400] [part=0] [of=1] [nature]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { DIALS, DIAL_KEYS, type Make } from '../src/sim/make';
import type { MapConfig } from '../src/sim/terrain';

const [years = '400', part = '0', of = '1', nature] = process.argv.slice(2);
const cfg = (make?: Make): MapConfig => ({
  seed: 7,
  w: 100,
  h: 64,
  shape: 'continents',
  land: 0.38,
  ...(nature ? { nature: nature as 'wild' } : {}),
  ...(make ? { make } : {}),
});
function live(name: string, c: MapConfig) {
  const w = createWorld(c);
  const news: Record<string, number> = {};
  for (let y = 0; y < +years; y++) {
    step(w);
    for (const e of w.out) news[e.k] = (news[e.k] ?? 0) + 1;
    w.out.length = 0;
  }
  let pop = 0;
  let green = 0;
  for (const i of w.m.landCells) {
    pop += w.pop[i];
    if (w.m.fert[i] > 0.3) green++;
  }
  const know = Object.keys(w.firsts).length;
  console.log(
    `${name.padEnd(22)} land ${String(w.m.landCells.length).padStart(4)} fertile ${String(Math.round((100 * green) / w.m.landCells.length)).padStart(3)}%  people ${(pop / 1000).toFixed(1).padStart(6)}m  realms ${String(w.alive.length).padStart(3)}  ideas ${know}  nature news ${news.nature ?? 0}  wars ${w.wars.length - 1}`,
  );
}
if (part === '0') live('usual', cfg());
DIAL_KEYS.forEach((k, i) => {
  if (i % +of !== +part) return;
  for (const v of [DIALS[k][0], DIALS[k][1]]) live(`${k} ${v}`, cfg({ [k]: v }));
});
