import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { buildMap } from '../src/sim/terrain';
import { step } from '../src/sim/step';
import { act, POWERS, PW } from '../src/sim/powers';
import { freeze, thaw } from '../src/sim/snapshot';
import { index } from '../src/sim/core';
import { PAN_FIRST, advise, choosePeople, miracle, openPantheon } from '../src/sim/pantheon';
import { dexp, dlog, dpow, dsin } from '../src/sim/dmath';
import { PRE, TECHS } from '../src/sim/tech';
import type { World } from '../src/sim/types';
import { readFileSync, readdirSync } from 'node:fs';
import { decode, encode } from '../src/ui/link';

const cfg = { seed: 11, w: 100, h: 64, shape: 'continents' as const, land: 0.38 };
const map = buildMap(cfg);
const run = (w: World, n: number) => {
  for (let i = 0; i < n; i++) {
    step(w);
    w.out.length = 0;
  }
  return w;
};
const sig = (w: World) => {
  let h = 0;
  for (const i of w.m.landCells) {
    h = (Math.imul(h, 31) + w.own[i] * 7 + w.cul[i] * 13 + w.rel[i] * 3 + Math.round(w.pop[i] * 1000)) | 0;
  }
  return `${h}/${w.rng}/${w.pol.length}/${w.wars.length}`;
};

