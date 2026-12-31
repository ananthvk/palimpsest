// Runs many worlds side by side and reports every number that has left its sensible range.
// Usage: npx tsx scripts/stability.ts [first seed=1] [seeds=4] [years=2000] [natures=earth,magic,wild,fantasy,creatures] [at once=3]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { fork } from 'node:child_process';
import { createWorld } from '../src/sim/create';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';
import type { World } from '../src/sim/types';

if (!process.send) keepPrinted('stability', `Many worlds side by side, what is out of range: ${process.argv.slice(2).join(' ')}`);

interface Report {
  name: string;
  /** Largest realm's share of all owned land, in percent, every two centuries. */
  top: number[];
  realms: number[];
  /** People, in millions. */
  people: number[];
  ms: number;
  worstMs: number;
  /** Events a year. */
  news: number;
  /** Of the events of the last 500 years, the percentage whose wording was already used in this world. */
  stale: number;
  /** The three wordings used most, and how often. */
  worn: string[];
  mostUsed: number;
  years: number;
  /** Places where a number is not a number. */
  broken: string[];
  replay: boolean;
  /** The most trade that any town had. Above a few thousand something feeds on itself. */
  market: number;
}

/** An event's wording without its names and numbers. */
const wording = (s: string) => s.replace(/\[\[[^\]]*\]\]/g, '@').replace(/\d[\d,.]*/g, '#');

/** Looks through everything a world holds for numbers that are not numbers. */
function broken(x: unknown, path: string, out: string[], seen = new Set<unknown>(), depth = 0) {
  if (out.length > 5 || depth > 9) return;
  if (typeof x === 'number') {
    if (Number.isNaN(x)) out.push(path);
    return;
  }
  if (!x || typeof x !== 'object' || seen.has(x)) return;
  seen.add(x);
  if (ArrayBuffer.isView(x)) {
    const a = x as unknown as Float64Array;
    if ((x instanceof Float32Array || x instanceof Float64Array) && a.some(v => !Number.isFinite(v))) {
      out.push(path);
    }
    return;
  }
  const inside = x instanceof Map ? [...x] : Object.entries(x);
  for (const [k, v] of inside) if (k !== 'm') broken(v, `${path}.${k}`, out, seen, depth + 1);
}

/** Checks that a world put away and taken out again goes on exactly like the one that was not. */
function replays(w: World): boolean {
  const twin = thaw(freeze(w), w.m);
  for (let i = 0; i < 25; i++) {
    step(w);
    step(twin);
    const mine = w.out.map(e => e.s).join();
    const its = twin.out.map(e => e.s).join();
    if (mine !== its) return false;
    w.out.length = twin.out.length = 0;
  }
  return w.rng === twin.rng && w.own.join() === twin.own.join() && w.pop.join() === twin.pop.join();
}

function watch(seed: number, nature: string, years: number): Report {
  const cfg: MapConfig = { seed, ...MAPS.score };
  if (nature !== 'earth') cfg.nature = nature as MapConfig['nature'];
  const w = createWorld(cfg);
  const r: Report = {
    name: `${nature} ${seed}`,
    top: [],
    realms: [],
    people: [],
    ms: 0,
    worstMs: 0,
    news: 0,
    stale: 0,
    worn: [],
    mostUsed: 0,
    years,
    broken: [],
    market: 0,
    replay: true,
  };
  const used = new Map<string, number>();
  let late = 0;
  let old = 0;
  while (w.year < years) {
    const t = performance.now();
    step(w);
    const took = performance.now() - t;
    r.ms += took / years;
    r.worstMs = Math.max(r.worstMs, took);
    for (const e of w.out) {
      const s = wording(e.s);
      const n = used.get(s) ?? 0;
      used.set(s, n + 1);
      r.news += 1 / years;
      if (w.year > years - 500) {
        late++;
        if (n) old++;
      }
    }
    w.out.length = 0;
    if (w.year % 200 === 0) {
      const cells = w.alive.map(i => w.pol[i].cells);
      const all = cells.reduce((a, b) => a + b, 0);
      r.top.push(Math.round((100 * Math.max(0, ...cells)) / Math.max(1, all)));
      r.realms.push(cells.length);
      r.people.push(Math.round(w.stats.pop / 1000));
      for (const c of w.cities) if (c && !c.dead) r.market = Math.max(r.market, c.trade);
    }
    if (w.year % 1000 === 500) {
      broken(w, 'w', r.broken);
      r.replay &&= replays(w);
    }
  }
  r.stale = Math.round((100 * old) / Math.max(1, late));
  r.mostUsed = Math.max(...used.values());
  r.worn = [...used]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([s, n]) => `${n} × ${s.slice(0, 90)}`);
  return r;
}

