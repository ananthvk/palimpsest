// Forms of rule. A government is not a word but five answers: who decides, how they come to decide, how the parts hang
// together, who owns the land and the workshops, and how much is planned. Each answer has its price, and each changes for
// a reason. The old field `gov` stays as the rough class that the rest of the simulation reads.
import { dial } from './make';
import { because, ground, weigh, type Ground, type Lean } from './causes';
import { clamp } from './dmath';
import { P, cellsOf, ev, fresh } from './core';
import { formOf } from './forms';
import { chance, hash, rint } from './rng';
import { closeReign, crown, monarchic, newDyn, newRuler, rename } from './realm';
import {
  HOW,
  WHO,
  allowed,
  fxOf,
  join,
  type Axes,
  type Fx,
  type How,
  type Owns,
  type Parts,
  type Who,
} from './axes';
import { boost, ideas, risen, wants } from './ideas';
import type { Gov, Polity, World } from './types';

export interface Rule extends Axes {
  /** The class this was last squared with. */ gov: Gov;
  /** Since when, and why. */ y: number;
  why: string;
  /** The movement that brought it, in w.ideas. */ idea?: number;
  past: { name: string; from: number; to: number; why: string }[];
}
/** Numbers to tune. The world builder may override them later. */
export const RULING = {
  /** How strongly forms of rule bite. 0 turns their effects off. */ bite: 1,
  /** How often a cause for reform is acted on, per look. */ reform: 1,
  /** Years between looks at one realm. */ every: 5,
  /** Years a new form of rule is given before anyone may change it again. */ settle: 28,
  /** How often worlds that are not Earth start a people with a way of their own. */ strange: 0.55,
};

const NONE: Required<Fx> = { reach: 1, levy: 1, tax: 1, trade: 1, rot: 1, calm: 0 };
/** Everything that rule and law do to a realm, in one set of numbers. */
export function effects(w: World, p: Polity): Required<Fx> {
  if (!p.rule) return NONE;
  const x = join(fxOf(p.rule), (p.law && w.codes?.[p.law]?.fx) || NONE) as Required<Fx>;
  const b = RULING.bite * dial(w.cfg, 'bite');
  if (b === 1) return x;
  const f = (v: number) => 1 + (v - 1) * b;
  return {
    reach: f(x.reach),
    levy: f(x.levy),
    tax: f(x.tax),
    trade: f(x.trade),
    rot: f(x.rot),
    calm: x.calm * b,
  };
}

/** For other systems. */
export const axesOf = (w: World, p: Polity): Axes => p.rule ?? firstAxes(w, p);
/** How long someone holds office where it is not for life. */
export const termOf = (p: Polity) => (p.rule && HOW[p.rule.how].term) || (p.gov === 'republic' ? 6 : 5);

