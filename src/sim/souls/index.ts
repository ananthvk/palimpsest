// Souls. What can think leaves one when it dies. After a while among the dead each goes back into the quiet, and is born
// again. When the quiet is empty a new one has to grow, which is slow where many have been eaten. So the books always
// balance: everybody who ever had a soul is alive, waiting, in a land that a god keeps, on the road, held, or eaten.
import { F, ev, fresh, woven } from '../core';
import { placeForDead } from '../divine/told';
import { clamp } from '../dmath';
import { isReal } from '../real';
import { num } from '../rules';
import type { World } from '../types';
import { bind, feast, type Binder } from './binders';
import { rebirth, type Returned } from './rebirth';
import { linger, stay, type Haunt } from './haunts';
import { design, type Land } from './lands';

export interface Souls {
  id: number;
  /** Waiting to be born, thousands. */ quiet: number;
  /** All there are, eaten ones too, and how many of the living are here for the first time. */ all: number;
  /** With nobody to look after them. */ loose: number;
  eaten: number;
  lands: Land[];
  haunts: Haunt[];
  binders: Binder[];
  /** Rulers who remember being somebody. */ back?: Returned[];
  /** The people and the dead of last year, to see who has gone. */ last: [number, number];
  ships?: number;
}
const SOUL = {
  /** Souls waiting when the world begins, for each of the living: those who came before anybody counted. */
  before: 0.6,
  /** Share of the living who die in a usual year. */ deaths: 0.028,
  /** Share of the dead who go back into the quiet each year, from a land and from the road. */
  rest: 0.012,
  fade: 0.05,
};
/** Souls are one more power, for worlds that are not much like the Earth. */
export const soulful = (w: World) => !!w.cfg.nature && !isReal(w);

function open(w: World): Souls {
  const quiet = w.stats.pop * SOUL.before;
  return {
    id: 0,
    quiet,
    all: w.stats.pop + quiet,
    loose: 0,
    eaten: 0,
    lands: [],
    haunts: [],
    binders: [],
    last: [w.stats.pop, w.stats.dead],
  };
}
const landOf = (s: Souls, rel: number) => s.lands.find(l => l.rel === rel && !l.fell);
/** A god that has answered makes a place for its dead. When it is gone, nobody holds the walls up. */
function build(w: World, s: Souls) {
  const pan = w.pan?.free ? w.pan : null;
  for (const r of w.religions) {
    if (!r || r.died || r.pop < 1) continue;
    const g = pan?.of[r.id] ? pan.gods[pan.of[r.id] - 1] : null;
    const by = g && !g.fell ? g.id : 0;
    const l = landOf(s, r.id);
    if (!l) {
      s.lands.push(design(w, r, by));
      if (by) {
        ev(
          w,
          'god',
          1,
          woven(w, ...placeForDead(g!.name, F(r))),
          -1,
        );
      }
      continue;
    }
    if (l.by === by) continue;
    if (l.by && !by) spill(w, s, l, `Nobody holds up the sky over the dead of ${F(r)} any more`);
    else Object.assign(l, { ...design(w, r, by), souls: l.souls });
  }
  for (const l of s.lands) {
    if (!l.fell && w.religions[l.rel].died && l.by) {
      spill(
        w,
        s,
        l,
        fresh(w, [
          `The last of the faithful of ${F(w.religions[l.rel])} is gone, and so is the place they were going to`,
          `Nobody prays to ${F(w.religions[l.rel])} any more, and what was promised there cannot be kept up by the dead alone`,
          `The hereafter of ${F(w.religions[l.rel])} was held up by people who thought of it. The last of them has stopped`,
          `With nobody left who believes in ${F(w.religions[l.rel])}, its gates stand open and then there are no gates`,
        ]),
      );
    } else if (!l.fell && w.religions[l.rel].died) l.fell = w.year;
  }
  if (s.lands.length > 80) s.lands = s.lands.filter(l => !l.fell || l.by).slice(-80);
}
/** How many of the dead, who are counted in thousands. */
const many = (n: number) =>
  Math.round(n / 10) * 10 > 999 ? `${(n / 1000).toFixed(1)} million` : `${Math.round(n / 10) * 10} thousand`;
function spill(w: World, s: Souls, l: Land, why: string) {
  l.fell = w.year;
  s.loose += l.souls;
  if (l.souls > 40) {
    ev(
      w,
      'god',
      2,
      `${why}. ${fresh(w, [
        `The dead stand about on the roads in their good clothes, ${many(l.souls)} of them, and do not know where to go`,
        `It comes down quietly, like snow, and with it ${many(l.souls)} of the dead, who ask the living the way`,
        `${many(l.souls)} of the dead are at the door, and politely ask whether their room is still theirs`,
        `That night every lamp burns low, and ${many(l.souls)} of the dead walk home`,
      ])}`,
      -1,
    );
  }
  l.souls = 0;
}
export function souls(w: World) {
  if (!soulful(w)) return;
  const s = (w.souls ??= open(w));
  if (w.year % 5 === 0) build(w, s);
  const [pop, dead] = s.last;
  const now = w.stats.pop;
  const violent = Math.max(0, w.stats.dead - dead);
  const died = now * SOUL.deaths + violent;
  const born = Math.max(0, now - pop + died);
  s.last = [now, w.stats.dead];
  const again = Math.min(born, s.quiet);
  s.quiet -= again;
  s.all += born - again;
  // Where the dead go follows from what they believed, and from whether anybody was listening.
  let housed = 0;
  for (const l of s.lands) {
    if (l.fell || !l.by) continue;
    const share = w.religions[l.rel].pop / (now + 1);
    const come = died * share * 0.96;
    l.souls += come;
    housed += come;
    const rest = l.souls * SOUL.rest;
    l.souls -= rest;
    s.quiet += rest;
  }
  s.loose += Math.max(0, died - housed);
  const fade = s.loose * SOUL.fade;
  s.loose -= fade;
  s.quiet += fade;
  const homeless = clamp(1 - housed / (died + 0.001));
  stay(w, homeless);
  linger(w);
  bind(w);
  feast(w);
  rebirth(w);
  // New souls grow out of old ones. Where many were eaten, children are hard to come by.
  const lost = s.eaten / s.all;
  if (lost > 0.08 && s.quiet < 0.05 * now && num(w, 'souls.thin')) {
    const less = 1 - 0.006 * num(w, 'souls.thin') * lost;
    for (const i of w.m.landCells) w.pop[i] *= less;
    if (!w.firsts['souls thin']) {
      w.firsts['souls thin'] = w.year;
      ev(
        w,
        'god',
        2,
        'Fewer children are born this year, everywhere at once. The old people say that there are not enough souls to go round, and for the first time it is true',
        -1,
      );
    }
  }
}
