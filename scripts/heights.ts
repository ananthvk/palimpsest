// Follows the cities that are not on the ground: how many, how long they last and what is said about them.
// Usage: npx tsx scripts/heights.ts [seed=1] [years=2400] [nature: magic|wild]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

const [seed = '1', years = '2400', nature = 'magic'] = process.argv.slice(2);
const cfg: MapConfig = { seed: +seed, w: 132, h: 82, shape: 'continents', land: 0.38 };
cfg.nature = nature as MapConfig['nature'];
const w = createWorld(cfg);
const plain = (s: string) => s.replace(/\[\[\w\d+\|([^\]]+)\]\]/g, '$1');
const seen = new Set<string>();
const all: { kind: string; name: string; h: NonNullable<(typeof w.cities)[0]['high']> }[] = [];
for (let y = 0; y < +years; y++) {
  step(w);
  const ids = new Set(w.cities.filter(c => c?.high).map(c => c.id));
  for (const id of w.heights ?? []) {
    const c = w.cities[id];
    const key = `${id}-${c.high!.y}`;
    if (!seen.has(key)) {
      seen.add(key);
      all.push({ kind: c.high!.kind, name: c.name, h: c.high! });
    }
  }
  for (const e of w.out) {
    const about = [...e.s.matchAll(/\[\[t(\d+)\|/g)].some(q => ids.has(+q[1]));
    if (
      about &&
      /sky|rope|rock|below|under|mountain|hall|door|ice|herd|tree|sea|falls\.|hangs|basket|dig|shaft|vein|cellar/.test(
        e.s,
      )
    ) {
      console.log(`${e.y} [${e.i}] ${plain(e.s)}`);
    }
  }
  w.out.length = 0;
}
for (const a of all) {
  console.log(
    `${a.kind.padEnd(6)} ${a.name.padEnd(16)} ${a.h.y} to ${a.h.to ?? 'now'} ${a.h.end ?? ''} ${a.h.why} deep ${a.h.deep}${a.h.shut ? ` shut ${a.h.shut}` : ''}${a.h.back ? ` back ${a.h.back}` : ''}${a.h.free ? ` free ${a.h.free}` : ''}`,
  );
}