/** The answers a realm of this class would give before anyone has argued about them. */
function firstAxes(w: World, p: Polity): Axes {
  const [martial, , open, order, , sea] = w.cultures[p.cul].tr;
  const h = hash(w.cfg.seed, p.id, 31) / 4294967296;
  const base = (who: Who, how: How, parts: Parts, owns: Owns, plan = 0.1): Axes => ({
    who,
    how,
    parts,
    owns,
    plan,
  });
  switch (p.gov) {
    case 'tribe':
      return base(
        open > 0.5 ? 'many' : 'few',
        martial > 0.55 ? 'strength' : 'chosen',
        'confederation',
        'commons',
      );
    case 'horde':
      return base('one', 'strength', 'confederation', 'commons', 0);
    case 'city-state':
      return sea > 0.55 || p.trade > 6
        ? base('guilds', 'wealth', 'unitary', 'owners')
        : open > 0.6
          ? base('many', h < 0.4 ? 'lot' : 'vote', 'unitary', 'owners')
          : base('one', 'birth', 'unitary', 'crown');
    case 'chiefdom':
      return base('one', 'birth', 'unitary', open > 0.6 ? 'commons' : 'lords');
    case 'kingdom':
      return base('one', 'birth', 'unitary', order > 0.6 ? 'crown' : 'lords', order > 0.7 ? 0.25 : 0.1);
    case 'empire':
      return base('one', 'birth', 'empire', order > 0.45 ? 'crown' : 'lords', 0.2);
    case 'republic':
      return sea > 0.55 || p.trade > 8
        ? base('guilds', 'wealth', 'unitary', 'owners', 0.05)
        : open > 0.62
          ? base('many', h < 0.3 ? 'lot' : 'vote', 'unitary', 'owners')
          : base('few', 'chosen', 'unitary', 'owners');
    case 'theocracy':
      return base('priests', h < 0.5 ? 'prophecy' : 'chosen', 'unitary', 'temple', 0.2);
    case 'union':
      return base('many', 'vote', 'federation', 'owners', 0.15);
    case 'nation':
      return base('many', 'vote', 'unitary', 'owners', 0.15);
  }
}
/** Elsewhere a people may have found its own answer long before anyone wrote about it. */
function strange(w: World, p: Polity, a: Axes): Axes {
  if (!w.cfg.nature || w.cfg.fiction) return a;
  const folk = w.cultures[p.cul].kind ?? 0;
  const roll = (n: number) => hash(w.cfg.seed, p.cul, n) / 4294967296;
  if (roll(1) > RULING.strange) return a;
  const o = { ...a };
  const odd = <K extends string>(t: Record<K, { odd?: (w: World, folk: number) => boolean }>, n: number) => {
    const all = allowed(t, w, folk).filter(k => t[k].odd);
    return all[hash(w.cfg.seed, p.cul, n) % all.length];
  };
  if (roll(2) < 0.75) o.who = odd(WHO, 5);
  // Crowns pass by blood or by marriage in the rest of the simulation, so only the uncrowned choose in odd ways.
  if (!monarchic(p.gov) || p.gov === 'tribe' || p.gov === 'city-state') o.how = odd(HOW, 6);
  if (roll(3) < 0.3) o.owns = 'itself';
  return o;
}

/** A realm that has just been born, or whose class was changed elsewhere, answers the questions anew. */
function square(w: World, p: Polity, why: string) {
  const old = p.rule;
  const mother = !old && p.parent ? w.pol[p.parent]?.rule : undefined;
  let a = strange(w, p, firstAxes(w, p));
  if (mother && mother.gov === p.gov) a = { ...mother };
  else if (old && monarchic(old.gov) && monarchic(p.gov)) {
    // A bigger crown keeps its habits, and only the parts change.
    a = {
      ...a,
      who: old.who,
      how: monarchic(p.gov) && old.how === 'strength' ? 'birth' : old.how,
      plan: Math.max(old.plan, a.plan),
    };
    if (old.owns !== 'commons' || p.gov === 'chiefdom') a.owns = old.owns;
    if (old.parts === 'commonwealth') a.parts = 'commonwealth';
    if (old.gov === 'tribe' || old.gov === 'horde') a.who = w.cfg.nature ? old.who : 'one';
  }
  const past = old
    ? [...old.past, { name: formOf(w, p, old).name, from: old.y, to: w.year, why: old.why }].slice(-12)
    : [];
  p.rule = {
    who: a.who,
    how: a.how,
    parts: a.parts,
    owns: a.owns,
    plan: a.plan,
    gov: p.gov,
    y: w.year,
    why,
    past,
  };
}
/** Writes down new answers. Everything that must follow from them follows here. */
export function turn(
  w: World,
  p: Polity,
  to: Partial<Axes>,
  why: string,
  o: { gov?: Gov; idea?: number } = {},
) {
  if (!p.rule) square(w, p, p.how);
  const old = p.rule!;
  const name = formOf(w, p, old).name;
  const a: Axes = { who: old.who, how: old.how, parts: old.parts, owns: old.owns, plan: old.plan, ...to };
  const was = p.gov;
  let gov = o.gov ?? p.gov;
  if (gov === 'nation' && a.parts !== 'unitary') gov = 'union';
  if (gov === 'union' && a.parts === 'unitary') gov = 'nation';
  if (monarchic(gov) && gov !== 'tribe' && gov !== 'city-state' && gov !== 'horde') a.how = 'birth';
  const past = [...old.past, { name, from: old.y, to: w.year, why: old.why }].slice(-12);
  p.rule = { ...a, gov, y: w.year, why, past, ...(o.idea !== undefined ? { idea: o.idea } : {}) };
  p.gov = gov;
  if (monarchic(was) !== monarchic(gov) || (was === 'theocracy') !== (gov === 'theocracy')) {
    newOffice(w, p, was);
  }
  if (gov !== was || old.parts !== a.parts || o.idea !== undefined) rename(w, p);
  p.newLaw = w.year;
}
/** The last ruler goes, and someone takes a seat of another kind. */
function newOffice(w: World, p: Polity, was: Gov) {
  const g = p.gov;
  p.gov = was;
  closeReign(w, p, monarchic(was) ? 'overthrown' : 'removed');
  p.gov = g;
  const n = newRuler(w, p.cul, p.dyn, 45);
  if (monarchic(g)) n.dyn = newDyn(w, p.cul, p.id, n.name);
  crown(w, p, n);
  p.elect = w.year + termOf(p);
  if (p.bond === 'union') {
    p.over = 0;
    p.bond = '';
  }
}

