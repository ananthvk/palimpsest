// Things people pray to that are not gods, or not yet: a dragon, a dead king, a mountain that smokes, a ruined city. Fear
// and gratitude feed a cult and forgetting starves it. Where gods are more than belief, enough worship makes a new one.
import { apart } from '../around';
import { C, P, V, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { B } from '../kinds';
import { nearCity } from '../land';
import { godName } from '../language';
import { chance, pick, rint } from '../rng';
import { thinking } from '../machines';
import { JOBS } from '../machines/kinds';
import { doseOf } from '../herbs';
import { plantOf } from '../herbs/parts';
import { TK } from '../tech';
import { fromIdeas, pullOf } from './ideas';
import type { Lair } from '../beastmind';
import type { Polity, Ruler, World } from '../types';
import type { AuthKey } from './authority';

export type Was =
  | 'beast'
  | 'mortal'
  | 'mountain'
  | 'river'
  | 'grove'
  | 'plant'
  | 'sea'
  | 'city'
  | 'woe'
  | 'machine'
  | 'faith'
  | 'outsider'
  | 'voice'
  /** Somebody who is still alive. */
  | 'hero'
  /** Something with no mind, see ideas.ts. */
  | 'idea'
  /** What is left of one that died. */
  | 'echo';
export interface Told {
  y: number;
  s: string;
}
export interface Cult {
  id: number;
  was: Was;
  /** Which one: a lair, a city, a faith, or 0. */ ref: number;
  name: string;
  cell: number;
  /** The people who pray to it most. */ cul: number;
  y: number;
  /** Belief, from 0 to 100, and how far that has carried it: 0 spoken of, 1 feared or sung, 2 with shrines, 3 half a god. */
  heat: number;
  step: number;
  /** Thousands who live within its reach. */ souls: number;
  auth: AuthKey[];
  tale: Told[];
  /** Years it became a god, or was forgotten. */ rose?: number;
  gone?: number;
}
export const CULT = {
  most: 16,
  /** Belief needed for each step, and for godhood. */ steps: [0, 14, 32, 58, 88],
  /** Provinces around it where people know its name. */ reach: 9,
  /** Thousands of people who half fill it, as a share of the world. */ crowd: 0.02,
  decay: 0.985,
};
/** Whose country this is. Land that nobody lives in yet belongs to whoever lives nearest. */
export function peopleAt(w: World, cell: number): number {
  if (w.cul[cell]) return w.cul[cell];
  let best = -1;
  for (const i of w.m.landCells) {
    if (w.cul[i] && (best < 0 || apart(w.m, i, cell) < apart(w.m, best, cell))) best = i;
  }
  return best < 0 ? 1 : w.cul[best];
}
export const tell = (c: { tale: Told[] }, y: number, s: string) => {
  c.tale.push({ y, s });
  if (c.tale.length > 24) c.tale.splice(1, 1);
};
const living = (c: Cult) => !c.rose && !c.gone;
export const openCults = (w: World) => (w.divine?.cults ?? []).filter(living);

/** Starts a cult, unless there is one already or the world is praying to enough things. */
export function cultOf(
  w: World,
  q: Pick<Cult, 'was' | 'ref' | 'name' | 'cell' | 'auth'>,
  first: string,
  heat = 6,
): Cult | null {
  const d = w.divine!;
  if (
    d.cults.some(
      c => living(c) && ((c.was === q.was && c.ref === q.ref && c.cell === q.cell) || c.name === q.name),
    )
  ) {
    return null;
  }
  // A name that already belongs to a god is not free to be prayed to as anything else.
  if (w.pan?.gods.some(g => !g.fell && g.name === q.name)) return null;
  if (openCults(w).length >= CULT.most) return null;
  const c: Cult = {
    ...q,
    id: ++d.id,
    cul: peopleAt(w, q.cell),
    y: w.year,
    heat,
    step: 0,
    souls: 0,
    tale: [{ y: w.year, s: first }],
  };
  d.cults.push(c);
  return c;
}

// ---- where cults come from
const AUTH_OF_LAND: Partial<Record<number, AuthKey>> = {
  [B.Mountain]: 'mountain',
  [B.Forest]: 'forest',
  [B.Jungle]: 'forest',
  [B.Taiga]: 'frost',
  [B.Tundra]: 'frost',
  [B.Desert]: 'sand',
};
export function beastAuth(w: World, q: Lair): AuthKey[] {
  const x = w.m.nat?.beasts[q.beast];
  const out: AuthKey[] = ['beasts'];
  if (q.sea) out.unshift('sea');
  else if (x?.body.wings) out.unshift('storm');
  if (x?.monster?.hoards) out.push('hoard');
  const land = AUTH_OF_LAND[w.m.biome[q.cell]];
  if (land && !q.sea) out.push(land);
  if (q.dead > 40) out.push('death');
  return out;
}
/** What a ruler would be a god of, read off how they ruled. */
export function mortalAuth(r: Pick<Ruler, 'mart' | 'stew' | 'dipl' | 'piety' | 'amb' | 'mad'>): AuthKey[] {
  const by: [number, AuthKey][] = [
    [r.mart, 'war'],
    [r.stew, 'law'],
    [r.dipl, 'love'],
    [r.piety, 'dream'],
    [r.amb * 0.95, 'crowns'],
    [r.mad ? 1.1 : 0, 'freedom'],
  ];
  return by
    .sort((x, y) => y[0] - x[0])
    .slice(0, 3)
    .map(x => x[1]);
}
/** The death of someone people will not let go of. Called when a reign ends. */
export function mourn(w: World, p: Polity, r: Ruler) {
  if (!w.divine || r.beast !== undefined || r.mind) return;
  const deeds =
    r.won * 0.09 +
    (r.great ? 0.35 : 0) +
    (r.blessed ? 0.35 : 0) +
    Math.min(0.3, p.cells / 700) -
    (r.mad ? 0.2 : 0);
  if (deeds < 0.42 || !chance(w, deeds * 0.42)) return;
  const at = p.cap;
  const c = cultOf(
    w,
    { was: 'mortal', ref: p.id, name: r.name, cell: at, auth: mortalAuth(r) },
    `${r.name}, who ruled ${P(p)}, is buried at ${nearCity(w, at)}. People leave bread on the grave, and then stay to talk`,
    8 + 14 * clamp(deeds),
  );
  if (c && w.pol[p.id].cells > 20) {
    ev(
      w,
      'faith',
      0,
      `Bread is left on the grave of ${r.name} at ${nearCity(w, at)}, and by morning somebody has asked it for something`,
      at,
    );
  }
}
/** Somebody who has done too much for one person. People begin to touch the coat. */
function fromHeroes(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    const r = p.ruler;
    if (r.beast !== undefined || r.mind || r.won < 3 || w.year - r.from < 8) continue;
    const luck = 0.03 * r.won + (r.great ? 0.12 : 0) + (r.blessed ? 0.15 : 0) + 0.1 * r.mart;
    if (!chance(w, luck * 0.35)) continue;
    cultOf(
      w,
      { was: 'hero', ref: id, name: r.name, cell: p.cap, auth: mortalAuth(r) },
      `${r.name} of ${P(p)} has won ${r.won} wars. Mothers hold up their children to be touched, and a cut on the hand of ${r.name} closed while people were looking`,
      14,
    );
    return;
  }
}
function fromBeasts(w: World) {
  for (const q of w.lairs ?? []) {
    if (q.gone || w.year - q.since < 25 || !chance(w, 0.05 + 0.02 * Math.min(5, q.raids))) continue;
    const kind = q.ward
      ? 'watches over the valleys'
      : q.pact
        ? 'is paid every year'
        : 'comes down when it likes';
    cultOf(
      w,
      { was: 'beast', ref: q.id, name: q.name, cell: q.cell, auth: beastAuth(w, q) },
      `It ${kind} near ${nearCity(w, q.cell)}. People have begun to lower their voices when they say ${q.name}`,
    );
  }
}
/** A place that is more than a place: a high peak, a great river, an old wood, a wild sea. */
function fromLand(w: World) {
  if (!chance(w, 0.35)) return;
  const m = w.m;
  const i = m.landCells[rint(w, m.landCells.length)];
  if (w.pop[i] < 1) return;
  let was: Was | '' = '';
  let auth: AuthKey[] = [];
  if (m.biome[i] === B.Mountain && m.elev[i] > 0.62) {
    was = 'mountain';
    auth = m.fault[i] > 0.55 ? ['fire', 'mountain', 'sky'] : ['mountain', 'sky', 'memory'];
  } else if (m.flux[i] > 90) {
    was = 'river';
    auth = ['river', 'harvest', 'trade'];
  } else if (m.trees[i] > 0.7 && w.dev[i] < 0.4) {
    was = 'grove';
    auth = ['forest', 'beasts', m.temp[i] < 0.4 ? 'frost' : 'dream'];
  } else if (m.coast[i] && m.airs && w.pop[i] > 4) {
    was = 'sea';
    auth = ['sea', 'storm', 'trade'];
  }
  if (!was) return;
  if ((m.mana?.[i] ?? 0) > 0.5) auth[2] = 'mana';
  const kind = was;
  if (openCults(w).some(c => c.was === kind && apart(m, c.cell, i) < 900)) return;
  const name = godName(w, w.langs, w.cultures[peopleAt(w, i)].lang);
  const at = nearCity(w, i);
  const first: Record<string, string> = {
    mountain: `The mountain above ${at} is called ${name}, and nobody climbs the last part of it`,
    river: `The river at ${at} is called ${name}, and is thanked in spring and begged in autumn`,
    grove: `There is a wood near ${at} where nobody cuts. They call it ${name}, and speak to it`,
    sea: `Before the boats go out at ${at}, something is poured over the side for ${name}, who is the sea, or lives in it`,
  };
  cultOf(w, { was, ref: 0, name, cell: i, auth }, first[was]);
}
/** A plant that priests pray with, and that has begun to be prayed to. */
function fromPlants(w: World) {
  if (!chance(w, 0.12) || openCults(w).filter(c => c.was === 'plant').length > 2) return;
  const r = pick(
    w,
    w.religions.filter(q => q && !q.died && q.sacred && w.year - q.sacred.y > 60 && q.pop > 8),
  );
  if (!r) return;
  const p = plantOf(w.m, r.sacred!.key);
  const near = Array.from(w.m.landCells).filter(
    i => w.rel[i] === r.id && p.biomes.includes(w.m.biome[i]) && w.pop[i] > 0.5,
  );
  if (!near.length) return;
  const i = pick(w, near);
  const does = doseOf(w, r.sacred!.key)!.does;
  const name = godName(w, w.langs, w.cultures[peopleAt(w, i)].lang);
  cultOf(
    w,
    {
      was: 'plant',
      ref: p.id,
      name,
      cell: i,
      auth: [
        does.heals ? 'harvest' : does.mana ? 'mana' : 'dream',
        'forest',
        does.poison ? 'death' : 'memory',
      ],
    },
    `One ${p.name.toLowerCase()} near ${nearCity(w, i)} is older than the shrine beside it. It has been told so many secrets that people call it ${name}, and wait for it to answer`,
    10,
  );
}
function fromRuins(w: World) {
  if (!chance(w, 0.12)) return;
  const dead = w.cities.filter(t => t?.dead && w.year - t.dead > 80 && t.peak > 25 && w.pop[t.cell] > 0.2);
  if (!dead.length) return;
  const t = pick(w, dead);
  cultOf(
    w,
    { was: 'city', ref: t.id, name: t.name, cell: t.cell, auth: ['memory', 'death', 'law'] },
    `Nobody lives in ${V(t)} now. Shepherds near the walls swear that something answers`,
  );
}
const WOE_AUTH: Record<string, AuthKey[]> = {
  flood: ['river', 'death', 'sea'],
  gale: ['storm', 'sky', 'death'],
  wave: ['sea', 'storm', 'death'],
  slide: ['mountain', 'death', 'river'],
  avalanche: ['mountain', 'frost', 'death'],
  winter: ['frost', 'death', 'dream'],
  heat: ['sand', 'fire', 'death'],
  locusts: ['beasts', 'sand', 'harvest'],
  blight: ['harvest', 'sickness', 'forest'],
  fire: ['fire', 'death', 'freedom'],
  sand: ['sand', 'storm', 'memory'],
  star: ['sky', 'fire', 'void'],
  tide: ['sea', 'sickness', 'dream'],
  mana: ['mana', 'dream', 'void'],
};
/** After something terrible, people look for somebody to have done it. */
function fromWoes(w: World) {
  const b = w.woes?.worst.find(x => x.y > w.year - 5 && x.dead > 18);
  if (!b || !chance(w, 0.4)) return;
  const auth: AuthKey[] = WOE_AUTH[b.k] ?? ['sickness', 'death', 'sand'];
  const name = godName(w, w.langs, w.cultures[peopleAt(w, b.c)].lang);
  cultOf(
    w,
    { was: 'woe', ref: b.y, name, cell: b.c, auth },
    `It could not have been nobody, they said at ${nearCity(w, b.c)} when it was over. So they gave it a name, ${name}, and asked it not to do it again`,
    10,
  );
}
/** Worship of machines, once there are machines that answer. */
function fromMachines(w: World) {
  if (!chance(w, 0.2)) return;
  // People pray to the one they trust most, once it has enough to do that it might be listening.
  const q = thinking(w)
    .filter(x => x.given > 0.4)
    .sort((a, b) => b.trust - a.trust)[0];
  if (!q || q.trust < 0.45) return;
  const t = w.cities[q.city];
  cultOf(
    w,
    {
      was: 'machine',
      ref: t.id,
      name: q.name,
      cell: t.cell,
      auth: JOBS[q.job].auth,
    },
    `In ${V(t)} people have begun to ask ${q.name} for things that are not its job. The questions have stopped being about train times`,
    14,
  );
}
/** Misery calls, and not everything that hears it comes from here. */
function fromOutside(w: World) {
  if (w.year < 300 || !chance(w, 0.03) || openCults(w).some(c => c.was === 'outsider')) return;
  const m = w.m;
  let worst = -1;
  for (let k = 0; k < 60; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (w.pop[i] > 1 && w.unrest[i] > 0.6 && (worst < 0 || w.unrest[i] > w.unrest[worst])) worst = i;
  }
  if (worst < 0) return;
  const name = godName(w, w.langs, w.cultures[peopleAt(w, worst)].lang);
  cultOf(
    w,
    { was: 'outsider', ref: 0, name, cell: worst, auth: ['void', 'dream', 'sickness'] },
    `People near ${nearCity(w, worst)} have been having the same dream. It has a name in it, ${name}, and none of them can say who told them`,
  );
}

