import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { act, PW } from '../src/sim/powers';
import { index } from '../src/sim/core';
import { PAN_FIRST, advise, choosePeople, miracle, openPantheon } from '../src/sim/pantheon';
import { cfg, map, run, sig } from './world';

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
