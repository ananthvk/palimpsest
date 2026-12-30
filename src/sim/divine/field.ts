// Those who are half a god walk about. They are born as people, beasts, trees or machines, they are not gods, and an army
// that has one on its side is worth a good deal more. They can meet each other, and they can die of it.
import { apart } from '../around';
import { P, ev, fresh, woven } from '../core';
import { clamp } from '../dmath';
import { remains } from '../metals';
import { nearCity } from '../land';
import { chance, wpick } from '../rng';
import { num } from '../rules';
import type { Polity, World } from '../types';
import { thingOf } from './things';
import { openCults, tell, type Cult, type Was } from './cult';
import { linger } from './mortality';

interface Body {
  /** What people see coming. */ name: string;
  /** How much it adds to an army at full strength. */ might: number;
  /** Told when it takes the field for the first time in a war. */ comes: (
    n: string,
    p: string,
    foe: string,
  ) => string[];
}
/** Only what can leave its place can go to war. A mountain is asked, and stays where it is. */
const BODY: Partial<Record<Was, Body>> = {
  mortal: {
    name: 'a dead ruler who is up again',
    might: 0.45,
    comes: (n, p, foe) => [
      `${n} rises from the grave in full armour, because ${p} is at war with ${foe}. The soldiers let ${n} go first`,
      `Somebody who has been dead for years walks along the front rank of ${p} and straightens a spear. It is ${n}`,
    ],
  },
  hero: {
    name: 'somebody who is becoming more than that',
    might: 0.5,
    comes: (n, p, foe) => [
      `${n} walks out in front of the army of ${p}, alone, and the front rank of ${foe} takes a step back`,
      `Arrows fall round ${n} of ${p} like rain round a post. ${foe} sends for more arrows`,
    ],
  },
  beast: {
    name: 'a beast that is prayed to',
    might: 0.6,
    comes: (n, p, foe) => [
      `${n} comes down to fight for ${p}. Nobody had asked it to. The horses of ${foe} are the first to understand`,
      `There is a shadow over the camp of ${foe} at noon, and it is not a cloud. ${n} has taken the side of ${p}`,
      `${n} has eaten from the altars of ${p} for years, and today it walks in front of the army to pay for it. ${foe} would have paid more`,
    ],
  },
  plant: {
    name: 'a plant that walks',
    might: 0.35,
    comes: (n, p, foe) => [
      `${n} is carried to the front by the people of ${p}, in its pot, and by evening it is carrying them. ${foe} is not ready for thorns that size`,
    ],
  },
  machine: {
    name: 'a machine that is prayed to',
    might: 0.55,
    comes: (n, p, foe) => [
      `${n} sends its regrets to ${foe}, and then everything ${p} has with an engine in it`,
    ],
  },
  outsider: {
    name: 'something from outside',
    might: 0.7,
    comes: (n, p, foe) => [
      `Something stands behind the army of ${p}. The soldiers have been told not to turn round. ${foe} can see ${n}, and is not told anything`,
    ],
  },
  woe: {
    name: 'a calamity with a name',
    might: 0.5,
    comes: (n, p, foe) => [
      `${n} happens to ${foe}, on the left wing first. ${p} had only asked it to stay away from their own side`,
      `The priests of ${p} have fed ${n} for years so that it would not come. This year they ask it to come, and point at ${foe}`,
      `${foe} has the better ground, the better horses and more bread. ${p} has ${n}`,
    ],
  },
};
/** It has fought for them before. */
const again = (n: string, p: string, foe: string, years: number) => [
  [
    `${n} fights for ${p} again, this time against ${foe}`,
    `${foe} had hoped that ${n} would stay out of it. ${n} does not`,
    `${p} goes to war with ${foe}, and ${n} goes too`,
  ],
  [
    `. It has done so for ${years} years`,
    `. The songs about the first time are ${years} years old`,
    '. The soldiers have stopped staring',
  ],
];
export const half = (c: Cult) => c.step === 3 && !c.rose && !c.gone;
/** Every one of them that could take the field. */
export const bodyOf = (was: Was): Body | undefined => thingOf(was)?.body ?? BODY[was];
export const demigods = (w: World) => openCults(w).filter(c => half(c) && bodyOf(c.was));
/** Whom it would fight for: the realm that holds its place, if its own people live there and are not somebody's subjects. */
export function sideOf(w: World, c: Cult): Polity | null {
  const o = w.own[c.cell];
  if (!o || w.pol[o].died) return null;
  return w.pol[o].cul === c.cul || c.was === 'outsider' ? w.pol[o] : null;
}
/** What half a god adds to the army of a realm. Nothing, for nearly everybody. */
export const champion = (w: World, p: Polity): number => w.divine?.field?.[p.id]?.good ?? 0;