// ---- what feeds them
/** How much a cult has given people to talk about lately, against 1. */
function deeds(w: World, c: Cult): number {
  if (c.was === 'beast') {
    const q = w.lairs?.find(x => x.id === c.ref);
    if (!q) return 0;
    if (q.gone) return -1.2;
    return 0.7 + 0.12 * Math.min(6, q.raids) + (q.ward ? 0.8 : 0) + (q.pact ? 0.4 : 0);
  }
  if (c.was === 'mortal') return 0.55 + 0.9 * dying(w, c) + 0.5 * w.unrest[c.cell];
  if (c.was === 'hero') return heroic(w, c);
  if (c.was === 'idea') return 0.35 + 0.9 * pullOf(w, c) + 0.3 * w.unrest[c.cell];
  // An echo fades unless things go badly, when people try every name they know.
  if (c.was === 'echo') return 0.3 + 0.9 * w.unrest[c.cell];
  if (c.was === 'outsider') return 0.4 + 2.2 * w.unrest[c.cell];
  if (c.was === 'machine') return 1.1;
  // It lives, it is old, and it is asked something every day.
  if (c.was === 'plant') return 0.55 + (c.step > 1 ? 0.2 : 0);
  const hit = w.woes?.worst.some(x => x.y > w.year - 6 && apart(w.m, x.c, c.cell) < 120) ? 1.3 : 0;
  return (c.was === 'woe' ? 0.3 : 0.62) + hit + 0.35 * (w.boon[c.cell] - 1);
}
/** A living hero is prayed to while winning, and becomes a dead one like anybody else. */
function heroic(w: World, c: Cult): number {
  const p = w.pol[c.ref];
  if (p.died || p.ruler.name !== c.name) {
    c.was = 'mortal';
    tell(c, w.year, `Died, as people do. The prayers did not stop, and nobody told them to`);
    return 1;
  }
  return 1 + 0.12 * p.ruler.won - 0.25 * p.ruler.lost + (p.ruler.great ? 0.4 : 0);
}
/** A king is missed most when the realm is going down. */
const dying = (w: World, c: Cult) => {
  const p = w.pol[c.ref];
  return p?.died ? (w.year - p.died < 200 ? 0.7 : 0.1) : 1 - clamp(p.legit);
};
/** Knowing why things happen is hard on small gods. */
const doubt = (w: World, i: number) =>
  (know(w, i, TK.science) ? 0.55 : 1) * (know(w, i, TK.enlighten) ? 0.6 : 1);
