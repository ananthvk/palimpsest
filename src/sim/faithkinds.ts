// What kind of heaven a new faith sees. People picture what rules the world after what rules them: where one ruler gives
// all the orders there is one god, where every wood and spring has a will of its own there are many, and where two armies
// come through every summer there are two powers. Nothing is certain. A lone preacher can see anything anywhere.
import { clamp } from './dmath';
import { wpick } from './rng';
import { TK, has } from './tech';
import type { Religion, World } from './types';

type Kind = Religion['kind'];
/** How well each kind fits a place, 0 to about 3. Everything has a little. */
export function heavens(w: World, cell: number): [Kind, number][] {
  const { m } = w;
  const cu = w.cultures[w.cul[cell] || 1];
  const p = w.own[cell] ? w.pol[w.own[cell]] : null;
  const knows = (t: number) => has(w.k0[cell], w.k1[cell], t);
  const open = clamp(1 - m.trees[cell] * 1.6) * clamp(1.2 - m.moist[cell] * 1.6);
  const ordered = cu.tr[3] * (p ? clamp(p.cells / 80, 0.2, 1) : 0.1);
  const strangers = p ? clamp((p.ncul - 1) / 3) : 0;
  const war = p ? clamp(p.wars * 0.4 + w.unrest[cell]) : w.unrest[cell];
  const school = (knows(TK.writing) ? 0.4 : 0) + (knows(TK.philosophy) ? 1 : 0) + (knows(TK.science) ? 0.5 : 0);
  return [
    ['one god', 0.35 + 1.5 * ordered + 0.9 * open],
    ['two powers', 0.2 + 1.3 * war],
    ['many gods', 0.35 + 0.8 * strangers + 0.6 * m.trees[cell] + (knows(TK.writing) ? 0 : 0.4)],
    ['philosophy', 0.1 + 0.9 * school * (0.4 + cu.tr[4])],
    ['mother goddess', 0.15 + 0.9 * clamp(m.fert[cell]) * (knows(TK.iron) ? 0.5 : 1)],
    ['world spirit', 0.15 + 1.1 * m.trees[cell] * (1 - cu.tr[3]) + (p ? 0 : 0.4)],
  ];
}
export const faithKind = (w: World, cell: number): Kind => wpick(w, heavens(w, cell), q => q[1])![0];