/** Who is out this year, and what happens when two of them are out on two sides of one war. */
export function takeField(w: World) {
  const d = w.divine!;
  const was = d.field ?? {};
  const field: NonNullable<typeof d.field> = {};
  const force = num(w, 'godhood.field');
  for (const c of force ? demigods(w) : []) {
    const p = sideOf(w, c);
    if (!p?.wars) continue;
    const war = w.active.map(id => w.wars[id]).find(q => q.a.includes(p.id) || q.d.includes(p.id));
    if (!war) continue;
    const foe = w.pol[(war.a.includes(p.id) ? war.d : war.a)[0]];
    const good = bodyOf(c.was)!.might * clamp(c.heat / 80) * force;
    if (good <= (field[p.id]?.good ?? 0)) continue;
    field[p.id] = { cult: c.id, good, war: war.id };
    if (was[p.id]?.war === war.id || !foe) continue;
    // The first time is news. After that the soldiers look up, and go on digging.
    const mark = `field ${c.id} ${p.id}`;
    const before = w.firsts[mark];
    w.firsts[mark] ??= w.year;
    if (before && !chance(w, 0.25)) continue;
    const line = before
      ? woven(w, ...again(c.name, P(p), P(foe), w.year - before))
      : fresh(w, bodyOf(c.was)!.comes(c.name, P(p), P(foe)));
    tell(c, w.year, line);
    ev(w, 'war', before ? 0 : p.cells + foe.cells > 90 ? 2 : 1, line, c.cell);
  }
  d.field = field;
  for (const id of Object.keys(field)) {
    const x = field[+id];
    if (!x) continue;
    const mine = d.cults.find(c => c.id === x.cult)!;
    const war = w.wars[x.war];
    const others = (war.a.includes(+id) ? war.d : war.a).filter(q => field[q]);
    if (others.length && chance(w, 0.2)) {
      duel(
        w,
        mine,
        d.cults.find(c => c.id === field[others[0]].cult)!,
        w.pol[+id],
        w.pol[others[0]],
      );
      return;
    }
    // An army can kill one, if the army is large and does not mind the price.
    const foes = (war.a.includes(+id) ? war.d : war.a).map(q => w.pol[q]);
    const men = foes.reduce((s, q) => s + q.mil, 0);
    mine.heat = clamp(mine.heat - 0.6, 0, 100);
    if (foes[0] && chance(w, 0.012 * clamp(men / (w.pol[+id].mil + men + 1)) * (1.6 - x.good))) {
      fall(w, mine, foes[0], `brought down by the army of ${P(foes[0])}`);
      foes[0].exhaust = clamp(foes[0].exhaust + 0.15);
    }
  }
}
function duel(w: World, a: Cult, b: Cult, pa: Polity, pb: Polity) {
  const win = wpick(w, [a, b], c => bodyOf(c.was)!.might * c.heat)!;
  const lose = win === a ? b : a;
  const [pw, pl] = win === a ? [pa, pb] : [pb, pa];
  win.heat = clamp(win.heat + 9, 0, 100);
  pl.legit = clamp(pl.legit - 0.06, 0.02, 1);
  if (chance(w, 0.5)) {
    tell(win, w.year, `Killed ${lose.name} in front of two armies`);
    fall(w, lose, pw, `killed by ${win.name}`);
    return;
  }
  lose.heat *= 0.7;
  const line = fresh(w, [
    `${a.name} and ${b.name} meet between the armies of ${P(pa)} and ${P(pb)}. The armies stop and watch. It lasts three days, and ${lose.name} is carried home`,
    `${win.name} breaks ${lose.name} against a hill, and the hill is lower now. ${P(pl)} asks for the wounded, and gets most of them`,
  ]);
  tell(win, w.year, line);
  tell(lose, w.year, line);
  ev(w, 'war', 2, line, lose.cell);
}
function fall(w: World, c: Cult, by: Polity, how: string) {
  c.gone = w.year;
  const at = w.city[by.cap] && apart(w.m, by.cap, c.cell) > 400 ? c.cell : (w.clash[2] ?? c.cell);
  tell(c, w.year, `Fell, ${how}`);
  remains(w, at, c.name);
  ev(
    w,
    'god',
    2,
    fresh(w, [
      `${c.name} is dead, ${how}. It had been half a god, and what lies on the field near ${nearCity(w, at)} is only half of something, and does not rot`,
      `${c.name}, who was nearly a god, is ${how}. Both sides take their hats off. Then they both send for carts, for the bones`,
    ]),
    at,
  );
  linger(w, c, how);
}