interface Reform {
  /** Which movement this is an answer to, so that a founder is not needed for it. */ when: (
    a: Axes,
    g: Ground,
  ) => boolean;
  /** Reasons for it. The sum, over `bar`, is the chance. */ lean: Lean;
  bar: number;
  rate: number;
  to: Partial<Axes>;
  gov?: Gov;
  /** What the chronicle says, before the reason. */ tell: ((p: string, g: Ground) => string)[];
  /** Big enough for the history books. */ big?: boolean;
}
const old = (g: Ground) => g.w.year - (g.p.rule?.y ?? 0);
const crowned = (g: Ground) => monarchic(g.p.gov) && (g.p.gov === 'kingdom' || g.p.gov === 'empire');
const free = (g: Ground) => g.p.gov === 'nation' || g.p.gov === 'union';
const known = (g: Ground, k: string) => !!g.f[`t.${k}`];

/** Changes that come from circumstances and need no prophet. Order does not matter: each has its own causes. */
export const REFORMS: Reform[] = [
  {
    when: (a, g) => crowned(g) && a.owns === 'lords' && known(g, 'coinage'),
    lean: { stew: 0.5, trusted: 0.5, rich: 0.5, order: 0.4, 't.roads': 0.25 },
    bar: 0.7,
    rate: 0.06,
    to: { owns: 'crown' },
    tell: [p => `${p} takes its land back from the lords and pays its own soldiers`, p => `A clerk in ${p} adds up what the lords cost. ${p} pays its own soldiers from now on`, p => `The lords of ${p} are thanked, and asked for the keys. The army is on wages`],
  },
  {
    when: (a, g) => crowned(g) && a.owns === 'crown' && !known(g, 'banking'),
    lean: { rot: 0.7, weak: 0.7, poor: 0.5, far: 0.4, war: 0.2 },
    bar: 0.6,
    rate: 0.05,
    to: { owns: 'lords' },
    tell: [p => `${p} pays its captains in land, because it has nothing else to pay them in`, p => `There is no coin left in ${p}, so its captains are given villages`, p => `${p} hands out its fields to whoever will bring forty riders when called`],
  },
  {
    when: (a, g) => crowned(g) && a.who === 'one' && known(g, 'law'),
    lean: { weak: 0.9, weary: 0.5, poor: 0.4, order: 0.3, open: 0.3, unrest: 0.3 },
    bar: 0.75,
    rate: 0.06,
    to: { who: 'few' },
    tell: [
      (p, g) => `${g.p.ruler.name} of ${p} signs a charter. No new tax without the great families`,
      (p, g) => `The lords of ${p} lock the doors and wait. ${g.p.ruler.name} agrees to a council`,
    ],
  },
  {
    when: (a, g) => crowned(g) && a.who === 'few',
    lean: { proud: 0.6, trusted: 0.7, stew: 0.3, rich: 0.3, war: 0.2 },
    bar: 0.8,
    rate: 0.04,
    to: { who: 'one' },
    tell: [(p, g) => `${g.p.ruler.name} stops inviting the council of ${p}, and then stops explaining`],
  },
  {
    when: (a, g) => crowned(g) && a.who !== 'many' && known(g, 'enlighten'),
    lean: { trusted: 0.6, open: 0.5, 't.printing': 0.2, town: 0.3, trade: 0.2, unrest: 0.2 },
    bar: 0.7,
    rate: 0.09,
    to: { who: 'many', owns: 'owners' },
    tell: [
      p => `${p} keeps its crown and gives the last word to an elected house`,
      (p, g) =>
        `${g.p.ruler.name} of ${p} opens the first parliament, and is asked to leave the room before it starts`,
    ],
    big: true,
  },
  {
    when: (a, g) => crowned(g) && a.who === 'many' && a.parts !== 'commonwealth',
    lean: { far: 0.7, mixed: 0.7, open: 0.3 },
    bar: 0.5,
    rate: 0.08,
    to: { parts: 'commonwealth' },
    tell: [p => `The lands of ${p} each open an assembly of their own. They keep one crown between them`, p => `Every land of ${p} wants its own hall to argue in, and gets one. The crown stays where it is`],
    big: true,
  },
  {
    when: (a, g) => !monarchic(g.p.gov) && a.parts === 'unitary' && known(g, 'law') && g.p.cells > 24,
    lean: { far: 0.8, mixed: 0.7, open: 0.4, unrest: 0.3, order: -0.2 },
    bar: 0.75,
    rate: 0.07,
    to: { parts: 'federation' },
    tell: [p => `${p} becomes a federation. Its provinces will write laws of their own`, p => `The provinces of ${p} are allowed to disagree by law. It is a federation`],
    big: true,
  },
  {
    when: (a, g) => !monarchic(g.p.gov) && a.parts !== 'unitary',
    lean: { war: 0.4, proud: 0.4, order: 0.6, 'who.soldiers': 0.6, 'owns.state': 0.4 },
    bar: 0.85,
    rate: 0.05,
    to: { parts: 'unitary' },
    tell: [p => `${p} ends the rights of its provinces. From today there is one law and one capital`, p => `The provincial halls of ${p} are locked, and the keys sent to the capital`, p => `${p} replaces many kinds of law with one, and the capital writes it`],
    big: true,
  },
  {
    when: (a, g) => !monarchic(g.p.gov) && a.parts === 'federation',
    lean: { weak: 0.8, unrest: 0.4, mixed: 0.4, far: 0.3 },
    bar: 1,
    rate: 0.06,
    to: { parts: 'confederation' },
    tell: [p => `The provinces of ${p} take back everything but the flag. It is a confederation now`, p => `The capital of ${p} is left with a flag, a clerk and a very large building. The provinces do the rest`],
  },
  {
    when: (a, g) => (free(g) || g.p.gov === 'republic') && a.who !== 'soldiers' && a.who !== 'machines',
    lean: { weak: 0.8, weary: 0.7, unrest: 0.5, martial: 0.4, rot: 0.3 },
    bar: 1.05,
    rate: 0.12,
    to: { who: 'soldiers', how: 'strength', parts: 'unitary' },
    tell: [
      (p, g) =>
        `${known(g, 'flight') ? 'Tanks are' : 'Cannon are'} parked very neatly in front of the assembly of ${p}. The army is in charge`,
      p => `The generals of ${p} promise to hold power only until things are calm`,
    ],
    big: true,
  },
  {
    when: (a, g) => a.who === 'soldiers' && !monarchic(g.p.gov) && old(g) > 12,
    lean: { weak: 0.5, unrest: 0.6, trade: 0.3, open: 0.4, martial: -0.4, 't.radio': 0.2 },
    bar: 0.5,
    rate: 0.12,
    to: { who: 'many', how: 'vote' },
    tell: [p => `The generals of ${p} go back to their barracks, and the ballot boxes are dusted`, p => `The generals of ${p} hold an election, and are surprised to find that they meant it`],
    big: true,
  },
  {
    when: (a, g) => a.plan < 0.45 && a.owns === 'owners' && known(g, 'medicine') && known(g, 'steam'),
    lean: { unrest: 0.4, sick: 0.3, war: 0.4, weary: 0.4, town: 0.3, 't.electric': 0.3, open: 0.2 },
    bar: 0.7,
    rate: 0.09,
    to: { plan: 0.5 },
    tell: [p => `${p} starts to pay for schools, doctors and old age out of one purse`, p => `Being old, ill or six is no longer a private matter in ${p}. Everybody pays for it`],
  },
  {
    when: (a, g) => a.plan > 0.35 && a.owns === 'owners' && known(g, 'banking'),
    lean: { poor: 0.7, rot: 0.6, trade: 0.4, order: -0.3 },
    bar: 0.75,
    rate: 0.06,
    to: { plan: 0.1 },
    tell: [
      (p, g) =>
        `${p} sells its ${known(g, 'railways') ? 'railways' : 'mills'}, its mines and most of its opinions about prices`,
    ],
  },
  {
    when: (a, g) => a.owns === 'state' && old(g) > 25,
    lean: { rot: 0.8, poor: 0.5, trade: 0.4, open: 0.3, 't.computers': 0.3, weak: 0.4 },
    bar: 0.85,
    rate: 0.09,
    to: { owns: 'owners', plan: 0.3 },
    tell: [p => `${p} lets people own shops again. The first queue is for the shop, not for the bread`, p => `A woman in ${p} opens a shop, and nobody arrests her. By spring the street is full of them`],
    big: true,
  },
  {
    when: (a, g) => a.owns === 'collectives' && old(g) > 25,
    lean: { rot: 0.5, poor: 0.4, trade: 0.5, big: 0.4, open: 0.2 },
    bar: 0.85,
    rate: 0.06,
    to: { owns: 'owners', plan: 0.25 },
    tell: [p => `The common workshops of ${p} are divided into shares, and the shares are soon sold`, p => `${p} sells its workshops. The buyers seem to have known the price beforehand`],
  },
  {
    when: a => (a.owns === 'commons' || a.owns === 'temple' || a.owns === 'crown') && a.who !== 'one',
    lean: { trade: 0.7, 't.banking': 0.5, 't.printing': 0.2, town: 0.3 },
    bar: 0.8,
    rate: 0.06,
    to: { owns: 'owners' },
    tell: [p => `Land in ${p} may now be bought and sold like anything else, and fences follow`, p => `A field in ${p} can have a price now, and a stranger can pay it`, p => `The common pasture of ${p} is measured, cut up and sold. The geese are the last to hear`],
  },
  {
    when: (a, g) => a.who === 'many' && !monarchic(g.p.gov) && known(g, 'coinage'),
    lean: { trade: 0.7, rot: 0.7, order: -0.2, rich: 0.3 },
    bar: 1.1,
    rate: 0.05,
    to: { who: 'guilds', how: 'wealth' },
    tell: [p => `Votes in ${p} have a price now, and everyone knows it. The big houses of trade decide`, p => `Whoever pays for the roads in ${p} chooses where they go. The houses of trade are in charge`],
  },
  {
    when: (a, g) => (a.who === 'guilds' || a.who === 'few') && !monarchic(g.p.gov) && known(g, 'philosophy'),
    lean: { unrest: 0.7, open: 0.5, 't.enlighten': 0.4, town: 0.3 },
    bar: 0.75,
    rate: 0.07,
    to: { who: 'many', how: 'vote' },
    tell: [p => `The great families of ${p} give way, and everyone with a door of their own may vote`, p => `The great families of ${p} look out of the window and count the crowd. Afterwards the crowd may vote`],
  },
  {
    when: (a, g) => a.how === 'vote' && !monarchic(g.p.gov) && known(g, 'universities'),
    lean: { order: 0.6, rot: 0.6, craft: 0.4, stew: 0.2 },
    bar: 1.0,
    rate: 0.04,
    to: { who: 'scholars', how: 'exam' },
    tell: [p => `${p} replaces its elections with an examination. There is a past paper on every wall`, p => `To govern ${p} one now has to pass a test. The first question is about grain`],
    big: true,
  },
  {
    when: (a, g) => a.who === 'scholars' && old(g) > 30,
    lean: { unrest: 0.7, open: 0.4, weak: 0.5 },
    bar: 0.5,
    rate: 0.09,
    to: { who: 'many', how: 'vote' },
    tell: [p => `${p} fails its examiners, and holds an election`, p => `Somebody asks who examined the examiners of ${p}. There is an election by summer`],
  },
  {
    when: (a, g) => !monarchic(g.p.gov) && a.who !== 'machines' && known(g, 'minds'),
    lean: { rot: 0.7, craft: 0.6, weary: 0.4, order: 0.3, weak: 0.3 },
    bar: 0.8,
    rate: 0.06,
    to: { who: 'machines', how: 'chosen', plan: 0.7 },
    tell: [p => `${p} gives its budget to a machine for one year, and then forgets to ask for it back`, p => `${p} lets a machine do the sums, then the plans, then the rest`],
    big: true,
  },
  {
    when: (a, g) => a.who === 'machines' && old(g) > 25,
    lean: { unrest: 0.8, pious: 0.3, open: 0.3, weak: 0.4 },
    bar: 0.4,
    rate: 0.09,
    to: { who: 'many', how: 'vote', plan: 0.35 },
    tell: [p => `${p} thanks its machine, and takes the keys back`, p => `In ${p} people find that they miss being wrong. The machine is asked to stop deciding`],
    big: true,
  },
];
/** Elsewhere, what fills people with awe can end up in charge. */
export const WONDERS: Reform[] = [
  {
    when: a => a.who !== 'mages',
    lean: { mana: 0.7, 't.battle': 0.5, weak: 0.4, war: 0.3 },
    bar: 1.0,
    rate: 0.06,
    to: { who: 'mages' },
    tell: [p => `The mages of ${p} stop advising and start deciding`, p => `The council of ${p} asks its mages for advice, and then notices that nobody has overruled them in years`],
    big: true,
  },
  {
    when: a => a.who !== 'dead',
    lean: { 'say.dead': 0.6, 't.unquiet': 0.7, order: 0.3, rot: 0.4 },
    bar: 0.9,
    rate: 0.05,
    to: { who: 'dead' },
    tell: [p => `${p} no longer trusts the living. From now on the dead are asked first`, p => `The last council of ${p} is buried, and goes on being asked`],
  },
  {
    when: a => a.who !== 'god',
    lean: { zealot: 0.5, zeal: 0.5, pious: 0.5, unrest: 0.3 },
    bar: 0.9,
    rate: 0.04,
    to: { who: 'god' },
    tell: [p => `The highest seat in ${p} is left empty for a god. Someone still has to dust it`, p => `${p} is ruled by a god now, through people who say what it meant`],
  },
  {
    when: a => a.who !== 'beast',
    lean: { 'say.life': 0.6, rot: 0.6, mad: 0.8, unrest: 0.3 },
    bar: 0.8,
    rate: 0.04,
    to: { who: 'beast' },
    tell: [p => `After one quarrel too many, ${p} lets a sacred animal choose. It chooses the left door`, p => `${p} puts an animal on the seat of judgement. It has fewer relatives than the last one`],
  },
  {
    when: a => a.who !== 'one' && a.who !== 'many',
    lean: { unrest: 0.6, craft: 0.4, open: 0.3, weak: 0.5 },
    bar: 0.7,
    rate: 0.04,
    to: { who: 'many' },
    tell: [p => `People in ${p} say out loud that they could do it themselves, and then they do`, p => `In ${p} the crowd outside the hall goes in, and sits down`, p => `Someone in ${p} proposes a show of hands. It is still going on when the old guard goes home`, p => `The square of ${p} decides something, and it is done. After that nobody asks anywhere else`],
  },
];

