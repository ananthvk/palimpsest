// Lives that go on in another body. When somebody who was followed is dead, and the law of rebirth is on, the player can
// look for who they are next. The new one is born where people are being born, and dreams, now and then, of pages that
// were written about somebody else. Whether they go and look for the old street is up to them.
import { V } from '../core';
import { apart } from '../around';
import { hash, pick, rnd } from '../rng';
import { isOn } from '../rules';
import type { World } from '../types';
import { cry, fresh, room } from './index';
import type { Life, Page } from './kinds';
import type { LifeLaw } from './laws';
import { look, tell, type Scene } from './scene';

const old = (x: Scene): Life | undefined => x.w.lives?.find(l => l.id === x.l.before);
/** Pages somebody might still dream of: the big days, told in the present tense as they were written. */
const pagesOf = (l: Life): Page[] => l.pages.filter(p => p.big && !/ is born /.test(p.s) && p.y > l.born + 3);

export function bornAgain(w: World, id: number): string {
  const was = w.lives?.find(l => l.id === id);
  if (!was?.died) return 'That life is not over yet.';
  if (!isOn(w, 'rebirth')) return 'Nobody is born twice in this world. The law of rebirth is switched off.';
  const next = w.lives!.find(l => l.before === id);
  if (next) return `They are ${next.name} now.`;
  const full = room(w);
  if (full) return full;
  // Anywhere people are born, and most are born where most people are.
  const g = { rng: hash(w.cfg.seed, w.year, id * 31) | 0 };
  let all = 0;
  for (const i of w.m.landCells) all += w.pop[i];
  let at = rnd(g) * all;
  let cell = was.cell;
  for (const i of w.m.landCells) {
    at -= w.pop[i];
    if (at <= 0) {
      cell = i;
      break;
    }
  }
  if (w.pop[cell] < 0.2) return 'Nobody is being born anywhere this year.';
  const l = fresh(w, { born: w.year, cell, cul: w.cul[cell] });
  l.before = id;
  // Something of the temper stays. It is the last thing to go.
  l.nature = l.nature.map((v, k) => v * 0.55 + was.nature[k] * 0.45);
  const x = look(w, l);
  cry(x);
  tell(
    x,
    3,
    `The midwife says that this one looks at people as if {he} had met them before. ${was.name}, ${was.died === w.year ? 'who died this year' : `dead since ${was.died}`}, would have liked the midwife`,
  );
  return '';
}
const DREAMS = [
  '{n} dreams of being somebody else, and it is always the same day',
  '{n} has a fever, and talks through it in the voice of somebody older',
  'A smell of wet stone, and {n} is standing in another year',
  '{n} knows how a certain day went, and nobody has ever told {him} about it',
];
export const MEMORIES: LifeLaw[] = [
  {
    key: 'before dream',
    rest: 6,
    odds: x => (x.l.before && x.age > 3 ? 0.14 : 0),
    does: x => {
      const was = old(x);
      if (!was) return;
      const left = pagesOf(was).filter(p => x.l.last[`m${p.y}`] === undefined);
      if (!left.length) return;
      const p = pick(x.l, left);
      x.l.last[`m${p.y}`] = x.w.year;
      tell(x, 1, `${pick(x.l, DREAMS)}. It is ${p.y}. ${p.s}`, undefined, true);
    },
  },
  {
    key: 'before place',
    odds: x => (x.l.before && x.age > 16 ? 0.05 : 0),
    does: x => {
      const was = old(x);
      const c = was && x.w.city[was.cell] ? x.w.cities[x.w.city[was.cell]] : null;
      if (!was || !c || was.cell === x.l.cell) return;
      const far = apart(x.w.m, was.cell, x.l.cell) > 400;
      tell(
        x,
        2,
        far
          ? `{n} hears a sailor say the name of ${V(c)}, has to sit down, and cannot say why. {He} has never been there. {He} knows where the good bread was`
          : `{n} walks to ${V(c)} for the first time and does not ask anybody the way. The house of ${was.name} has other people in it. {He} stands across the street until it is dark`,
        undefined,
        true,
      );
      x.l.joy = Math.min(1, x.l.joy + 0.08);
    },
  },
  {
    key: 'before kin',
    odds: x => (x.l.before && x.age > 8 ? 0.06 : 0),
    does: x => {
      const was = old(x);
      const kin = was?.people.find(
        p => !p.died && (p.role === 'child' || p.role === 'spouse') && x.w.year - p.born < 95,
      );
      if (!was || !kin || apart(x.w.m, was.cell, x.l.cell) > 60) return;
      tell(
        x,
        2,
        `{n} meets ${kin.name} on the road, who is ${x.w.year - kin.born} now, and calls out a name that only ${was.name} ever used. ${kin.name} stops, and looks at {him} for a long time, and gives {him} an apple`,
        undefined,
        true,
      );
    },
  },
];
