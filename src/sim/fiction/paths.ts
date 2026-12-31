// Paths of power with ten rungs, from sequence 9 at the foot to sequence 0 at the top. What makes somebody powerful is a
// substance, and there is only so much of it on each path. Nobody can climb unless enough of it is free, and it is free
// again when somebody dies. So the top is narrow without any rule that says so. Climbing too soon ends badly.
import { churchOf } from '../words/phrases';
import { P, V, ev, fresh, index, upper } from '../core';
import { clamp } from '../dmath';
import type { AuthKey } from '../divine/authority';
import { authority } from '../divine/authority';
import { nearCity } from '../land';
import { personName } from '../language';
import { awaken, count } from '../pantheon';
import { chance, pick, rint, rnd, wpick } from '../rng';
import { num } from '../rules';
import type { City, Polity, World } from '../types';
import { packOf } from '.';
import { mostGods } from './gods';
import type { Move } from './moves';
import type { Page } from './page';

export interface Way {
  /** What the path is called. */ name: string;
  /** What its rungs are called, from sequence 9 to sequence 0. */ rungs: string[];
  /** What people on it can do, in a few words. */ does: string;
  /** What a god at the end of it would be god of. */ auth: AuthKey[];
  /** The god who sits at the end of it on the first day, if anybody does. */ held?: string;
}
export interface Group {
  name: string;
  kind: 'church' | 'secret';
  /** The names of the paths it has. */ ways: string[];
  /** For a church, the god it serves. */ god?: string;
  /** Knows that power is digested by playing its part. */ acts: boolean;
}
/** What a pack says about its paths. */
export interface Ways {
  ways: Way[];
  groups: Group[];
}
export interface Beyonder {
  id: number;
  name: string;
  way: number;
  seq: number;
  /** How far the last step is digested, 0 to 1. */ calm: number;
  born: number;
  /** The town, by number, and the group, by number. Below zero means nobody's. */ city: number;
  group: number;
}
export interface Sealed {
  name: string;
  way: number;
  amount: number;
  group: number;
  y: number;
}
export interface Paths {
  id: number;
  people: Beyonder[];
  sealed: Sealed[];
  /** Per path: how much there is in all, how much of it is free, and which god sits at the top. */
  whole: number[];
  loose: number[];
  top: number[];
  lost: number;
  told: [number, string][];
}

/** How much of the substance a person holds at each rung, from sequence 0 to sequence 9. */
export const HOLDS = [89, 55, 34, 21, 13, 8, 5, 3, 2, 1];
const LAW = {
  /** All there is on one path. */ whole: 235,
  /** How much is digested in a year at each rung, for those who know how. */
  digest: [0, 0.006, 0.01, 0.015, 0.025, 0.06, 0.12, 0.2, 0.3, 0.45],
  /** Those who do not know how are this much slower. */ blind: 0.45,
  /** Chance that a step up to this rung goes wrong, when all is digested. */
  risk: [0.6, 0.4, 0.35, 0.3, 0.3, 0.15, 0.1, 0.06, 0.04, 0],
  /** How many years somebody at this rung lives. */
  life: [1e9, 1200, 700, 450, 260, 92, 86, 82, 78, 76],
  /** Chance in a year to go for the next step when ready, and when not ready. */ ready: 0.14,
  hasty: 0.008,
  /** Chance in a year to lose control for no reason at all. */ slip: 0.0015,
  /** Chance that what the dead leave is locked away as a thing, and that such a thing gets out in a year. */
  seal: 0.35,
  escape: 0.002,
  /** Chance in a year that a church goes after somebody. */ hunt: 0.35,
  /** Most that such people can add to an army. */ arms: 0.35,
  recruit: 0.3,
};
/** Who stands where on the first day, on each path. */
const FIRST = [3, 4, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 9, 9];
const GRADES = [34, 13, 5, 0];