/** What is wrong with a world, in words. Empty when all is well. */
function complaints(r: Report): string[] {
  const out: string[] = [];
  if (!r.replay) out.push('goes on differently after being put away and taken out');
  if (r.broken.length) out.push(`has numbers that are not numbers: ${r.broken.join(', ')}`);
  const giant = r.top.slice(2).filter(t => t > 60).length;
  if (giant > 1) out.push(`one realm held over 60% of the land at ${giant} readings`);
  if (r.realms.slice(2).some(n => n < 4)) {
    out.push(`only ${Math.min(...r.realms.slice(2))} realms at some time`);
  }
  if (r.people.some((p, i) => i > 2 && p < 1)) out.push('almost nobody left alive at some time');
  if (r.market > 3000) out.push(`a town had ${r.market.toFixed(0)} of trade, where a few hundred is a lot`);
  if (r.news > 26) out.push(`${r.news.toFixed(0)} events a year is more than anyone can read`);
  if (r.news < 1) out.push('hardly anything happens');
  if (r.mostUsed * 25 > r.years) out.push(`one sentence was used ${r.mostUsed} times`);
  if (r.ms > 45) out.push(`${r.ms.toFixed(0)} ms a year is slow`);
  if (r.worstMs > 700) out.push(`its slowest year took ${r.worstMs.toFixed(0)} ms`);
  return out;
}

const [first, seeds, years, natures, atOnce] = [
  +(process.argv[2] ?? 1),
  +(process.argv[3] ?? 4),
  +(process.argv[4] ?? 2000),
  (process.argv[5] ?? 'earth,magic,wild,fantasy,creatures').split(','),
  +(process.argv[6] ?? 3),
];
if (process.send) {
  process.send(watch(first, natures[0], years));
} else {
  const todo = natures.flatMap(n => Array.from({ length: seeds }, (_, i) => [first + i, n] as const));
  let bad = 0;
  const next = () => {
    const job = todo.shift();
    if (!job) return;
    let told = false;
    const child = fork(process.argv[1], [String(job[0]), '1', String(years), job[1]], {
      execArgv: process.execArgv,
    });
    child.on('message', x => {
      told = true;
      const r = x as Report;
      const wrong = complaints(r);
      bad += wrong.length ? 1 : 0;
      console.log(
        `${r.name}: ${wrong.length ? wrong.join('; ') : 'fine'}\n  largest %  ${r.top.join(' ')}\n  realms     ${r.realms.join(' ')}\n  millions   ${r.people.join(' ')}\n  ${r.ms.toFixed(1)} ms a year, slowest ${r.worstMs.toFixed(0)}; ${r.news.toFixed(1)} events a year, ${r.stale}% of late wordings used before\n    ${r.worn.join('\n    ')}`,
      );
    });
    child.on('exit', code => {
      if (!told) {
        bad++;
        console.log(`${job[1]} ${job[0]}: stopped with an error (${code})`);
      }
      next();
    });
  };
  for (let i = 0; i < atOnce; i++) next();
  process.on('exit', () => {
    console.log(bad ? `${bad} worlds need a look.` : 'All worlds are fine.');
    process.exitCode = bad ? 1 : 0;
  });
}
