import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { buildMap } from '../src/sim/terrain';
import { step } from '../src/sim/step';
import { act, POWERS } from '../src/sim/powers';
import { dexp, dlog, dpow, dsin } from '../src/sim/dmath';
import { PRE, TECHS } from '../src/sim/tech';
import { readFileSync, readdirSync } from 'node:fs';
import { decode, encode } from '../src/ui/link';
import { cfg, map, run } from './world';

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
