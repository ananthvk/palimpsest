// Breeds minds for the rival gods. Every game puts four different minds in one world and lets them fight for 600 years.
// Usage: npx tsx scripts/breed.ts <minutes> <out.json> [start.json]    Uses all cores. Resume by passing an earlier result.
import { fork } from 'node:child_process';
import { cpus } from 'node:os';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { index } from '../src/sim/core';
import { PAN_FIRST, choosePeople, openPantheon } from '../src/sim/pantheon';
import { GENES } from '../src/sim/minds';
import { freeze, thaw, type Frozen } from '../src/sim/snapshot';
import type { StaticMap } from '../src/sim/terrain';
if (process.send) {
  const start = new Map<number, { f: Frozen; m: StaticMap }>();
  process.on('message', (j: { id: number; seed: number; g: number[][]; years: number }) => {
    let q = start.get(j.seed);
    if (!q) {
      const w = createWorld({
        seed: j.seed,
        w: 100,
        h: 64,
        shape: j.seed % 3 ? 'continents' : 'pangaea',
        land: 0.38,
      });
      while (w.year < PAN_FIRST) {
        step(w);
        w.out.length = 0;
      }
      start.set(j.seed, (q = { f: freeze(w), m: w.m }));
    }
    const w = thaw(q.f, q.m);
    w.rng = (w.rng ^ (j.id * 7919)) | 0;
    openPantheon(w, 1);
    index(w);
    if (!w.pan!.cands.length) {
      process.send!({ id: j.id, s: null });
      return;
    }
    choosePeople(w, w.pan!.cands[0], '');
    const G = w.pan!.gods;
    if (G.length < 4) {
      process.send!({ id: j.id, s: null });
      return;
    }
    // The first god is run like the others here, so all four seats are fair. Tempers are dealt anew each time.
    const T = ['war', 'harvest', 'craft', 'shadow'] as const;
    G.forEach((g, k) => {
      g.mind = j.g[k].length ? j.g[k] : undefined;
      g.temper = T[(k + j.id) % 4];
      g.power = 8;
    });
    const end = w.year + j.years;
    w.pan!.goal = 2;
    w.pan!.pilot = true;
    while (w.year < end) {
      step(w);
      w.out.length = 0;
    }
    const tot = G.reduce((s, g) => s + g.share, 0) + 1e-6;
    process.send!({ id: j.id, s: G.map(g => g.share / tot) });
  });
} else {
  const [mins, out, from] = process.argv.slice(2);
  const N = Number(process.env.CORES ?? cpus().length);
  const gauss = () => {
    let s = 0;
    for (let i = 0; i < 12; i++) s += Math.random();
    return s - 6;
  };
  const kids = Array.from({ length: N }, () =>
    fork(fileURLToPath(import.meta.url), [], { execArgv: process.execArgv }),
  );
  let nid = 1;
  const wait = new Map<number, (s: number[] | null) => void>();
  for (const k of kids) {
    k.on('message', (x: { id: number; s: number[] | null }) => {
      wait.get(x.id)!(x.s);
      wait.delete(x.id);
    });
  }
  const run = (k: number, seed: number, g: number[][]) =>
    new Promise<number[] | null>(r => {
      const id = nid++;
      wait.set(id, r);
      kids[k].send({ id, seed, g, years: 600 });
    });
  // Rank and recombine: the better half are parents, children mix two of them and change a little.
  const P = 24;
  const zero = Array(GENES).fill(0);
  const first: number[][] = from && existsSync(from) ? JSON.parse(readFileSync(from, 'utf8')).minds : [];
  let pop = Array.from({ length: P }, (_, i) =>
    first[i] ? [...first[i]] : (first.length ? first[i % first.length] : zero).map(x => x + gauss() * 0.6),
  );
  let score = new Map<number[], [number, number]>();
  let sig = 0.45;
  const stop = Date.now() + +mins * 60e3;
  let gen = 0;
  let games = 0;
  while (Date.now() < stop) {
    gen++;
    const jobs: [number, number[][]][] = [];
    for (let r = 0; r < 4; r++) {
      const a = [...pop].sort(() => Math.random() - 0.5);
      const seed = 1 + Math.floor(Math.random() * 24);
      for (let i = 0; i < P; i += 4) jobs.push([seed, a.slice(i, i + 4)]);
    }
    let at = 0;
    await Promise.all(
      kids.map(async (_, k) => {
        while (at < jobs.length) {
          const [seed, g] = jobs[at++];
          const s = await run(k, seed, g);
          games++;
          if (s) {
            g.forEach((x, i) => {
              const v = score.get(x) ?? [0, 0];
              v[0] += Math.sqrt(s[i]);
              v[1]++;
              score.set(x, v);
            });
          }
        }
      }),
    );
    const f = (x: number[]) => {
      const v = score.get(x) ?? [0, 0];
      return (v[0] + 0.45 * 2) / (v[1] + 2);
    };
    pop.sort((a, b) => f(b) - f(a));
    const half = pop.slice(0, 10);
    writeFileSync(
      out,
      JSON.stringify({
        gen,
        games,
        minds: half.map(x => x.map(v => Math.round(v * 100) / 100)),
        score: half.map(f),
      }),
    );
    if (gen % 5 === 0) {
      console.log(
        gen,
        games,
        half
          .slice(0, 5)
          .map(x => f(x).toFixed(3))
          .join(' '),
        'spread',
        sig.toFixed(2),
      );
    }
    pop = [
      ...half,
      ...Array.from({ length: P - half.length }, () => {
        const a = half[Math.floor(Math.random() ** 1.5 * half.length)];
        const b = half[Math.floor(Math.random() * half.length)];
        return a.map(
          (x, i) => (Math.random() < 0.5 ? x : b[i]) * 0.99 + (Math.random() < 0.35 ? gauss() * sig : 0),
        );
      }),
    ];
    score = new Map(
      [...score].filter(([x]) => half.includes(x)).map(([x, v]) => [x, [v[0] * 0.7, v[1] * 0.7]]),
    );
    sig = Math.max(0.15, sig * 0.985);
  }
  for (const k of kids) k.kill();
  console.log('done', gen, games);
  process.exit();
}
