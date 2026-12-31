// Where the ground hums, some of what lives there is not an animal. A great beast needs an empty country or an open sea.
// It settles, grows used to its neighbours or tired of them, and stays until somebody brave, lucky or well armed goes to
// see it. What it does comes from its mind (beastmind.ts). This file is what then happens to the world.
import { champion } from './bloodline';
import { sent } from './learning';
import { apart, column } from './around';
import { clamp, sq } from './dmath';
import { C, P, V, ev, fresh, know, the, woven } from './core';
import { beastsFight } from './miracles-told';
import { campFalls } from './tellings';
import { chance, hash, pick, range, rint, rnd } from './rng';
import { disk, nearCity } from './land';
import { L } from './laws';
import { asked, dial } from './make';
import { inHand, slain, swallowed } from './relics';
import { TK } from './tech';
import { wordsmith, type Beast } from './life';
import { personName } from './language';
import { Q, decide, newMind, told, tollOf, type Foe, type Lair, type Toll } from './beastmind';
import type { Polity, World } from './types';

export type { Lair } from './beastmind';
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
const LAIR = {
  /** Provinces that a beast on land and one at sea think of as theirs. */ reach: 7,
  reachSea: 6,
  /** Least distance between two of them, squared. */ apart: 250,
  /** Chance each year that it thinks again about how it lives. */ thinks: 0.08,
};
/** Nearest dry province, for beasts that live in water. */
function shore(w: World, c: number): number {
  const m = w.m;
  if (m.land[c]) return c;
  const [cx, cy] = [c % m.w, Math.floor(c / m.w)];
  for (let r = 1; r < 14; r++) {
    for (let y = Math.max(0, cy - r); y <= Math.min(m.h - 1, cy + r); y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        const col = column(m, x);
        if (col < 0 || Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== r) continue;
        if (m.land[y * m.w + col]) return y * m.w + col;
      }
    }
  }
  return -1;
}
const placeOf = (w: World, c: number) => {
  const at = shore(w, c);
  return at < 0 ? 'the far coasts' : nearCity(w, at);
};
export function lair(w: World, c: number, b?: number): Lair | null {
  const n = w.m.nat!;
  const sea = !w.m.land[c];
  const all = n.beasts.filter(x => x.monster && x.sea === sea);
  if (!all.length) return null;
  const near = all.filter(x => x.biomes.includes(w.m.biome[c]));
  const x = b === undefined ? pick(w, near.length ? near : all) : n.beasts[b];
  w.lairs ??= [];
  const k = w.lairs.length;
  const q: Lair = {
    id: k + 1,
    beast: x.id,
    name: `${wordsmith(hash(w.cfg.seed, k, 77))({ rng: hash(w.cfg.seed, k) | 0 }, 1)} ${TITLE[(k * 5 + w.cfg.seed) % TITLE.length]}`,
    cell: c,
    sea,
    since: w.year,
    gone: 0,
    by: '',
    hoard: 0,
    raids: 0,
    dead: 0,
    sunk: 0,
    tried: 0,
    mind: newMind(w, x),
    stance: 'alone',
    life: [],
    foes: [],
  };
  w.lairs.push(q);
  const at = placeOf(w, c);
  told(w, q, sea ? `Came up in the sea off ${at}` : `Settled in the wild country near ${at}`);
  ev(
    w,
    'nature',
    2,
    fresh(
      w,
      sea
        ? [
            `The nets off ${at} come up cut. A ${x.name} is down there, and the fishermen call it ${Q(q)}`,
            `A crew from ${at} swears that the island moved. It was a ${x.name}. They name it ${Q(q)}`,
          ]
        : [
            `Smoke rises from empty hills near ${at}. The ${x.name} called ${Q(q)} has moved in`,
            `Shepherds near ${at} stop taking the north path. A ${x.name} lives there now, and it is called ${Q(q)}`,
            `Something settles in the wild country near ${at}. It is a ${x.name}, and it ${x.monster!.does}. They name it ${Q(q)}`,
          ],
    ),
    c,
  );
  return q;
}
/** How much a place suits a beast of the land: wild, empty and humming. */
function wildness(w: World, i: number, kinds: Beast[]): number {
  const m = w.m;
  return (
    (m.mana?.[i] ?? 0) +
    (kinds.some(x => x.biomes.includes(m.biome[i])) ? 0.35 : 0) -
    w.dev[i] * 1.5 -
    (w.city[i] ? 9 : 0) -
    Math.min(0.5, w.pop[i] * 0.01)
  );
}
function arrive(w: World, live: Lair[], kinds: Beast[]) {
  const m = w.m;
  const free = (i: number) => live.every(q => apart(m, q.cell, i) > LAIR.apart);
  const swims = kinds.some(x => x.sea);
  // A beast of the sea is only met where there are ships to meet it.
  const lanes = swims ? w.routes.filter(r => r.sea) : [];
  if (lanes.length && live.filter(q => q.sea).length < 1 + m.n / 9000 && chance(w, 0.35)) {
    const path = pick(w, lanes).path.filter(i => !m.land[i]);
    const i = path.length ? pick(w, path) : -1;
    if (i >= 0 && free(i)) lair(w, i);
    return;
  }
  const walkers = kinds.filter(x => !x.sea);
  let best = -1;
  let most = 0.25;
  for (let k = 0; k < 30; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    const s = wildness(w, i, walkers);
    if (s > most && free(i)) {
      most = s;
      best = i;
    }
  }
  if (best >= 0) lair(w, best);
}
/** Who lives round about: how many, which realm most of them answer to, and which people they are. */
function neighbours(w: World, q: Lair) {
  let near = 0;
  const pols = new Map<number, number>();
  const culs = new Map<number, number>();
  const at = shore(w, q.cell);
  if (at >= 0) {
    disk(w, at, q.sea ? LAIR.reachSea : LAIR.reach, i => {
      near += w.pop[i];
      if (w.own[i]) pols.set(w.own[i], (pols.get(w.own[i]) ?? 0) + w.pop[i]);
      culs.set(w.cul[i], (culs.get(w.cul[i]) ?? 0) + w.pop[i]);
    });
  }
  const most = (a: Map<number, number>) => [...a].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0]?.[0] ?? 0;
  const pol = most(pols);
  return { near, p: pol ? w.pol[pol] : null, cul: most(culs) };
}
export function beasts(w: World) {
  const n = w.m.nat;
  const wish = asked(w.cfg, 'monsters') ? dial(w.cfg, 'monsters') : n?.mana ? 1 : 0;
  if (!n || !wish || w.year < 60) return;
  const kinds = n.beasts.filter(x => x.monster);
  if (!kinds.length) return;
  w.lairs ??= [];
  const live = w.lairs.filter(q => !q.gone);
  if (
    live.length < (w.m.landCells.length / 1100) * wish &&
    chance(w, 0.026 * wish * Math.sqrt(w.laws[L.calamity]))
  ) {
    arrive(w, live, kinds);
  }
  for (const q of live) {
    if (!q.gone) year(w, q, n.beasts[q.beast]);
  }
  quarrel(w, live);
  wildMana(w);
}
function year(w: World, q: Lair, x: Beast) {
  const { near, p, cul } = neighbours(w, q);
  q.mind.wrath = Math.max(0, q.mind.wrath - 0.012);
  if (chance(w, LAIR.thinks)) turn(w, q, x, near, p, cul);
  if (q.stance === 'raids' && chance(w, near > 12 ? 0.035 : 0.012)) raid(w, q, x, p);
  if (q.stance === 'tribute') collect(w, q, p);
  if (q.stance === 'guards') guard(w, q);
  if (p && !q.gone) visit(w, q, x, p, near);
  if (!q.gone) crowd(w, q, x);
}
/** It thinks again about how it lives. */
function turn(w: World, q: Lair, x: Beast, near: number, p: Polity | null, cul: number) {
  const next = decide(w, q, near);
  if (next === q.stance) return;
  const was = q.stance;
  const at = placeOf(w, q.cell);
  if (was === 'tribute') q.pact = undefined;
  if (was === 'guards') q.ward = undefined;
  if (next === 'tribute') {
    if (p) demand(w, q, x, p);
    return;
  }
  q.stance = next;
  if (next === 'guards' && cul) {
    q.ward = { cul, since: w.year };
    const them = C(w.cultures[cul]);
    told(w, q, `Began to watch over the ${them}`);
    ev(
      w,
      'nature',
      2,
      fresh(w, [
        `Wolves keep away from ${at} this winter, and so do bandits. ${Q(q)} has taken a liking to the ${them}`,
        `A lost child walks home to ${at} and says that ${Q(q)} carried her. Nobody will hunt it now`,
        `${Q(q)} lies down across the pass above ${at}, facing outwards. The ${them} begin to leave it bread`,
      ]),
      q.cell,
    );
  } else if (next === 'sleeps' && was !== 'alone') {
    told(w, q, 'Went to sleep');
    ev(
      w,
      'nature',
      1,
      `${Q(q)} has not been seen near ${at} for a year. The brave put their ears to the ground and hear it breathing`,
      q.cell,
    );
  } else if (next === 'raids' && was === 'guards') {
    told(w, q, 'Turned on those it had guarded');
    ev(
      w,
      'nature',
      2,
      `${Q(q)} turns on the people it had watched over near ${at}. The old say that somebody must have broken a promise`,
      q.cell,
    );
  } else if (next === 'raids' && was === 'sleeps') {
    told(w, q, 'Woke, and woke hungry');
    ev(w, 'nature', 2, `${Q(q)} wakes near ${at}. It has been a long time, and it is hungry`, q.cell);
  }
}
const ASKS: Record<Toll, string> = {
  gold: 'its weight in gold, every year',
  lives: 'one young person, every spring',
  herds: 'the best of the herds, every autumn',
  company: 'a singer to keep it company, every winter',
};
const armsOf = (w: World, p: Polity) =>
  (know(w, p.cap, TK.iron) ? 0.12 : 0) +
  (know(w, p.cap, TK.battle) ? 0.2 : 0) +
  (know(w, p.cap, TK.gunpowder) ? 0.25 : 0) +
  (know(w, p.cap, TK.modern) ? 0.6 : 0);