/** The reason a reform happened, or none if its time has not come. */
function ripe(g: Ground, a: Axes, r: Reform): string {
  if (!r.when(a, g)) return '';
  const q = weigh(g, r.lean);
  if (q.sum <= r.bar || !q.top) return '';
  if (!chance(g.w, r.rate * RULING.reform * dial(g.w.cfg, 'reform') * Math.min(3, 1 + (q.sum - r.bar) * 2))) {
    return '';
  }
  return because(g, q.top, r.lean[q.top]);
}
/** Rulers change the rules when the reasons pile up. At most one thing at a time. */
function reform(w: World, p: Polity) {
  const a = p.rule!;
  if (w.year - a.y < RULING.settle || p.cells < 5) return;
  const g = ground(w, p);
  const list = w.cfg.nature && !w.cfg.fiction ? [...REFORMS, ...WONDERS] : REFORMS;
  const folk = w.cultures[p.cul].kind ?? 0;
  const start = rint(w, list.length);
  for (let k = 0; k < list.length; k++) {
    const r = list[(start + k) % list.length];
    if (r.to.who && !allowed(WHO, w, folk).includes(r.to.who)) continue;
    const why = ripe(g, a, r);
    if (!why) continue;
    const name = P(p);
    turn(w, p, r.to, why, { gov: r.gov });
    p.legit = clamp(p.legit + 0.08);
    if (p.cells > 14) {
      ev(
        w,
        'state',
        r.big && p.cells > 45 ? 2 : 1,
        `${fresh(
          w,
          r.tell.map(t => t(name, g)),
        )}. The reason: ${why}`,
        p.cap,
      );
    }
    return;
  }
}