const some = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;
const tell = (s: Paths, y: number, line: string) => {
  s.told.push([y, line]);
  if (s.told.length > 40) s.told.shift();
};
/** News about somebody: loud when they stand high, silent when they do not. */
function said(w: World, s: Paths, seq: number, line: string, cell: number) {
  const weight = seq <= 0 ? 3 : seq <= 2 ? 2 : seq <= 5 ? 1 : 0;
  if (seq <= 4) tell(s, w.year, line);
  ev(w, 'god', weight, line, cell);
}
const townOf = (w: World, b: { city: number }): City | undefined => {
  const c = w.cities[b.city];
  return c && !c.dead ? c : undefined;
};
const cellOf = (w: World, b: Beyonder) => w.cities[b.city]?.cell ?? -1;
const rung = (d: Ways, b: Beyonder) =>
  `sequence ${b.seq}, ${d.ways[b.way].rungs[9 - b.seq]}, on the ${d.ways[b.way].name} path`;

/** The town where a group finds its people, or keeps them. A church needs its own faithful, others need a crowd. */
function townFor(w: World, g: Group | undefined): City | undefined {
  const god = g?.god ? w.pan?.gods.find(x => x.name === g.god) : undefined;
  const list = w.cities.filter(
    c => c && !c.dead && c.pop > 3 && (!god || w.pan!.of[w.rel[c.cell]] === god.id),
  );
  return list.length ? wpick(w, list, c => Math.sqrt(c.pop)) : undefined;
}
function newcomer(w: World, s: Paths, d: Ways, way: number, seq: number): Beyonder | null {
  if (s.loose[way] < HOLDS[seq]) return null;
  const having = d.groups.map((g, k) => ({ g, k })).filter(x => x.g.ways.includes(d.ways[way].name));
  const from = having.length && chance(w, 0.8) ? pick(w, having) : undefined;
  const town = townFor(w, from?.g);
  if (!town) return null;
  const lang = w.cultures[w.cul[town.cell]].lang;
  s.loose[way] -= HOLDS[seq];
  const b: Beyonder = {
    id: ++s.id,
    name: personName(w, w.langs, lang, chance(w, 0.45)),
    way,
    seq,
    calm: rnd(w) * 0.6,
    born: w.year - 18 - rint(w, 14) - (9 - seq) * 6,
    city: town.id,
    group: from?.k ?? -1,
  };
  s.people.push(b);
  return b;
}
/** Sets up who is on which path on the first day. */
export function openPaths(w: World, d: Ways): Paths {
  const s: Paths = {
    id: 0,
    people: [],
    sealed: [],
    whole: d.ways.map(() => LAW.whole),
    loose: d.ways.map(() => LAW.whole),
    top: d.ways.map(x => w.pan?.gods.find(g => g.name === x.held)?.id ?? 0),
    lost: 0,
    told: [],
  };
  d.ways.forEach((_, k) => {
    if (s.top[k]) s.loose[k] -= HOLDS[0];
    const known = d.groups.some(g => g.ways.includes(d.ways[k].name));
    for (const seq of FIRST) if (known || seq > 5) newcomer(w, s, d, k, seq);
  });
  return s;
}
const drop = (s: Paths, b: Beyonder) => s.people.splice(s.people.indexOf(b), 1);