export function believers(w: World, c: Cult): number {
  let s = 0;
  const r = CULT.reach + c.step * 3;
  for (const i of w.m.landCells) {
    if (apart(w.m, i, c.cell) < r * r) s += w.pop[i] * (w.cul[i] === c.cul ? 1 : 0.5);
  }
  return s;
}
export function growCult(w: World, c: Cult, most: number): boolean {
  c.souls = believers(w, c);
  const crowd = c.souls / (c.souls + CULT.crowd * (w.stats.pop + 1));
  c.heat = clamp(
    c.heat * CULT.decay +
      5.2 *
        deeds(w, c) *
        crowd *
        (c.was === 'machine' ? 1 : doubt(w, c.cell)) *
        (0.6 + 0.8 * w.cultures[c.cul].tr[1]),
    0,
    100,
  );
  if (c.heat < 2) {
    c.gone = w.year;
    tell(c, w.year, 'The last person who remembered the words stopped saying them');
    return false;
  }
  const at = nearCity(w, c.cell);
  const next = c.step + 1;
  if (next <= most && c.heat >= CULT.steps[next]) {
    c.step = next;
    if (next === 4) return true;
    const who = C(w.cultures[c.cul]);
    const lines = [
      '',
      `The ${who} have songs about ${c.name}, and the songs have started asking for things`,
      `${c.name} has a shrine near ${at}, and someone whose whole work is to sweep it`,
      `Sick people are carried to ${c.name} near ${at}, and some walk home. It is not a god. It is not far from one either`,
    ];
    // Asked long enough, a plant begins to answer.
    if (c.was === 'plant' && next === 2) {
      lines[2] = `${c.name} moves its leaves near ${at} when there is no wind, and only when somebody asks it something. The ${who} build a wall round it, and then a school`;
    }
    if (c.was === 'plant' && next === 3) {
      lines[3] = `${c.name} speaks. It is a tired sort of voice, near ${at}, and it has been listening for a long time. The first thing it asks for is less salt`;
    }
    tell(c, w.year, lines[next]);
    ev(w, 'faith', next - 1, lines[next], c.cell);
  } else if (c.step > 0 && c.heat < CULT.steps[c.step] * 0.55) {
    c.step--;
    tell(c, w.year, 'Fewer came that year, and the roof of the shrine was not mended');
  }
  // Half a god can do half a miracle, for those who live at its feet.
  if (c.step === 3 && chance(w, 0.12)) {
    const good = c.was !== 'outsider' && c.was !== 'woe';
    w.boon[c.cell] = clamp(w.boon[c.cell] * (good ? 1.25 : 0.8), 0.2, 1.8);
    w.unrest[c.cell] = clamp(w.unrest[c.cell] + (good ? -0.1 : 0.1));
    if (chance(w, 0.25)) {
      const s = good
        ? fresh(w, [
            `Rain falls on ${at} and nowhere else. ${c.name} is thanked, loudly`,
            `A child lost for nine days walks into ${at} and says that ${c.name} knew the way`,
            `Every ewe near ${at} has twins. ${c.name} gets the best of them`,
          ])
        : fresh(w, [
            `Milk turns and dogs leave ${at}. ${c.name} was not given what it was promised`,
            `Nobody near ${at} sleeps for a week. ${c.name} was speaking`,
          ]);
      tell(c, w.year, s);
      ev(w, 'faith', 0, s, c.cell);
    }
  }
  return false;
}
export function newCults(w: World) {
  if (openCults(w).length >= CULT.most) return;
  fromBeasts(w);
  fromLand(w);
  fromPlants(w);
  fromRuins(w);
  fromWoes(w);
  fromMachines(w);
  fromOutside(w);
  fromHeroes(w);
  fromIdeas(w);
}
