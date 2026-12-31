// Does every teller keep its promise? Plays the same worlds with each teller and puts side by side what filled them:
// events of each kind in a century, wars, realms, people. A row that is the same for all says that a teller changes nothing.
// Usage: npx tsx scripts/tellers.ts [years=1500] [seeds=1,2] [teller,teller…=all]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { fork } from 'node:child_process';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { TELLERS, cleanTeller, type TellerKey } from '../src/sim/tellers';
import type { MapConfig } from '../src/sim/terrain';

if (!process.send) keepPrinted('tellers', `What each storyteller changes: ${process.argv.slice(2).join(' ')}`);

type Row = Record<string, number>;

/** One world, told by one teller, in numbers for each century. */
function play(teller: string, seed: number, years: number): Row {
  const cfg: MapConfig = { seed, ...MAPS.score, teller: cleanTeller(teller) };
  const w = createWorld(cfg);
  const row: Row = {};
  const add = (key: string, by: number) => (row[key] = (row[key] ?? 0) + by);
  const from = 200;
  const spans = years - from;
  while (w.year < years) {
    step(w);
    if (w.year > from) {
      for (const e of w.out) {
        if (e.i < 1) continue;
        add(`event ${e.k}`, 100 / spans);
        if (e.i >= 3) add('great events', 100 / spans);
      }
      const total = w.stats.pop || 1;
      const largest = Math.max(...w.alive.map(id => w.pol[id].pop));
      add('wars at a time', w.stats.wars / spans);
      add('realms at a time', w.alive.length / spans);
      add('largest realm, % of people', (100 * largest) / total / spans);
    }
    w.out.length = 0;
  }
  row['people at the end, millions'] = w.stats.pop / 1000;
  row['techs at the end'] = w.stats.techs;
  return row;
}

const [mode, ...rest] = process.argv.slice(2);
if (mode === 'child') {
  process.send!(play(rest[0], +rest[1], +rest[2]));
} else {
  const years = +(mode ?? 1500);
  const seeds = (rest[0] ?? '1,2').split(',').map(Number);
  const tellers = (rest[1]?.split(',') ?? Object.keys(TELLERS)) as TellerKey[];
  const jobs = tellers.flatMap(teller => seeds.map(seed => ({ teller, seed })));
  const found = new Map<string, Row[]>();
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { teller, seed } = job;
      const row = await new Promise<Row>((done, fail) => {
        const child = fork(process.argv[1], ['child', teller, String(seed), String(years)]);
        child.once('message', m => done(m as Row));
        child.once('exit', code => code && fail(new Error(`${teller} ${seed} stopped with ${code}`)));
      });
      found.set(teller, [...(found.get(teller) ?? []), row]);
    }
  };
  await Promise.all([work(), work(), work()]);
  const keys = [...new Set([...found.values()].flat().flatMap(r => Object.keys(r)))].sort();
  const mean = (teller: string, key: string) => {
    const rows = found.get(teller) ?? [];
    return rows.reduce((sum, r) => sum + (r[key] ?? 0), 0) / Math.max(1, rows.length);
  };
  console.log(' '.repeat(30) + tellers.map(t => t.slice(0, 11).padStart(12)).join(''));
  for (const key of keys) {
    console.log(key.padEnd(30) + tellers.map(t => mean(t, key).toFixed(1).padStart(12)).join(''));
  }
}
