import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { act, POWERS } from '../src/sim/powers';
import { cfg, map, run } from './world';

describe('the world', () => {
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
});