/** Somebody is gone. What they held is free, or it is locked away as a thing that nobody should touch. */
function release(w: World, s: Paths, b: Beyonder, keeper = b.group) {
  drop(s, b);
  const amount = HOLDS[b.seq];
  if (amount < 2 || !chance(w, LAW.seal)) {
    s.loose[b.way] += amount;
    return;
  }
  const grade = GRADES.findIndex(least => amount >= least);
  const used = new Set(s.sealed.map(x => x.name));
  let number = 1 + rint(w, 998);
  const label = () => `${grade}-${String(number).padStart(3, '0')}`;
  while (used.has(label())) number++;
  s.sealed.push({ name: label(), way: b.way, amount, group: keeper, y: w.year });
}
/** What happens to a town when something that was a person comes loose in it. */
function harm(w: World, city: City | undefined, amount: number) {
  if (!city) return;
  const i = city.cell;
  w.pop[i] *= 1 - Math.min(0.35, amount * 0.006);
  w.unrest[i] = clamp(w.unrest[i] + Math.min(0.5, 0.02 + amount * 0.012));
}
function loseControl(w: World, s: Paths, d: Ways, b: Beyonder, why: string) {
  const town = townOf(w, b);
  const at = nearCity(w, cellOf(w, b));
  s.lost++;
  harm(w, town, HOLDS[b.seq]);
  said(
    w,
    s,
    b.seq,
    fresh(w, [
      `${b.name}, ${rung(d, b)}, loses control in ${at}. ${why}. The street is closed, and the neighbours are asked to remember a gas leak`,
      `Something in ${at} still answers to the name ${b.name}. It was ${rung(d, b)} until Tuesday. ${why}`,
      `${why}, and ${b.name} of ${at} is not a person any more. The ones who come to deal with it knew ${b.name} well`,
    ]),
    cellOf(w, b),
  );
  release(w, s, b);
}
/** One step up. It needs free substance for the difference, and steady nerves. */
function climb(w: World, s: Paths, d: Ways, b: Beyonder) {
  const to = b.seq - 1;
  const need = HOLDS[to] - HOLDS[b.seq];
  if (s.loose[b.way] < need) return;
  if (to === 0 && (s.top[b.way] || !w.pan || w.pan.gods.filter(g => !g.fell).length >= mostGods(w))) return;
  const risk = LAW.risk[to] * (1 + 3 * (1 - b.calm)) * num(w, 'paths.madness');
  if (chance(w, Math.min(0.97, risk))) {
    const why = b.calm < 0.95 ? 'The last step was not digested yet' : 'Everything had been done right';
    loseControl(w, s, d, b, why);
    return;
  }
  s.loose[b.way] -= need;
  b.seq = to;
  b.calm = 0;
  if (!to) {
    enthrone(w, s, d, b);
    return;
  }
  const at = nearCity(w, cellOf(w, b));
  const lines =
    to === 4
      ? [
          `${b.name} of ${at} takes the step to ${rung(d, b)}. From here on there is something in ${b.name} that people kneel to without deciding to`,
          `Every candle in ${at} leans the same way for a minute. ${b.name} is now ${rung(d, b)}, and will not grow old at the usual speed`,
        ]
      : [
          `${b.name} of ${at} reaches ${rung(d, b)}`,
          `In ${at} ${b.name} drinks something that should not be drunk, and lives. That makes ${rung(d, b)}`,
          `${b.name} asks not to be disturbed for three days. On the fourth, ${at} has somebody at ${rung(d, b)}`,
          `A cellar in ${at} is found swept, with a circle on the floor and an empty bottle in it. ${b.name} is ${rung(d, b)} now, and in excellent health`,
        ];
  said(w, s, to, fresh(w, lines), cellOf(w, b));
}
/** Somebody reaches the end of a path. There is a throne there, and it was empty. */
function enthrone(w: World, s: Paths, d: Ways, b: Beyonder) {
  const way = d.ways[b.way];
  const cell = cellOf(w, b);
  index(w);
  const g = awaken(w, w.cul[cell], {
    ear: 0.5,
    name: b.name,
    temper: authority(way.auth[0]).temper,
    power: 10,
    mind: false,
    at: cell,
    faith: churchOf(b.name),
    line: `The throne at the end of the ${way.name} path was empty. ${b.name} of ${nearCity(w, cell)} sits down on it, and is a god`,
  });
  g.born = w.year;
  g.what = `${way.rungs[9]}, who was a person once`;
  g.root = cell;
  g.rank = 0;
  g.auth = way.auth.map(k => ({ k, y: w.year, how: 'It lies at the end of the path' }));
  g.tale = [
    { y: b.born, s: `${b.name} was born, like anybody` },
    { y: w.year, s: `${b.name} reached sequence 0 of the ${way.name} path` },
  ];
  s.top[b.way] = g.id;
  tell(s, w.year, `${b.name} became a god at the end of the ${way.name} path`);
  drop(s, b);
  count(w);
}
/** A god that nobody prays to any more lets go of its throne. */
function emptyThrones(w: World, s: Paths, d: Ways) {
  s.top.forEach((id, k) => {
    if (!id || !w.pan?.gods[id - 1].fell) return;
    s.top[k] = 0;
    s.loose[k] += HOLDS[0];
    const line = `${w.pan.gods[id - 1].name} is gone, and the throne at the end of the ${d.ways[k].name} path is empty. Everybody who can see it is looking at it`;
    said(w, s, 1, line, -1);
  });
}
/** People of a church look for people of nobody. Whoever stands higher usually goes home. */
function hunt(w: World, s: Paths, d: Ways) {
  if (!chance(w, LAW.hunt * num(w, 'paths.hunts'))) return;
  const hidden = s.people.filter(b => b.group < 0 || d.groups[b.group].kind === 'secret');
  const prey = hidden.length ? wpick(w, hidden, b => 1 + (9 - b.seq) * 0.4) : undefined;
  const realm = prey ? w.own[Math.max(0, cellOf(w, prey))] : 0;
  if (!prey || !realm) return;
  const hunters = s.people.filter(
    b => b.group >= 0 && d.groups[b.group].kind === 'church' && w.own[Math.max(0, cellOf(w, b))] === realm,
  );
  if (!hunters.length) return;
  const by = wpick(w, hunters, b => HOLDS[b.seq]) ?? hunters[0];
  const wins = chance(w, HOLDS[by.seq] / (HOLDS[by.seq] + HOLDS[prey.seq] * 0.6));
  const [win, lose] = wins ? [by, prey] : [prey, by];
  const at = nearCity(w, cellOf(w, prey));
  const whose = prey.group < 0 ? 'who belonged to nobody' : `of the ${d.groups[prey.group].name}`;
  const line = wins
    ? `The ${d.groups[by.group].name} finds ${prey.name}, ${rung(d, prey)}, ${whose}, in a rented room in ${at}. It is over before the kettle boils`
    : `The ${d.groups[by.group].name} sends ${by.name} to a house in ${at}. ${prey.name}, ${rung(d, prey)}, walks out of it alone`;
  said(w, s, Math.min(win.seq, lose.seq) + 1, line, cellOf(w, prey));
  release(w, s, lose, win.group);
}
/** One of them gets out. */
function escape(w: World, s: Paths, d: Ways, x: Paths['sealed'][number]) {
  s.sealed.splice(s.sealed.indexOf(x), 1);
  s.loose[x.way] += x.amount;
  const town = townFor(w, d.groups[x.group]);
  if (!town) return;
  harm(w, town, x.amount);
  const line = `Sealed artifact ${x.name} is not where it should be. ${V(town)} finds out what it does before anybody finds out how. What was in it is free again`;
  said(w, s, x.amount >= 13 ? 3 : 5, line, town.cell);
}
/** Things that were locked away do not always stay there. */
function escapes(w: World, s: Paths, d: Ways) {
  for (const x of [...s.sealed]) {
    if (chance(w, LAW.escape * num(w, 'paths.escapes'))) escape(w, s, d, x);
  }
}
/** Homes are lost, people move. Somebody whose town is gone goes to another. */
function rehome(w: World, d: Ways, b: Beyonder) {
  if (townOf(w, b)) return;
  b.city = (townFor(w, d.groups[b.group]) ?? townFor(w, undefined))?.id ?? b.city;
}
/** The one year of it. */
export function paths(w: World) {
  const s = w.fiction?.paths;
  const d = packOf(w.cfg)?.paths;
  if (!s || !d) return;
  emptyThrones(w, s, d);
  for (const b of [...s.people]) {
    rehome(w, d, b);
    if (w.year - b.born > LAW.life[b.seq] + (b.id % 11) - 5) {
      if (b.seq <= 5) {
        const line = `${b.name}, ${rung(d, b)}, dies in ${nearCity(w, cellOf(w, b))} of nothing worse than age. Several people arrive at the funeral with a box`;
        said(w, s, b.seq + 1, line, cellOf(w, b));
      }
      release(w, s, b);
      continue;
    }
    const knows = b.group >= 0 && d.groups[b.group].acts;
    b.calm = clamp(b.calm + LAW.digest[b.seq] * (knows ? 1 : LAW.blind));
    const slip = LAW.slip * (1 + (9 - b.seq) * 0.3) * (1.2 - b.calm) * num(w, 'paths.madness');
    if (chance(w, slip)) loseControl(w, s, d, b, 'Nobody saw a reason');
    else if (chance(w, b.calm >= 0.95 ? LAW.ready : b.calm > 0.5 ? LAW.hasty : 0)) climb(w, s, d, b);
  }
  d.ways.forEach((_, k) => {
    const share = s.loose[k] / s.whole[k];
    if (chance(w, LAW.recruit * Math.min(1, share * 3) * num(w, 'paths.recruits'))) newcomer(w, s, d, k, 9);
  });
  hunt(w, s, d);
  escapes(w, s, d);
}