/** Called by realm.ts when a crown falls or a class changes. Returns what to add to the news. */
export function remade(w: World, p: Polity, was: Gov): string {
  if (monarchic(was) && !monarchic(p.gov) && p.gov !== 'theocracy') {
    const q = risen(w, p);
    if (q) {
      const to = wants(q);
      const why = `the followers of ${q.by} wanted ${formOf(w, p, { ...firstAxes(w, p), ...to }).name.toLowerCase()}`;
      square(w, p, why);
      const gov = p.gov;
      Object.assign(p.rule!, to, { idea: q.id });
      if (gov === 'nation' || gov === 'union') {
        p.gov = p.rule!.gov = p.rule!.parts === 'unitary' ? 'nation' : 'union';
      }
      boost(w, p, q);
      p.newLaw = w.year;
      return `. In the streets they read ${q.book}, by ${q.by}`;
    }
  }
  const g = ground(w, p);
  const q = weigh(g, { unrest: 1, weak: 0.8, rot: 0.7, weary: 0.6, mixed: 0.4, 't.writing': 0.1, big: 0.5 });
  square(w, p, because(g, q.top));
  p.newLaw = w.year;
  return '';
}
/** A crown that rules by consent is harder to throw off. Used by realm.ts. */
export const steady = (p: Polity) =>
  p.rule && (p.rule.who === 'many' || p.rule.parts === 'commonwealth') ? 0.25 : 1;

/** One year of politics about politics. */
export function rule(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    if (!p.rule) square(w, p, `it began that way`);
    else if (p.rule.gov !== p.gov) remade(w, p, p.rule.gov);
    if ((w.year + id) % RULING.every === 0 && cellsOf(id).length) reform(w, p);
  }
  ideas(w);
}
