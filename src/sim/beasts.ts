// Where the ground hums, some of what lives there is not an animal. A monster needs an empty country and thick mana. It
// raids whoever settles too near, sits on what it took, and stays until somebody brave, lucky or well armed goes up there.
import { clamp, sq } from './dmath';
import { P, V, ev, fresh, know, the } from './core';
import { chance, hash, pick, rint, rnd } from './rng';
import { disk, nearCity } from './land';
import { L } from './laws';
import { asked, dial } from './make';
import { TK } from './tech';
import { wordsmith } from './life';
import type { World } from './types';

export interface Lair {
  id: number;
  beast: number;
  name: string;
  cell: number;
  since: number;
  gone: number;
  by: string;
  hoard: number;
  raids: number;
  dead: number;
  tried: number;
}
const TITLE = [
  'the Patient',
  'Who Counts',
  'the Grey',
  'of the Long Winter',
  'the Unasked',
  'Who Waits',
  'the Second',
  'the Old Debt',
  'the Lamp Eater',
  'the Quiet One',
  'Without a Shadow',
  'the Late',
];

export function lair(w: World, c: number, b?: number): Lair | null {
  const n = w.m.nat!;
  const all = n.beasts.filter(x => x.monster);
  if (!all.length) return null;
  const near = all.filter(x => x.biomes.includes(w.m.biome[c]));
  const x = b === undefined ? pick(w, near.length ? near : all) : n.beasts[b];
  w.lairs ??= [];
  const q: Lair = {
    id: w.lairs.length + 1,
    beast: x.id,
    name: `${wordsmith(hash(w.cfg.seed, w.lairs.length, 77))({ rng: hash(w.cfg.seed, w.lairs.length) | 0 }, 1)} ${TITLE[(w.lairs.length * 5 + w.cfg.seed) % TITLE.length]}`,
    cell: c,
    since: w.year,
    gone: 0,
    by: '',
    hoard: 0,
    raids: 0,
    dead: 0,
    tried: 0,
  };
  w.lairs.push(q);
  ev(
    w,
    'nature',
    2,
    fresh(w, [
      `Smoke rises from empty hills near ${nearCity(w, c)}. The ${x.name} called ${q.name} has moved in`,
      `Shepherds near ${nearCity(w, c)} stop taking the north path. A ${x.name} lives there now, and it is called ${q.name}`,
      `Something settles in the wild country near ${nearCity(w, c)}. It is a ${x.name}, and it ${x.monster!.does}. They name it ${q.name}`,
    ]),
    c,
  );
  return q;
}
export function beasts(w: World) {
  const n = w.m.nat;
  const wish = asked(w.cfg, 'monsters') ? dial(w.cfg, 'monsters') : n?.mana ? 1 : 0;
  if (!n || !wish || w.year < 60) return;
  const kinds = n.beasts.filter(x => x.monster);
  if (!kinds.length) return;
  const m = w.m;
  w.lairs ??= [];
  const live = w.lairs.filter(q => !q.gone);
  if (
    live.length < (m.landCells.length / 1300) * wish &&
    chance(w, 0.022 * wish * Math.sqrt(w.laws[L.calamity]))
  ) {
    let best = -1;
    let bs = 0.25;
    for (let k = 0; k < 30; k++) {
      const i = m.landCells[rint(w, m.landCells.length)];
      const s =
        (m.mana?.[i] ?? 0) +
        (kinds.some(x => x.biomes.includes(m.biome[i])) ? 0.35 : 0) -
        w.dev[i] * 1.5 -
        (w.city[i] ? 9 : 0) -
        Math.min(0.5, w.pop[i] * 0.01);
      if (s > bs && live.every(q => sq(m.sx[q.cell] - m.sx[i]) + sq(m.sy[q.cell] - m.sy[i]) > 250)) {
        bs = s;
        best = i;
      }
    }
    if (best >= 0) lair(w, best);
  }
  for (const q of live) {
    const x = n.beasts[q.beast];
    const mo = x.monster!;
    const at = nearCity(w, q.cell);
    let near = 0;
    let best = 0;
    let man = 0;
    const by = new Map<number, number>();
    disk(w, q.cell, 7, i => {
      near += w.pop[i];
      if (w.own[i]) by.set(w.own[i], (by.get(w.own[i]) ?? 0) + w.pop[i]);
    });
    for (const [id, p] of by) {
      if (p > man) {
        man = p;
        best = id;
      }
    }
    const p = best ? w.pol[best] : null;
    if (chance(w, near > 12 ? 0.014 : 0.005)) {
      const r = 3 + rint(w, 4);
      let lost = 0;
      const guard = know(w, q.cell, TK.wards) ? 0.45 : 1;
      disk(w, q.cell, r, (i, f) => {
        const d = w.pop[i] * 0.22 * f * mo.power * guard;
        w.pop[i] -= d;
        lost += d;
        w.dev[i] *= 1 - 0.35 * f * guard;
        w.unrest[i] = clamp(w.unrest[i] + 0.16 * f);
      });
      q.raids++;
      q.dead += lost;
      if (p && mo.hoards) {
        const g = Math.min(p.gold * 0.3, 30);
        if (g > 0) {
          p.gold -= g;
          q.hoard += g;
        }
      }
      if (lost > 0.4) {
        ev(
          w,
          'nature',
          lost > 15 && q.raids < 3 ? 2 : 1,
          fresh(w, [
            `${q.name} comes down on ${at} by night and takes what it likes`,
            `The ${x.name} raids the farms of ${at}. The bells are rung after it has gone`,
            `${q.name} visits ${at}. Survivors disagree about its size, but not about the result`,
            `Three villages near ${at} are empty this morning. ${q.name} ${mo.does}`,
          ]),
          q.cell,
        );
      }
    }
    if (
      p &&
      q.raids > 0 &&
      chance(w, 0.004 + Math.min(0.012, q.raids * 0.002) + (p.ruler.great ? 0.04 : 0))
    ) {
      q.tried++;
      const R = p.ruler;
      const arms =
        (know(w, p.cap, TK.iron) ? 0.12 : 0) +
        (know(w, p.cap, TK.battle) ? 0.2 : 0) +
        (know(w, p.cap, TK.gunpowder) ? 0.25 : 0) +
        (know(w, p.cap, TK.modern) ? 0.6 : 0);
      const odds = clamp(
        0.1 +
          R.mart * 0.4 +
          arms +
          (R.blessed ? 0.3 : 0) +
          (R.great ? 0.15 : 0) +
          Math.min(0.15, p.mil * 0.002) -
          mo.power * 0.35,
        0.03,
        0.97,
      );
      if (rnd(w) < odds) {
        q.gone = w.year;
        q.by = `${R.name} of ${the(p.name)}`;
        p.gold += q.hoard * 0.8;
        p.legit = clamp(p.legit + 0.25);
        R.deeds.push(`killed ${q.name}`);
        const gold = q.hoard > 12 ? ', and comes back with more gold than the carts can carry' : '';
        ev(
          w,
          'nature',
          3,
          fresh(w, [
            `${R.name} of ${P(p)} goes up to the lair of ${q.name}, alone at the end${gold}. The ${x.name} had ruled those hills for ${w.year - q.since} years`,
            `${q.name} is dead. ${R.name} of ${P(p)} had learned that it ${mo.weak}`,
            `The head of ${q.name} hangs over the gate of ${w.city[p.cap] ? V(w.cities[w.city[p.cap]]) : 'the capital'}. ${R.name} says it was luck, and nobody believes it`,
            `${R.name} of ${P(p)} waits nine nights at the mouth of a cave, and ${q.name} comes out on the ninth${gold ? '. The hoard takes a month to count' : ''}`,
            `No one sees how ${R.name} of ${P(p)} kills ${q.name}. The songs disagree, and ${R.name} will not settle it`,
            `${w.year - q.since} years after ${q.name} came to those hills, ${R.name} of ${P(p)} walks in with a spear and walks out without one`,
          ]),
          q.cell,
        );
      } else {
        p.legit = clamp(p.legit - 0.08);
        p.exhaust = clamp(p.exhaust + 0.08);
        ev(
          w,
          'nature',
          q.tried > 2 ? 1 : 2,
          fresh(w, [
            `${P(p)} sends its best against ${q.name}. Two come back, and will not say what they saw`,
            `${R.name} of ${P(p)} marches on ${q.name} with banners and marches home without them`,
            `Another hunt for ${q.name} ends as the last one did`,
          ]),
          q.cell,
        );
      }
    }
    // Nothing survives a railway.
    if (!q.gone && know(w, q.cell, TK.electric) && chance(w, 0.03)) {
      q.gone = w.year;
      q.by = '';
      ev(
        w,
        'nature',
        2,
        `No one has seen ${q.name} for a generation. The new road goes straight through the lair, and the workers find only bones and old coins`,
        q.cell,
      );
    }
  }
  // Wild mana. It gives and takes without looking.
  if (m.mana && chance(w, 0.02 * Math.sqrt(w.laws[L.calamity]))) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (m.mana[i] > 0.45 && w.pop[i] > 1.5) {
      const good = chance(w, 0.55);
      const at = nearCity(w, i);
      disk(w, i, 5, (j, f) => {
        w.boon[j] *= good ? 1 + 0.8 * f : 1 - 0.5 * f;
        if (!good) w.unrest[j] = clamp(w.unrest[j] + 0.15 * f);
      });
      ev(
        w,
        'nature',
        1,
        fresh(
          w,
          good
            ? [
                `The ground hums all summer near ${at}. The harvest comes in twice`,
                `Lights walk the fields of ${at}, and everything they touch grows`,
              ]
            : [
                `A storm with no clouds passes over ${at}. The milk turns blue`,
                `For nine nights near ${at}, shadows point the wrong way, and the seed rots`,
              ],
        ),
        i,
      );
    }
  }
}
