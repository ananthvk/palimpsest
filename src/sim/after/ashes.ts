// A world that starts late: somebody else had it first. Their towns are ruins, their ground is still poisoned in places,
// and some of their doors are still shut. The new peoples were born into this and think it is how things are.
import { dig } from './shelters';
import { foul } from './poison';
import { apart } from '../around';
import { dial } from '../make';
import { addCity } from '../realm';
import { gauss, range, rint } from '../rng';
import { NT, TECHS } from '../tech';
import type { World } from '../types';

/** Everything that people up to some age knew, as two sets of bits. */
function known(era: number): [number, number] {
  let k0 = 0;
  let k1 = 0;
  for (let t = 0; t < NT; t++) {
    if (TECHS[t].era > era || TECHS[t].off) continue;
    if (t < 32) k0 |= 1 << t;
    else k1 |= 1 << (t - 32);
  }
  return [k0 >>> 0, k1 >>> 0];
}
export function ashes(w: World) {
  const much = dial(w.cfg, 'ashes');
  if (!much) return;
  const m = w.m;
  const want = Math.round((m.landCells.length / 130) * much);
  const at: number[] = [];
  for (let k = 0; k < 4000 && at.length < want; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    const good = m.fert[i] + (m.coast[i] ? 0.2 : 0) + (m.flux[i] > 14 ? 0.3 : 0);
    if (good < 0.45 || at.some(j => apart(m, i, j) < 30)) continue;
    at.push(i);
  }
  const ended = -Math.round(range(w, 90, 260));
  const [k0, k1] = known(8);
  at.forEach((i, n) => {
    const c = addCity(w, i, 0);
    c.founded = ended - Math.round(range(w, 300, 1400));
    c.dead = ended;
    c.peak = 40 + 60 * Math.abs(gauss(w)) + (n < 5 ? 300 : 0);
    c.pop = 0;
    c.k0 = k0;
    c.k1 = k1;
    c.scars = [[ended, 1, 'on the last day']];
    c.rings = [
      [c.founded, 2, 1, 0],
      [ended - 250, c.peak * 0.2, 5, 1],
      [ended - 40, c.peak, 8, 1],
    ];
    w.city[i] = 0;
    w.ruin[i] = 1;
    if (n % 4 !== 3) foul(w, i, 3, range(w, 0.4, 0.95));
    if (n % 4 === 1) {
      const s = dig(w, i, 0);
      s.y = ended - 12;
      s.shut = ended;
      s.n = range(w, 2, 12);
      // Long enough underground, and the difficult parts of a trade are only words.
      [s.k0, s.k1] = known(1 + rint(w, 3));
    }
  });
}
