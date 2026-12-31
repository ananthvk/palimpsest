// NATURE=magic|wild, OFF=1..7 and FICTION=middle-earth set the kind of world. Throws random powers and laws at worlds and checks that nothing breaks. Usage: tsx scripts/fuzz.ts <firstSeed> <count> <years>
import { HOLES_IN_TELLING, HOLES } from './setup';
import { ready } from '../src/sim/earth';
import { buildMap, type MapConfig } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { act, POWERS, type Act } from '../src/sim/powers';
import { freeze, thaw } from '../src/sim/snapshot';
import { index } from '../src/sim/core';
import type { World } from '../src/sim/types';
const [s0, n, years] = process.argv.slice(2).map(Number);
let r = 1;
const R = (k: number) => {
  r = (Math.imul(r, 1103515245) + 12345) >>> 0;
  return Math.floor((r / 2 ** 32) * k);
};
const sig = (w: World) => {
  let h = 0;
  for (const i of w.m.landCells) {
    h = (Math.imul(h, 31) + w.own[i] * 7 + w.cul[i] * 13 + w.rel[i] * 3 + Math.round(w.pop[i] * 1000)) | 0;
  }
  return `${h}/${w.rng}/${w.pol.length}`;
};
import { SHAPES } from '../src/ui/link';
import { openingOf, sizeOf, type FictionKey } from '../src/sim/fiction';
const fiction = process.env.FICTION as FictionKey;
for (let s = s0; s < s0 + n; s++) {
  r = s * 7919 + 1;
  const cfg: MapConfig = {
    seed: s,
    w: 100,
    h: 64,
    shape: SHAPES[s % SHAPES.length].key,
    land: 0.38,
    ...(process.env.NATURE ? { nature: process.env.NATURE as 'magic' } : {}),
    ...(process.env.FICTION ? { ...sizeOf(fiction, 0), ...openingOf(fiction) } : {}),
    ...(process.env.OFF ? { off: +process.env.OFF } : {}),
  };
  await ready(cfg);
  const m = buildMap(cfg);
  const w = createWorld(cfg, m);
  const acts: Act[] = [];
  const bad = new Map<string, number>();
  const B = (k: string) => bad.set(k, (bad.get(k) ?? 0) + 1);
  /** Some loose ends are tidied the year after, so only what lasts counts. */ let old = new Set<string>();
  let now = new Set<string>();
  const L = (k: string, id: number) => {
    now.add(`${k}${id}`);
    if (old.has(`${k}${id}`)) B(k);
  };
  let fz: ReturnType<typeof freeze> | null = null;
  const check = () => {
    old = now;
    now = new Set();
    index(w);
    for (const c of w.cities) if (c && !c.dead && !(c.pop >= 0 && c.trade < 5000)) B('market');
    // A write to no province at all leaves something that a copy of the world does not have.
    for (const [k, a] of Object.entries(w)) {
      if (ArrayBuffer.isView(a) && ('undefined' in a || 'NaN' in a || '-1' in a)) {
        B(`${k} written outside the map`);
      }
    }
    const cells = new Map<number, number>();
    for (const i of w.m.landCells) {
      if (!(w.pop[i] >= 0 && w.pop[i] < 1e6)) B('pop');
      if (!(w.unrest[i] >= 0 && w.unrest[i] <= 1.001)) B('unrest');
      if (!(w.dev[i] >= 0 && w.dev[i] <= 1.001)) B('dev');
      if (!(w.mix[i] >= 0 && w.mix[i] <= 0.501)) B('mix');
      if (!w.cul[i] || !w.cultures[w.cul[i]]) B('cul');
      else if (w.pop[i] > 0.5 && w.cultures[w.cul[i]].died) L('deadcul', i);
      if (!w.religions[w.rel[i]]) B('rel');
      const o = w.own[i];
      if (o) {
        cells.set(o, (cells.get(o) ?? 0) + 1);
        if (w.pol[o].died) B('deadowner');
      }
      if (w.occ[i] && (!w.pol[w.occ[i]] || w.pol[w.occ[i]].died)) L('deadocc', i);
      const c = w.city[i];
      if (c && (w.cities[c].dead || w.cities[c].cell !== i)) B('citymap');
    }
    for (const id of w.alive) {
      const p = w.pol[id];
      if (p.died) B('deadalive');
      if (!cells.get(id)) L('landless', id);
      if (w.own[p.cap] !== id) L('capital', id);
      for (const k of ['gold', 'legit', 'mil', 'pop', 'exhaust', 'rot'] as const) {
        if (!Number.isFinite(p[k])) B('nan ' + k);
      }
      if (p.over && w.pol[p.over].died) L('deadover', id);
      if (p.over === id) B('selfover');
      let q = p.over;
      let h = 0;
      while (q && h++ < 40) q = w.pol[q].over;
      if (h >= 40) B('overloop');
      if (!p.name || HOLES.test(p.name)) B('name');
    }
    const nm = w.alive.map(i => w.pol[i].name);
    if (new Set(nm).size < nm.length) B('twins');
    for (const x of w.active) {
      const q = w.wars[x];
      if (q.to) B('endedwar');
      for (const z of [...q.a, ...q.d]) if (w.pol[z].died) L('deadfighter', x);
    }
  };
  try {
    while (w.year < years) {
      step(w);
      for (const e of w.out) if (HOLES_IN_TELLING.test(e.s)) B('text: ' + e.s.slice(0, 80));
      w.out.length = 0;
      if (R(5) === 0) {
        const l = R(6) === 0;
        const p = POWERS[R(POWERS.length)];
        const a = w.alive.length ? w.alive[R(w.alive.length)] : 0;
        const b = w.alive.length ? w.alive[R(w.alive.length)] : 0;
        const x: Act = l
          ? { y: w.year, k: 'law', c: R(7) * 10 + R(7) }
          : {
              y: w.year,
              k: p.key,
              c:
                p.target === 'cell' || !a ? (w.m.landCells[R(w.m.landCells.length)] ?? R(m.n)) : w.pol[a].cap,
              a,
              b,
            };
        index(w);
        act(w, x);
        acts.push(x);
        for (const e of w.out) if (HOLES.test(e.s)) B('text: ' + e.s.slice(0, 80));
        w.out.length = 0;
      }
      if (R(60) === 0) {
        const up = 1 + R(2);
        const c = R(3) ? (w.m.landCells[R(w.m.landCells.length)] ?? R(m.n)) : R(m.n);
        for (let k = 0; k < 4; k++) {
          const x: Act = { y: w.year, k: 'dig', c, a: 2 + R(6), b: up };
          act(w, x);
          acts.push(x);
        }
        if (R(2)) {
          act(w, { y: w.year, k: 'lay', c: 0 });
          acts.push({ y: w.year, k: 'lay', c: 0 });
        }
      }
      if (w.year === years >> 1) fz = freeze(w);
      if (w.year % 10 < 2) {
        if (w.year % 10 === 0) now = new Set();
        check();
      }
    }
    const v = thaw(fz!, m);
    while (v.year < years) {
      step(v);
      for (const x of acts) {
        if (x.y === v.year) {
          index(v);
          act(v, x);
        }
      }
      // The check counts the realms again, and the other world did that too.
      if (v.year % 10 < 2) index(v);
      v.out.length = 0;
    }
    if (sig(v) !== sig(w)) B('REPLAY DIFFERS');
  } catch (e) {
    B(`CRASH y${w.year} ${(e as Error).stack?.split('\n').slice(0, 3).join(' ')}`);
  }
  console.log(
    s,
    cfg.shape,
    `realms ${w.alive.length}/${w.pol.length}`,
    bad.size ? JSON.stringify([...bad]) : 'clean',
  );
}
