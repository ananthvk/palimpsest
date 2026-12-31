// Those who use the dead. They need souls that nobody is looking after, a place where nobody looks, and a reason. The
// dead they raise fight without pay. The best of them hide a piece of themselves, and then they are hard to be rid of.
import { about } from '../divine/authority';
import { P, V, ev, fresh, upper } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { know } from '../core';
import { manner, mortal, note, person, type Person } from '../nobles';
import { whyWake } from '../occasions';
import { chance, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import { somebody } from '../trades';
import type { Polity, World } from '../types';
import { haunting } from './haunts';

export interface Binder {
  id: number;
  who: Person;
  why: string;
  cell: number;
  y: number;
  /** Thousands of the dead that get up when told to. */ host: number;
  /** The realm that has found a use for it. */ pol?: number;
  /** Where a piece of the soul is hidden, and in what. */ vessel?: {
    thing: string;
    city: number;
    y: number;
  };
  /** Times it has been killed. */ killed: number;
  gone?: number;
  how?: string;
  log: [number, string][];
}
const WHY = [
  'to have one conversation again',
  'because the pay for the living is bad',
  'to find out, which is how most things start',
  'because a child was in the fourth grave',
  'to win an argument with a teacher who had died',
  'because everybody had said that it could not be done politely',
];
const THINGS = [
  'a tooth in a snuff box',
  'a needle in an egg',
  'a black candle that has never been lit',
  'a glass eye',
  'the third step of a staircase',
  'a button',
  'a clock with no hands',
  'a letter that nobody has opened',
  'a doll',
  'a wedding ring that fits nobody',
];
export const binders = (w: World) => (w.souls?.binders ?? []).filter(b => !b.gone);
const N = (b: Binder) => b.who.name;
const thousand = (n: number) =>
  n < 1 ? `${Math.max(1, Math.round(n * 10)) * 100}` : `${Math.round(n)} thousand`;

/** What the dead add to the army of a realm that pays for them. */
export const risen = (w: World, p: Polity): number => {
  let n = 0;
  for (const b of w.souls?.binders ?? []) if (!b.gone && b.pol === p.id) n += b.host;
  return n ? Math.min(0.6, n / (n + p.mil * 4 + 8)) : 0;
};
function begin(w: World) {
  const s = w.souls!;
  if (binders(w).length > 5 || s.loose < 5 || !chance(w, 0.035 * num(w, 'souls.binders'))) return;
  const from = haunting(w).filter(
    h =>
      w.pop[h.cell] > 0.3 &&
      (w.m.mana ? w.m.mana[h.cell] > 0.15 || know(w, h.cell, TK.sight) : know(w, h.cell, TK.writing)),
  );
  if (!from.length) return;
  const h = pick(w, from);
  const b: Binder = {
    id: ++s.id,
    who: person(w, w.cul[h.cell]),
    why: pick(w, whyWake(w, h.cell, WHY)),
    cell: h.cell,
    y: w.year,
    host: 0.05,
    killed: 0,
    log: [],
  };
  b.who.wile = clamp(b.who.wile + 0.2);
  s.binders.push(b);
  const at = nearCity(w, h.cell);
  const line = fresh(w, [
    `${N(b)} moves into the empty house near ${at} that nobody will go into, and does not go out much. The dead there have stopped walking about. They are given work`,
    `The gravedigger at ${at} is asked by ${N(b)} for a price for the lot, and thinks that this is about the land`,
    `The ghosts near ${at} go quiet within a week of ${N(b)} arriving with nine boxes of books. Somebody has begun to mend the fence at night, badly`,
    `${N(b)}, who used to teach the children of ${at} to read, is seen on the hill with a lantern, taking a register. A great many voices answer`,
  ]);
  note(b.log, [w.year, `${line}. It was done ${b.why}`], 20);
  ev(w, 'faith', 1, line, h.cell);
}
function hire(w: World, b: Binder) {
  if (b.pol || b.host < 1 || !chance(w, 0.08)) return;
  const o = w.own[b.cell];
  const p = o ? w.pol[o] : null;
  if (!p?.wars || p.ruler.piety > 0.7) return;
  b.pol = o;
  const line = fresh(w, [
    `${p.ruler.name} of ${P(p)} is short of soldiers, and goes at night to see ${N(b)}, who is not. The new regiments do not need tents`,
    `The generals of ${P(p)} are told not to ask where the reserves come from. ${N(b)} is seen at council, near the window`,
  ]);
  note(b.log, [w.year, line], 20);
  ev(w, 'war', p.cells > 60 ? 2 : 1, line, p.cap);
}
function split(w: World, b: Binder) {
  if (b.vessel || b.host < 0.8 || w.year - b.y < 8 || !chance(w, 0.09 * b.who.wile)) return;
  const c = wpick(
    w,
    w.cities.filter(q => q && !q.dead),
    q => Math.sqrt(q.pop),
  );
  if (!c) return;
  b.vessel = { thing: pick(w, THINGS), city: c.id, y: w.year };
  w.souls!.loose = Math.max(0, w.souls!.loose - 0.001);
  note(
    b.log,
    [
      w.year,
      `Cuts off a piece of the soul and hides it in ${b.vessel.thing}, in ${V(c)}. From then on ${N(b)} throws a thinner shadow, and cannot die`,
    ],
    20,
  );
}
/** People come for them, with torches or with an army. */
function hunted(w: World, b: Binder) {
  const o = w.own[b.cell];
  const p = o ? w.pol[o] : null;
  const r = w.religions[w.rel[b.cell]];
  const heat = 0.004 + 0.012 * clamp(b.host / 8) + 0.012 * (r?.zeal ?? 0);
  if (b.pol === o && p) {
    if (p.wars || p.died || chance(w, 0.9)) return;
    // The war is over, and it is embarrassing to have them about.
    b.pol = undefined;
  }
  if (!chance(w, heat)) return;
  b.host *= 0.4;
  b.killed++;
  const at = nearCity(w, b.cell);
  if (b.vessel) {
    const line = fresh(w, [
      `They burn ${N(b)} at ${at}, and bury what is left under a stone. In spring ${N(b)} is seen buying ink`,
      `${N(b)} is hanged at ${at} for the ${b.killed > 1 ? `${b.killed}${['th', 'st', 'nd', 'rd'][b.killed % 10 > 3 || (b.killed > 10 && b.killed < 14) ? 0 : b.killed % 10]}` : 'first'} time, and complains about the knot`,
    ]);
    note(b.log, [w.year, line], 20);
    ev(w, 'faith', 1, line, b.cell);
    return;
  }
  end(
    w,
    b,
    `killed by the people of ${at}`,
    fresh(w, [
      `The people of ${at} go to the house of ${N(b)} with torches. The dead there do not defend it. They open the door`,
      `${N(b)} is found out at ${at} when a widow meets her husband carrying coal. She has the whole street behind her by noon`,
      `Somebody at ${at} calls the dead of ${N(b)} by their names, one after another, from an old book of births. At the last name ${N(b)} is alone, and there is a crowd`,
    ]),
  );
}
function end(w: World, b: Binder, how: string, line: string) {
  b.gone = w.year;
  b.how = how;
  // Everybody is let go at once.
  w.souls!.loose += b.host;
  b.host = 0;
  note(b.log, [w.year, line], 20);
  ev(w, 'faith', 1, line, b.cell);
}
export function bind(w: World) {
  const s = w.souls!;
  begin(w);
  for (const b of binders(w)) {
    if (!w.m.land[b.cell]) {
      end(
        w,
        b,
        'drowned',
        `The sea comes in over the house of ${N(b)}, and a great many people are seen walking out of it along the bottom`,
      );
      continue;
    }
    if (b.pol && w.pol[b.pol].died) b.pol = undefined;
    const more = Math.min(s.loose, 0.1 * (0.5 + b.who.amb) * (1 + b.host * 0.12));
    s.loose -= more;
    b.host = Math.min(60, b.host + more);
    w.unrest[b.cell] = clamp(w.unrest[b.cell] + 0.01);
    hire(w, b);
    split(w, b);
    const v = b.vessel;
    if (v && (w.cities[v.city].dead || chance(w, 0.004 + 0.0004 * (w.year - v.y)))) {
      const c = w.cities[v.city];
      const who = c.dead ? '' : upper(somebody(w, c));
      end(
        w,
        b,
        'gone when the hidden piece was broken',
        c.dead
          ? `${V(c)} is empty now, and ${v.thing} breaks when a roof falls in. Far away ${N(b)} stops in the middle of a word`
          : `${who} in ${V(c)} breaks ${v.thing}. Far away ${N(b)}, who had been killed ${b.killed === 1 ? 'once' : `${b.killed} times`}, stops in the middle of a word`,
      );
      continue;
    }
    hunted(w, b);
    if (!b.gone && !v && chance(w, mortal(w, b.who))) {
      end(
        w,
        b,
        'dead of old age',
        `${N(b)} dies, ${manner(b.who)} to the last. The dead carry the coffin, and then lie down in a row beside it`,
      );
    }
  }
  if (s.binders.length > 30) s.binders = s.binders.slice(-30);
}
/** A god of dark things can live on souls that nobody guards. With enough of them it can call back something that died. */
export function feast(w: World) {
  const pan = w.pan?.free ? w.pan : null;
  const s = w.souls!;
  if (!pan || s.loose < 60 || !chance(w, 0.012 * num(w, 'souls.feast'))) return;
  const g = wpick(
    w,
    pan.gods.filter(
      q =>
        !q.fell &&
        q.id !== pan.you &&
        q.auth?.some(
          h =>
            h.k === 'void' ||
            h.k === 'death' ||
            h.k === 'night' ||
            h.k === 'sickness' ||
            about(h.k, 'dead') ||
            about(h.k, 'dark'),
        ),
    ),
    q => 1 + q.power,
  );
  if (!g) return;
  const n = s.loose * (0.1 + 0.1 * rint(w, 4));
  s.loose -= n;
  s.eaten += n;
  g.power += Math.min(14, n / 30);
  const dead = w.divine?.cults.filter(c => c.was === 'echo' && !c.gone && !c.rose) ?? [];
  if (dead.length && chance(w, 0.35)) {
    const c = pick(w, dead);
    c.heat = clamp(c.heat + 45, 0, 100);
    const line = `${g.name} feeds ${thousand(n)} of the unguarded dead to what is left of ${c.name}, and it stands up straighter`;
    note(c.tale as unknown as { y: number; s: string }[], { y: w.year, s: line }, 24);
    ev(w, 'god', 2, line, c.cell);
    return;
  }
  ev(
    w,
    'god',
    1,
    fresh(w, [
      `For one night no dog barks anywhere. ${thousand(n)} of the dead who had stayed near their homes are gone, and ${g.name} is not hungry any more`,
      `People who talk to their dead get no answer this year. ${g.name} has eaten ${thousand(n)} of them`,
    ]),
    -1,
  );
}