/** What a player can do to those who walk the paths. */
export function pathMoves(w: World): Move[] {
  const s = w.fiction?.paths;
  const d = packOf(w.cfg)?.paths;
  if (!s || !d) return [];
  const person = (id: number) => s.people.find(b => b.id === id)!;
  const best = [...s.people].sort((a, b) => a.seq - b.seq || a.born - b.born || a.id - b.id);
  const label = (b: Beyonder): [number, string] => [b.id, `${b.name}, ${rung(d, b)}`];
  const next = best.filter(b => b.seq > 0 && s.loose[b.way] >= HOLDS[b.seq - 1] - HOLDS[b.seq]);
  const out: Move[] = [];
  if (next.length) {
    out.push({
      key: 'potion',
      name: 'Hand somebody the next potion',
      says: 'The last step counts as digested, and the next one is taken at once. It can still go wrong, and then it goes wrong in a town. Only those are listed for whom enough of the substance is free',
      ask: 'Who drinks it',
      picks: next.slice(0, 40).map(label),
      does: (_, id) => {
        const b = person(id);
        b.calm = 1;
        climb(w, s, d, b);
        return s.people.includes(b) && b.calm === 1 ? 'The end of that path is taken, so there is nowhere to go.' : '';
      },
    });
  }
  if (best.length) {
    out.push({
      key: 'madden',
      name: 'Make somebody lose control',
      says: 'What was a person comes loose in the town where it lives. What it held is free for others, or is locked away as a thing',
      ask: 'Who',
      picks: best.slice(0, 40).map(label),
      does: (_, id) => {
        loseControl(w, s, d, person(id), 'A voice had been talking through the wall for a week');
        return '';
      },
    });
  }
  const begin = d.ways.map((x, k): [number, string] => [k, x.name]).filter(([k]) => s.loose[k] >= HOLDS[9]);
  if (begin.length) {
    out.push({
      key: 'begin',
      name: 'Start somebody on a path',
      says: 'A stranger in some town finds a bottle with a label, and is at sequence 9 by the evening',
      ask: 'Which path',
      picks: begin,
      does: (_, k) => {
        const b = newcomer(w, s, d, k, 9);
        if (!b) return 'Nobody could be found for that.';
        const at = nearCity(w, cellOf(w, b));
        tell(s, w.year, `${b.name} of ${at} began on the ${d.ways[k].name} path`);
        ev(w, 'god', 1, `${b.name} of ${at} finds a small bottle in a coat that was bought second hand. That makes ${rung(d, b)}`, cellOf(w, b));
        return '';
      },
    });
  }
  if (s.sealed.length) {
    out.push({
      key: 'unseal',
      name: 'Let a sealed artifact out',
      says: 'It does harm in the town where it was kept, and what is in it is free again for whoever climbs next',
      ask: 'Which one',
      picks: s.sealed.map((x, k): [number, string] => [k, `${x.name}, ${d.ways[x.way].name} path`]).slice(0, 60),
      does: (_, k) => {
        escape(w, s, d, s.sealed[k]);
        return '';
      },
    });
  }
  return out;
}
/** What such people add to the army of the realm they live in. Secret societies do not enlist. */
export function hiddenArms(w: World, p: Polity): number {
  const s = w.fiction?.paths;
  const d = packOf(w.cfg)?.paths;
  if (!s || !d) return 0;
  let sum = 0;
  for (const b of s.people) {
    if (b.group < 0 || d.groups[b.group].kind !== 'church') continue;
    const cell = cellOf(w, b);
    if (cell >= 0 && w.own[cell] === p.id) sum += HOLDS[b.seq];
  }
  return Math.min(LAW.arms, sum / 400) * num(w, 'paths.arms');
}
/** What the page of the world says about it. */
export function pathsPage(w: World): Page[] {
  const s = w.fiction?.paths;
  const d = packOf(w.cfg)?.paths;
  if (!s || !d) return [];
  const where = (b: Beyonder) => {
    const c = townOf(w, b);
    const realm = c && w.own[c.cell] ? w.pol[w.own[c.cell]] : undefined;
    // A realm named after its only town is not said twice.
    const p = realm && realm.name !== c!.name ? `, ${P(realm)}` : '';
    return c ? `${V(c)}${p}` : 'nobody knows where';
  };
  const best = [...s.people].sort((a, b) => a.seq - b.seq || a.born - b.born);
  const seat = (k: number) => {
    const g = s.top[k] ? w.pan?.gods[s.top[k] - 1] : undefined;
    return g ? `${upper(g.name)} sits at the end of it` : 'The throne at the end of it is empty';
  };
  return [
    {
      name: 'The paths',
      says: 'Power is a substance, and there is only so much of it on each path. It passes from the dead to the living, and that is why the top is narrow',
      rows: d.ways.map((x, k) => {
        const on = best.filter(b => b.way === k);
        const free = Math.round((100 * s.loose[k]) / s.whole[k]);
        const high = on.length
          ? on.length === 1
            ? `One person is on it, at sequence ${on[0].seq}`
            : `${on.length} people are on it. The highest is at sequence ${on[0].seq}`
          : 'Nobody is on it';
        return [
          `${x.name}`,
          `${x.does}. From sequence 9 up: ${x.rungs.join(', ')}. ${high}. ${free}% of its power is free. ${seat(k)}`,
        ];
      }),
    },
    {
      name: 'Those who stand highest',
      rows: best
        .slice(0, 14)
        .map(b => [
          b.name,
          `${d.ways[b.way].rungs[9 - b.seq]}, sequence ${b.seq} on the ${d.ways[b.way].name} path. ${b.group < 0 ? 'Belongs to nobody' : `Belongs to the ${d.groups[b.group].name}`}. Lives in ${where(b)}. ${Math.round(b.calm * 100)}% digested`,
        ]),
      log: s.told.slice(-12),
    },
    {
      name: 'Churches and secret societies',
      rows: d.groups.map((g, k) => {
        const n = s.people.filter(b => b.group === k).length;
        const kept = s.sealed.filter(x => x.group === k).length;
        return [
          g.name,
          `${g.ways.join(', ')}. ${n ? some(n, 'known member') : 'No known members left'}${kept ? `, ${some(kept, 'sealed artifact')}` : ''}`,
        ];
      }),
    },
    {
      name: 'Sealed artifacts',
      says: s.sealed.length ? undefined : 'None at the moment',
      rows: [...s.sealed]
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 12)
        .map(x => [
          x.name,
          `Left behind on the ${d.ways[x.way].name} path in year ${x.y}. ${x.group < 0 ? 'Nobody knows who has it' : `Kept by the ${d.groups[x.group].name}`}`,
        ]),
    },
  ];
}