describe('the world', () => {
  it('replays the same history from the same seed', () => {
    expect(sig(run(createWorld(cfg), 600))).toBe(sig(run(createWorld(cfg, map), 600)));
  });
  it('continues identically from a saved moment, which rewinding depends on', () => {
    const a = run(createWorld(cfg, map), 400);
    const f = freeze(a);
    expect(sig(run(thaw(f, map), 300))).toBe(sig(run(a, 300)));
  });
  it('bends to changed laws, and keeps them in a saved moment', () => {
    const a = createWorld(cfg, map);
    const b = createWorld(cfg, map);
    act(b, { y: 0, k: 'law', c: 60 });
    run(a, 300);
    run(b, 300);
    expect(b.stats.pop).toBeLessThan(a.stats.pop * 0.6);
    expect(thaw(freeze(b), map).laws).toEqual(b.laws);
  });
  it('stays sane for two thousand years', () => {
    const w = run(createWorld(cfg, map), 1000);
    const counts: number[] = [];
    for (let k = 0; k < 20; k++) counts.push(run(w, 50).alive.length);
    expect(Math.min(...counts)).toBeGreaterThan(0); // one crown over everyone is rare, and allowed
    expect(counts.filter(n => n > 7).length).toBeGreaterThan(8); // realms merge and shatter in turn
    for (const i of map.landCells) {
      expect(Number.isFinite(w.pop[i]) && w.pop[i] >= 0).toBe(true);
      expect(w.mix[i] >= 0 && w.mix[i] <= 0.5001).toBe(true);
      expect(w.cul[i]).toBeGreaterThan(0);
      if (w.own[i]) expect(w.pol[w.own[i]].died).toBe(0);
    }
    const ghosts = map.landCells.filter(i => w.occ[i] && w.pol[w.occ[i]].died);
    step(w);
    for (const i of ghosts) expect(w.occ[i] && w.pol[w.occ[i]].died).toBeFalsy();
    for (const id of w.alive) {
      const p = w.pol[id];
      expect(Number.isFinite(p.mil) && Number.isFinite(p.gold)).toBe(true);
      if (p.over) expect(w.pol[p.over].died).toBe(0);
    }
  });
  it('survives every power at every kind of target', () => {
    const w = run(createWorld(cfg, map), 700);
    let ok = 0;
    for (let k = 0; k < 6; k++) {
      for (const p of POWERS) {
        const a = w.alive[(k * 7) % w.alive.length];
        const b = w.alive[(k * 5 + 1) % w.alive.length];
        if (
          !act(w, {
            y: w.year,
            k: p.key,
            c: p.target === 'cell' ? map.landCells[(k * 997 + 31) % map.landCells.length] : w.pol[a].cap,
            a: p.target === 'cell' ? undefined : a,
            b,
          })
        ) {
          ok++;
        }
        run(w, 3);
      }
    }
    expect(ok).toBeGreaterThan(90);
  });
  it('lets rival gods fight over souls, the same way every time', () => {
    const go = () => {
      const w = run(createWorld(cfg, map), PAN_FIRST);
      openPantheon(w, 1.1);
      index(w);
      choosePeople(w, w.pan!.cands[0], 'Ob');
      run(w, 400);
      return w;
    };
    const w = go();
    expect(sig(go())).toBe(sig(w));
    expect(sig(run(thaw(freeze(w), map), 60))).toBe(sig(run(w, 60)));
    expect(w.pan!.gods).toHaveLength(4);
    expect(w.pan!.gods[0].name).toBe('Ob');
    expect(w.pan!.gods.slice(1).some(g => g.deeds > 5)).toBe(true);
    expect(w.pan!.gods.reduce((s, g) => s + g.share, 0)).toBeLessThan(1.0001);
  });
});
describe('prayers', () => {
  it('come from real troubles, pay back the miracle that answers them, and lapse if ignored', () => {
    const w = run(createWorld(cfg, map), PAN_FIRST);
    openPantheon(w, 1.1);
    index(w);
    choosePeople(w, w.pan!.cands[0], 'Ob');
    const pan = w.pan!;
    const me = pan.gods[0];
    let heard = 0;
    let paid = 0;
    for (let y = 0; y < 500 && pan.phase === 'live'; y++) {
      run(w, 1);
      const q = pan.prayers![0];
      if (!q) continue;
      expect(q.until).toBeGreaterThanOrEqual(w.year);
      heard = Math.max(heard, q.id);
      const k = q.want[q.want.length - 1];
      if (me.power < PW[k].cost) continue;
      const was = me.power;
      const n = pan.answered ?? 0;
      index(w);
      if (!miracle(w, 1, k, q.c, PW[k].target === 'realm' ? q.pol : undefined) && (pan.answered ?? 0) > n) {
        paid++;
        expect(me.power).toBeGreaterThan(Math.min(39, was));
      }
    }
    expect(heard).toBeGreaterThan(4);
    expect(paid).toBeGreaterThan(1);
  });
});
describe('priests', () => {
  it('give advice that can be afforded and followed, without changing history', () => {
    const w = run(createWorld({ ...cfg, seed: 13 }), PAN_FIRST);
    openPantheon(w, 1.1);
    index(w);
    choosePeople(w, w.pan!.cands[0], 'Ob');
    run(w, 80);
    w.pan!.gods[0].power = 40;
    const a = sig(w);
    index(w);
    const x = advise(w)!;
    expect(x.cost).toBeLessThanOrEqual(40);
    expect(x.s).not.toMatch(/undefined|near $/);
    expect(sig(w)).toBe(a);
  });
});
describe('pacts', () => {
  it('are offered, bind both sides, and cost a betrayer', () => {
    const w = run(createWorld({ ...cfg, seed: 13 }), PAN_FIRST);
    openPantheon(w, 1.1);
    index(w);
    choosePeople(w, w.pan!.cands[0], 'Ob');
    const pan = w.pan!;
    for (let y = 0; y < 200 && !pan.offer; y++) run(w, 1);
    const o = pan.offer!;
    expect(o).toBeTruthy();
    pan.gods[0].power = 40;
    expect(act(w, { y: w.year, k: 'pact', c: 99 })).not.toBe('');
    expect(act(w, { y: w.year, k: 'pact', c: o.g * 2 + 1 })).toBe('');
    expect(pan.offer).toBeUndefined();
    expect(pan.pacts![o.g]).toBe(w.year + o.years);
    const home = [...w.m.landCells].find(i => pan.of[w.rel[i]] === o.g)!;
    pan.gods[0].power = 40;
    expect(miracle(w, 1, 'bless', home)).toBe('');
    expect(pan.pacts![o.g]).toBeGreaterThan(w.year);
    expect(miracle(w, 1, 'drought', home)).toBe('');
    expect(pan.pacts![o.g]).toBe(0);
    expect(pan.grudge![o.g]).toBeGreaterThan(w.year + 50);
  });
});
describe('foundations', () => {
  it('has maths that matches the built-in functions closely', () => {
    for (const x of [-20, -1.3, 0, 0.4, 3, 15]) {
      expect(dexp(x) / Math.exp(x)).toBeCloseTo(1, 9);
      expect(dsin(x)).toBeCloseTo(Math.sin(x), 8);
    }
    expect(dlog(37)).toBeCloseTo(Math.log(37), 9);
    expect(dpow(8, 0.62)).toBeCloseTo(8 ** 0.62, 8);
  });
  it('keeps browser-dependent maths out of the simulation', () => {
    for (const f of readdirSync('src/sim', { recursive: true, encoding: 'utf8' }).filter(q =>
      q.endsWith('.ts'),
    )) {
      expect(
        readFileSync(`src/sim/${f}`, 'utf8').match(
          /Math\.(sin|cos|tan|exp|pow|log\w*|atan2?|hypot|random)\(| \*\* (?!31)\d/g,
        ) ?? [],
        f,
      ).toEqual([]);
    }
  });
  it('has a technology tree with no loops or gaps', () => {
    for (const t of TECHS) {
      for (const p of PRE[t.id]) {
        expect(p).toBeDefined();
        expect(TECHS[p].era).toBeLessThanOrEqual(t.era);
      }
    }
  });
  it('drops nonsense acts from a link, and shrugs off nonsense targets', () => {
    const bad = [
      { y: 1, k: 'toString', c: 5 },
      { y: 1, k: 'bless', c: 1e7 },
      { y: 0.5, k: 'bless', c: 5 },
      { y: 1, k: 'bless', c: -4 },
      { y: 2, k: 'bless', c: 5 },
    ] as never[];
    expect(decode(encode({ v: 1, cfg, acts: bad, year: 10, mode: 'sandbox' }))!.acts).toHaveLength(1);
    const w = run(createWorld(cfg, map), 300);
    const sea = map.land.findIndex(x => !x);
    for (const p of POWERS) {
      for (const a of [undefined, 1, 99999]) {
        expect(act(w, { y: w.year, k: p.key, c: sea, a, b: 99999 })).not.toBe('');
      }
    }
  });
  it('makes the same beasts, metals and history from the same seed, and leaves Earth as it was', () => {
    const print = (c: typeof cfg) => {
      const m = buildMap(c);
      const w = createWorld(c, m);
      for (let y = 0; y < 250; y++) step(w);
      return JSON.stringify([m.nat?.beasts, m.nat?.matter, w.stats, w.rng]);
    };
    const earth = print(cfg);
    for (const nature of ['wild', 'magic'] as const) {
      const c = { ...cfg, nature };
      const a = print(c);
      expect(print(cfg)).toBe(earth);
      expect(print(c)).toBe(a);
      expect(a).not.toBe(earth);
      const d = decode(encode({ v: 1, cfg: { ...c, off: 5 }, acts: [], year: 9, mode: 'sandbox' }))!;
      expect(d.cfg).toEqual({ ...c, off: 5 });
    }
  }, 60000);
  it('round-trips a world link and rejects junk', () => {
    const s = {
      v: 1 as const,
      cfg,
      acts: [{ y: 40, k: 'bless' as const, c: 900 }],
      year: 300,
      mode: 'sandbox' as const,
    };
    const d = decode(encode(s))!;
    expect(d.cfg).toEqual(cfg);
    expect(d.acts[0]).toMatchObject({ y: 40, k: 'bless', c: 900 });
    const q = decode(encode({ ...s, mode: 'pantheon', hard: 1.5, pick: [3, 'Ōb'] }))!;
    expect(q).toMatchObject({ mode: 'pantheon', hard: 1.5, pick: [3, 'Ōb'], year: 300 });
    expect(q.acts).toHaveLength(1);
    expect(decode('garbage')).toBeNull();
    expect(decode('')).toBeNull();
  });
});