/** It sends word of what it wants. A ruler gives in or does not, by what sort of ruler they are. */
function demand(w: World, q: Lair, x: Beast, p: Polity) {
  const R = p.ruler;
  const takes = tollOf(q);
  const fear = x.monster!.power * 0.55 + Math.min(0.35, q.raids * 0.07) + (takes === 'lives' ? -0.12 : 0.1);
  const spine = R.mart * 0.35 + R.amb * 0.25 + armsOf(w, p) + (R.great ? 0.3 : 0) + rnd(w) * 0.25;
  const at = placeOf(w, q.cell);
  if (spine > fear) {
    q.mind.wrath = clamp(q.mind.wrath + 0.35);
    q.stance = 'raids';
    told(w, q, `Asked ${P(p)} for ${ASKS[takes]}, and was refused by ${R.name}`);
    ev(
      w,
      'nature',
      2,
      `${Q(q)} asks ${P(p)} for ${ASKS[takes]}. ${fresh(w, [
        `${R.name} sends back the messenger’s hat, empty`,
        `${R.name} has the letter framed`,
        `The council votes for yes, and ${R.name} for no, and there it ends`,
        `${R.name} asks what it costs to have the same thing done to a neighbour, and gets no answer`,
        `${R.name} says that ${at} has thick walls. It has walls`,
        `${R.name} counts the spears, sleeps badly, and refuses`,
      ])}`,
      q.cell,
    );
    return;
  }
  q.stance = 'tribute';
  q.pact = { pol: p.id, takes, since: w.year, ruler: R.from };
  p.legit = clamp(p.legit - 0.08);
  told(w, q, `Was promised ${ASKS[takes]}, by ${R.name} of ${P(p)}`);
  ev(
    w,
    'nature',
    takes === 'lives' ? 3 : 2,
    fresh(
      w,
      takes === 'lives'
        ? [
            `${R.name} of ${P(p)} agrees to give ${Q(q)} one young person every spring, and ${at} is left in peace. The names are drawn from a jar`,
            `${at} buys its safety from ${Q(q)} with ${ASKS[takes]}. ${R.name} signs it at night`,
          ]
        : [
            `${R.name} of ${P(p)} will pay ${Q(q)} ${ASKS[takes]}. It is cheaper than a war, the council says`,
            `${Q(q)} is put into the accounts of ${P(p)}, under roads. It gets ${ASKS[takes]}`,
          ],
    ),
    q.cell,
  );
}
function collect(w: World, q: Lair, p: Polity | null) {
  const a = q.pact;
  const payer = a ? w.pol[a.pol] : null;
  if (!a || !payer || payer.died || p !== payer) {
    q.pact = undefined;
    q.stance = 'alone';
    return;
  }
  const at = shore(w, q.cell);
  if (a.takes === 'gold') {
    const g = Math.max(0, payer.gold * 0.012);
    payer.gold -= g;
    q.hoard += g;
  } else if (a.takes === 'lives') {
    q.dead += 0.001;
    if (at >= 0) disk(w, at, 3, i => (w.unrest[i] = clamp(w.unrest[i] + 0.006)));
  } else if (a.takes === 'company') {
    q.mind.heart = Math.min(0.95, q.mind.heart + 0.003);
  } else {
    q.mind.hunger = Math.max(0.2, q.mind.hunger - 0.004);
  }
  const R = payer.ruler;
  // Each new ruler looks at the bargain once.
  if (R.from !== a.ruler) {
    a.ruler = R.from;
    if (R.mart * 0.4 + R.amb * 0.3 + armsOf(w, payer) + (R.great ? 0.4 : 0) > 0.62 + rnd(w) * 0.3) {
      q.pact = undefined;
      q.stance = 'raids';
      q.mind.wrath = clamp(q.mind.wrath + 0.45);
      told(w, q, `${R.name} of ${P(payer)} stopped paying`);
      ev(
        w,
        'nature',
        2,
        `${R.name} of ${P(payer)} will not pay ${Q(q)} any more. It had been paid for ${w.year - a.since} years, and had come to think of it as love`,
        q.cell,
      );
      return;
    }
  }
  if (a.takes === 'lives' && chance(w, 0.012) && q.mind.wit > 0.4) {
    const who = someone(w, payer);
    q.mind.heart = clamp(q.mind.heart + 0.35);
    q.pact = undefined;
    q.stance = q.mind.heart > 0.55 ? 'guards' : 'alone';
    if (q.stance === 'guards') q.ward = { cul: payer.cul, since: w.year };
    q.foes.push({ y: w.year, who, pol: payer.id, why: 'offer', end: 'friend' });
    told(w, q, `${who}, sent up to be eaten, came down again. It asked for nobody after that`);
    ev(
      w,
      'nature',
      3,
      `${who}, is sent up to ${Q(q)} to be eaten, and in the morning walks back down. They had talked all night. It wants no one else`,
      q.cell,
    );
  }
}
/** Drives off sickness and armies, and lets its people sleep. */
function guard(w: World, q: Lair) {
  const ward = q.ward;
  const at = shore(w, q.cell);
  if (!ward || at < 0 || w.cultures[ward.cul]?.died) {
    q.ward = undefined;
    q.stance = 'alone';
    return;
  }
  const foes = new Map<number, number>();
  disk(w, at, LAIR.reach, i => {
    if (w.cul[i] !== ward.cul) return;
    w.unrest[i] *= 0.985;
    w.plag[i] *= 0.9;
    if (w.occ[i] && w.occ[i] !== w.own[i]) foes.set(w.occ[i], i);
  });
  for (const [id, cell] of foes) {
    const a = w.pol[id];
    a.mil *= 0.96;
    a.exhaust = clamp(a.exhaust + 0.03);
    if (!chance(w, 0.25)) continue;
    w.occ[cell] = 0;
    const last = q.life[q.life.length - 1];
    if (last && w.year - (last.to ?? last.y) < 20) continue;
    told(w, q, `Fell on the army of ${P(a)}`);
    ev(
      w,
      'nature',
      2,
      woven(w, ...campFalls(P(a), nearCity(w, cell), Q(q))),
      cell,
    );
  }
}
/** Names somebody of a people, with what they were before anyone had heard of them. */
function someone(w: World, p: Polity): string {
  const c = w.cultures[p.cul];
  const fem = chance(w, 0.5);
  const trades = know(w, p.cap, TK.writing)
    ? ['a scribe', 'a baker', 'a ferryman', 'a deserter', 'a beekeeper', 'a debtor', 'a youngest child']
    : ['a shepherd', 'a potter', 'a hunter', 'an orphan', 'a drummer', 'a youngest child'];
  return `${personName(w, w.langs, c.lang, fem)}, ${pick(w, trades)}`;
}
function raid(w: World, q: Lair, x: Beast, p: Polity | null) {
  const mo = x.monster!;
  if (q.sea) {
    wreck(w, q);
    return;
  }
  const at = nearCity(w, q.cell);
  let lost = 0;
  const guard = know(w, q.cell, TK.wards) ? 0.45 : 1;
  disk(w, q.cell, 3 + rint(w, 4), (i, f) => {
    const d = w.pop[i] * 0.2 * f * mo.power * guard;
    w.pop[i] -= d;
    lost += d;
    w.dev[i] *= 1 - 0.35 * f * guard;
    w.unrest[i] = clamp(w.unrest[i] + 0.16 * f);
  });
  q.raids++;
  q.dead += lost;
  if (p && q.mind.greed > 0.5) {
    const g = Math.max(0, Math.min(p.gold * 0.3, 30));
    p.gold -= g;
    q.hoard += g;
  }
  if (lost <= 0.4) return;
  told(w, q, `Came down on ${at}`);
  ev(
    w,
    'nature',
    lost > 15 && q.raids < 3 ? 2 : 1,
    fresh(w, [
      `${Q(q)} comes down on ${at} by night and takes what it likes`,
      `${Q(q)} raids the farms of ${at}. The bells are rung after it has gone`,
      `${Q(q)} visits ${at}. Survivors disagree about its size, but not about the result`,
      `Three villages near ${at} are empty this morning. ${Q(q)} ${mo.does}`,
    ]),
    q.cell,
  );
}
/** Ships that pass too near do not arrive. */
function wreck(w: World, q: Lair) {
  const m = w.m;
  const near = (i: number) => !m.land[i] && apart(m, i, q.cell) < sq(LAIR.reachSea);
  const hit = w.routes.filter(r => r.sea && r.path.some(near));
  if (!hit.length) return;
  const r = pick(w, hit);
  const [a, b] = [w.cities[r.a], w.cities[r.b]];
  const ships = 2 + rint(w, 12);
  q.raids++;
  q.sunk += ships;
  q.dead += ships * 0.03;
  q.hoard += r.v * 0.5;
  r.v *= 0.6;
  if (chance(w, 0.4)) w.routes.splice(w.routes.indexOf(r), 1);
  told(w, q, `Took ${ships} ships on the way from ${V(a)} to ${V(b)}`);
  ev(
    w,
    'trade',
    q.raids < 3 ? 2 : 1,
    fresh(w, [
      `${ships} ships leave ${V(a)} for ${V(b)} and none arrive. ${Q(q)} is seen near the place, not hurrying`,
      `${Q(q)} rises under the ${V(b)} fleet. Insurance in ${V(a)} doubles`,
      `The sea lane between ${V(a)} and ${V(b)} goes round now. ${Q(q)} has had ${q.sunk} ships`,
    ]),
    q.cell,
  );
}
/** Somebody goes up there: a ruler with an army, one person with a reason, or one person with a question. */
function visit(w: World, q: Lair, x: Beast, p: Polity, near: number) {
  const angry = q.raids > 0 || q.pact?.takes === 'lives' || q.mind.wrath > 0.4;
  const R = p.ruler;
  if (q.mind.wit > 0.55 && q.stance !== 'sleeps' && chance(w, 0.0012 * Math.min(5, 1 + near / 15))) {
    parley(w, q, p);
  } else if (
    angry &&
    q.stance !== 'guards' &&
    chance(w, 0.004 + Math.min(0.012, q.raids * 0.002) + (R.great ? 0.04 : 0))
  ) {
    hunt(w, q, x, p, true);
  } else if (angry && chance(w, 0.0025 * Math.min(4, near / 12))) {
    hunt(w, q, x, p, false);
  }
}
function parley(w: World, q: Lair, p: Polity) {
  const who = someone(w, p);
  const won = rnd(w) < 0.25 + q.mind.heart * 0.5 - q.mind.wrath * 0.4;
  const foe: Foe = { y: w.year, who, pol: p.id, why: 'talk', end: won ? 'friend' : 'refused' };
  q.foes.push(foe);
  q.mind.heart = clamp(q.mind.heart + (won ? 0.25 : -0.05));
  q.mind.wrath *= won ? 0.3 : 1;
  told(w, q, won ? `Talked for three days with ${who} and enjoyed it` : `Would not talk to ${who}`);
  ev(
    w,
    'nature',
    won ? 2 : 1,
    won
      ? `${who} from ${P(p)}, goes up to ask ${Q(q)} what it wants. It turns out that nobody ever had`
      : `${who}, goes to reason with ${Q(q)} and is sent home with a singed coat and one word, which is not repeated`,
    q.cell,
  );
}
function hunt(w: World, q: Lair, x: Beast, p: Polity, royal: boolean) {
  const mo = x.monster!;
  const R = p.ruler;
  const pupil = royal || !chance(w, 0.6) ? null : (champion(w, p.cul) ?? sent(w, p.cul));
  const who = royal ? R.name : (pupil?.who ?? someone(w, p));
  const ways = royal
    ? 0.1 + R.mart * 0.4 + (R.blessed ? 0.3 : 0) + (R.great ? 0.15 : 0) + Math.min(0.15, p.mil * 0.002)
    : range(w, 0, 0.45) + (pupil?.good ?? 0);
  const held = inHand(w, p);
  const odds = clamp(
    (held?.good ?? 0) + ways + armsOf(w, p) - mo.power * 0.35 - (q.sea ? 0.1 : 0),
    0.03,
    0.97,
  );
  if (rnd(w) >= odds) {
    q.tried++;
    q.mind.wrath = clamp(q.mind.wrath + 0.25);
    q.mind.heart = clamp(q.mind.heart - 0.12);
    q.foes.push({ y: w.year, who, pol: p.id, why: 'kill', end: royal ? 'fled' : 'died' });
    told(w, q, royal ? `Broke the army that ${who} of ${P(p)} brought` : `Killed ${who}, who had come alone`);
    if (royal) {
      swallowed(w, q, p);
      p.legit = clamp(p.legit - 0.08);
      p.exhaust = clamp(p.exhaust + 0.08);
    }
    ev(
      w,
      'nature',
      royal && q.tried < 3 ? 2 : 1,
      fresh(
        w,
        royal
          ? [
              `${P(p)} sends its best against ${Q(q)}. Two come back, and will not say what they saw`,
              `${R.name} of ${P(p)} marches on ${Q(q)} with banners and marches home without them`,
              `Another hunt for ${Q(q)} ends as the last one did`,
            ]
          : [
              `${who}, goes alone to kill ${Q(q)}. A boot is found in the spring`,
              `${who}, had a plan for ${Q(q)}. It is not known what the plan was`,
            ],
      ),
      q.cell,
    );
    return;
  }
  slay(w, q, x, p, who, royal);
}
function slay(w: World, q: Lair, x: Beast, p: Polity, who: string, royal: boolean) {
  const mo = x.monster!;
  const R = p.ruler;
  const years = w.year - q.since;
  const bare = who.split(',')[0];
  q.gone = w.year;
  q.by = `${who} of ${the(p.name)}`;
  q.foes.push({ y: w.year, who, pol: p.id, why: 'kill', end: 'slew' });
  told(w, q, `Was killed by ${bare} of ${P(p)}`);
  p.gold += q.hoard * 0.8;
  slain(w, q, p, bare);
  if (royal) {
    p.legit = clamp(p.legit + 0.25);
    R.deeds.push(`killed ${q.name}`);
  } else {
    // A hero nobody chose is a gift to a loved crown and a danger to a weak one.
    p.legit = clamp(p.legit + (p.legit > 0.5 ? 0.1 : -0.12));
  }
  const home = w.city[p.cap] ? w.cities[w.city[p.cap]] : null;
  home?.known.push({ name: bare, what: `who killed ${q.name}`, y: w.year });
  const gold = q.hoard > 12;
  ev(
    w,
    'nature',
    3,
    fresh(
      w,
      royal
        ? [
            `${R.name} of ${P(p)} goes up to the lair of ${Q(q)}, alone at the end${gold ? ', and comes back with more gold than the carts can carry' : ''}. The ${x.name} had ruled there for ${years} years`,
            `${Q(q)} is dead. ${R.name} of ${P(p)} had learned that it ${mo.weak}`,
            `The head of ${Q(q)} hangs over the gate of ${home ? V(home) : 'the capital'}. ${R.name} says it was luck, and nobody believes it`,
            `${R.name} of ${P(p)} waits nine nights for ${Q(q)}, and it comes on the ninth${gold ? '. The hoard takes a month to count' : ''}`,
            `No one sees how ${R.name} of ${P(p)} kills ${Q(q)}. The songs disagree, and ${R.name} will not settle it`,
            `${years} years after ${Q(q)} came, ${R.name} of ${P(p)} goes in with a spear and comes out without one`,
          ]
        : [
            `${who}, kills ${Q(q)}, which ${q.tried ? `${q.tried === 1 ? 'an army' : `${q.tried} hunts`} had failed to do` : 'nobody had dared to try'}. ${P(p)} does not know what to do with such a person`,
            `${who}, had learned that ${Q(q)} ${mo.weak}, and had told nobody. It was enough. All of ${P(p)} knows the name ${bare} now`,
          ],
    ),
    q.cell,
  );
}
/** Roads, ploughs and engines take away the empty country a beast needs. Some move on and some are simply not seen again. */
function crowd(w: World, q: Lair, x: Beast) {
  const at = shore(w, q.cell);
  if (at >= 0 && know(w, at, TK.electric) && chance(w, q.stance === 'guards' ? 0.004 : 0.02)) {
    q.gone = w.year;
    told(w, q, 'Was not seen again');
    ev(
      w,
      'nature',
      2,
      q.sea
        ? `Divers go down where ${Q(q)} lived and find ribs like a cathedral, and ${q.sunk ? 'a great many anchors' : 'nothing else'}`
        : `No one has seen ${Q(q)} for a generation. The new road goes straight through the lair, and the workers find only bones and old coins`,
      q.cell,
    );
    return;
  }
  if (q.sea || w.dev[q.cell] < 0.45 || !chance(w, 0.05)) return;
  let best = -1;
  let most = 0.3;
  disk(w, q.cell, 28, i => {
    const s = wildness(w, i, [x]);
    if (s > most) {
      most = s;
      best = i;
    }
  });
  if (best < 0) return;
  const was = nearCity(w, q.cell);
  q.cell = best;
  q.pact = undefined;
  q.ward = undefined;
  q.stance = 'alone';
  told(w, q, `Left ${was}, which had grown loud, for the country near ${nearCity(w, best)}`);
  ev(
    w,
    'nature',
    1,
    `${Q(q)} leaves the hills of ${was}. Too many ploughs. It is seen next near ${nearCity(w, best)}`,
    best,
  );
}
/** Two proud beasts cannot share a sky, and an envious one cannot share anything. */
function quarrel(w: World, live: Lair[]) {
  const m = w.m;
  if (live.length < 2 || !chance(w, 0.006 * live.length)) return;
  const a = pick(w, live);
  if (a.gone || a.stance === 'sleeps' || Math.max(a.mind.pride, a.mind.envy) < 0.5) return;
  const b = live
    .filter(q => q !== a && !q.gone && q.sea === a.sea)
    .sort((p, q) => apart(m, p.cell, a.cell) - apart(m, q.cell, a.cell))[0];
  if (!b || apart(m, b.cell, a.cell) > 1600) return;
  const might = (q: Lair) => w.m.nat!.beasts[q.beast].monster!.power * (0.5 + rnd(w));
  const [win, lose] = might(a) > might(b) ? [a, b] : [b, a];
  lose.gone = w.year;
  lose.by = win.name;
  win.hoard += lose.hoard;
  win.mind.pride = clamp(win.mind.pride + 0.2);
  told(w, win, `Killed ${Q(lose)}`);
  told(w, lose, `Was killed by ${Q(win)}`);
  ev(
    w,
    'nature',
    3,
    woven(w, ...beastsFight(Q(a), Q(b), a.sea ? null : nearCity(w, lose.cell), Q(lose))),
    lose.cell,
  );
}
/** Wild mana. It gives and takes without looking. */
function wildMana(w: World) {
  const m = w.m;
  if (!m.mana || !chance(w, 0.02 * Math.sqrt(w.laws[L.calamity]))) return;
  const i = m.landCells[rint(w, m.landCells.length)];
  if (m.mana[i] <= 0.45 || w.pop[i] <= 1.5) return;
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
