// Laws that only make sense where they were made. Used in worlds that are not Earth. Each is built from something that is
// really there: a beast in these hills, a plant, a moon, a body, a ruin, a ruler who should not have been one. If the
// thing is missing, the law cannot be written.
import { teachingOf } from './words/phrases';
import { isStrange } from './nature';
import { F, V, the } from './core';
import { hash, pick } from './rng';
import { bodyOf } from './axes';
import type { Ground } from './causes';
import type { Beast, Plant } from './life';

/** What the law says, why, and how badly it is taken. */
export type OddDraft = [say: string, why: string, grave: number];
type Maker = (g: Ground) => OddDraft | null;

const low = (s: string) => s.toLowerCase();
const some = <T>(g: Ground, a: T[] | undefined): T | undefined => (a?.length ? pick(g.w, a) : undefined);
const biome = (g: Ground) => g.w.m.biome[g.at];
const beasts = (g: Ground) =>
  g.w.m.nat!.beasts.filter(
    b => !b.died && !b.sea && !b.monster && b.folk === undefined && b.biomes.includes(biome(g)),
  );
const plants = (g: Ground, use?: Plant['use']) =>
  g.w.m.nat!.plants.filter(p => (use === undefined || p.use === use) && p.biomes.includes(biome(g)));
const body = (g: Ground) => bodyOf(g.w, g.w.cultures[g.cul].kind ?? 0);
const mount = (g: Ground) => (g.f['t.riding'] ? g.w.m.nat!.mount : null);
const seat = (g: Ground) => (g.w.city[g.at] ? V(g.w.cities[g.w.city[g.at]]) : '');
const an = (s: string) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${low(s)}`;
const temper = (b: Beast) =>
  b.temper > 0.6
    ? `the ${low(b.name)} does not forgive`
    : b.herd > 0.5
      ? `where one ${low(b.name)} goes, forty follow`
      : `the ${low(b.name)} was here first`;

const MAKERS: Maker[] = [
  g => {
    const b = some(g, beasts(g));
    return b ? [`Whoever meets ${an(b.name)} on a bridge must go back`, temper(b), 0.2] : null;
  },
  g => {
    const b = some(g, beasts(g));
    return b && seat(g)
      ? [
          `${an(b.name).replace(/^a/, 'A')} that walks into ${seat(g)} by itself may stay until it leaves by itself`,
          temper(b),
          0.25,
        ]
      : null;
  },
  g => {
    const b = some(
      g,
      beasts(g).filter(x => x.wits > 0.45),
    );
    return b
      ? [
          `${an(b.name).replace(/^a/, 'A')} may be called as a witness, but not cross-examined`,
          `the ${low(b.name)} is known to be clever`,
          0.1,
        ]
      : null;
  },
  g => {
    const b = some(
      g,
      beasts(g).filter(x => x.size > 2.5),
    );
    return b
      ? [
          `Doors must be wide enough for ${an(b.name)}, or have no walls beside them`,
          `the ${low(b.name)} is large and does not stop`,
          0.2,
        ]
      : null;
  },
  g => {
    const m = mount(g);
    return m
      ? [
          `Nobody may ride ${an(m.name)} that they have not first introduced themselves to`,
          `the ${low(m.name)} lets itself be ridden, and could stop`,
          0.15,
        ]
      : null;
  },
  g => {
    const p = some(g, plants(g, 'grain'));
    return p
      ? [
          `The first basket of ${low(p.name)} is left in the field, and whoever takes it feeds the village`,
          `everyone here lives on ${low(p.name)}`,
          0.3,
        ]
      : null;
  },
  g => {
    const p = some(g, plants(g, 'timber'));
    return p
      ? [
          `A house of ${low(p.name)} may be moved, but not sold`,
          `the ${low(p.name)} stood there before the house did`,
          0.2,
        ]
      : null;
  },
  g => {
    const p = some(
      g,
      plants(g).filter(x => !!x.bloom),
    );
    return p
      ? [
          `While the ${low(p.name)} is in flower no contract is valid`,
          'nobody can be trusted at that time of year',
          0.15,
        ]
      : null;
  },
  g => {
    const p = some(g, plants(g, 'drink'));
    return p
      ? [
          `Judges must drink ${low(p.name)} before a trial, and again after`,
          `the ${low(p.name)} grows by the court house`,
          0.15,
        ]
      : null;
  },
  g => {
    const p = some(g, plants(g, 'medicine'));
    return p
      ? [
          `One ${low(p.name)} must grow in every yard`,
          g.f.sick ? 'there has been sickness, and it helped' : `the ${low(p.name)} takes away fever`,
          0.2,
        ]
      : null;
  },
  g => {
    const p = some(g, plants(g, 'mana'));
    return p
      ? [
          `Nobody may sing near a flowering ${low(p.name)}`,
          `the ${low(p.name)} gives back what it hears`,
          0.35,
        ]
      : null;
  },
  g => {
    const m = some(g, g.w.m.nat!.moons);
    return m
      ? [
          `Debts are counted from one full ${m.name} to the next, and not in between`,
          `${m.name} can be seen by lender and borrower alike`,
          0.2,
        ]
      : null;
  },
  g => {
    const m = g.w.m.nat!.moons;
    return m.length > 1
      ? [
          `When ${m[0].name} and ${m[1].name} rise together, masters serve and servants complain`,
          'it happens seldom enough to be allowed',
          0.15,
        ]
      : null;
  },
  g => {
    const m = some(g, g.w.m.nat!.moons);
    return m
      ? [
          `A child born under a dark ${m.name} is given two names, and must answer to both`,
          'one of them is for the dark',
          0.1,
        ]
      : null;
  },
  g =>
    g.w.m.nat!.suns > 1
      ? ['Shade belongs to whoever casts it, and there are two to share', 'there are two suns', 0.15]
      : null,
  g => {
    const d = g.w.m.nat!.day;
    return d > 30 && isStrange(g.w.cfg.nature)
      ? [
          `Every household sleeps twice a day, and the bell is rung for both`,
          `a day is ${d} hours long`,
          0.15,
        ]
      : null;
  },
  g => {
    const b = body(g);
    if (!b) return null;
    if (b.body.wings > 0.5) {
      return [
        'Nobody may land on the roof of a court while it is sitting',
        'they have wings and little patience',
        0.3,
      ];
    }
    if (b.body.horns > 0) return ['Horns are to be capped indoors', 'they have horns, and ceilings', 0.2];
    if (b.body.tail > 0.9) {
      return [
        'A tail in a doorway counts as a person in a doorway',
        'they have long tails, and doors that close',
        0.1,
      ];
    }
    if (b.body.legs > 4) {
      return [
        `Shoes are sold by the ${b.body.legs}, never by the pair`,
        `they have ${b.body.legs} legs`,
        0.1,
      ];
    }
    if (b.body.eyes > 2) {
      return [
        'A witness must have seen it with at least half of their eyes',
        `they have ${b.body.eyes} eyes`,
        0.15,
      ];
    }
    return null;
  },
  g => {
    const b = body(g);
    if (!b) return null;
    if (b.body.hide === 'fur') {
      return ['Shed fur belongs to the house it was shed in', 'they shed every spring', 0.1];
    }
    if (b.body.hide === 'feathers') {
      return [
        'A dropped feather must be returned before nightfall',
        'a feather can be used to say who was there',
        0.15,
      ];
    }
    if (b.body.hide === 'scales') {
      return ['Nobody may be woken before the stones are warm', 'they are slow until the sun is up', 0.2];
    }
    if (b.body.hide === 'plates') {
      return [
        'A promise is scratched into the shell, where both can read it',
        'they have shells, and long memories',
        0.2,
      ];
    }
    return null;
  },
  g => {
    const f = g.w.m.nat!.folk[g.w.cultures[g.cul].kind ?? 0];
    return f.horn > 0 && f.beast < 0
      ? ['Horns are to be capped at weddings', 'they have horns, and cousins', 0.15]
      : f.life > 1.2
        ? [
            'A grudge runs out after ninety years, unless it is renewed in writing',
            'they live long enough to need a limit',
            0.2,
          ]
        : f.tall < 1.4 && f.beast < 0
          ? ['Shelves may not be higher than a raised hand', 'they are not tall, and tired of asking', 0.1]
          : null;
  },
  g => {
    const o = some(
      g,
      g.w.cities.filter(c => c?.dead && c.peak > 8 && g.w.own[c.cell] === g.p.id),
    );
    return o
      ? [
          `Nobody may take a stone from ${V(o)}, however useful it looks`,
          `${V(o)} has been empty since year ${o.dead}, and nobody wants to be asked why`,
          0.35,
        ]
      : null;
  },
  g => {
    const c = g.w.city[g.at] ? g.w.cities[g.w.city[g.at]] : null;
    const s = c?.scars?.[c.scars.length - 1];
    return c && s && s[1] > 0.25
      ? [
          `On the day of year ${s[0]} every lamp in ${V(c)} stays out until noon`,
          `the city was hurt that year, ${s[2]}`,
          0.2,
        ]
      : null;
  },
  g => {
    const q = g.p.reigns.filter(r => r.ep === 'the Mad')[0];
    return q
      ? [
          `The name ${q.name.split(' ')[0]} may not be given to a child, or to a boat`,
          `${q.name} the Mad ruled from year ${q.from} to ${q.to}, and that was enough`,
          0.2,
        ]
      : null;
  },
  g => {
    const q = g.p.reigns.filter(r => r.ep === 'the Great')[0];
    return q
      ? [
          `One chair at every table is kept for ${q.name}`,
          `${q.name} the Great ruled until year ${q.to}, and might be late`,
          0.1,
        ]
      : null;
  },
  g => {
    const l = g.w.lairs?.find(q => !q.gone && g.w.own[q.cell] === g.p.id);
    return l
      ? [
          `${l.name} is counted in the census, under trades`,
          `${l.name} lives in their hills and has not objected`,
          0.2,
        ]
      : null;
  },
  g => {
    const l = g.w.lairs?.find(q => q.gone && g.w.own[q.cell] === g.p.id);
    return l
      ? [
          `Children must be told that ${l.name} is asleep, not dead`,
          `${l.name} was driven out or killed in year ${l.gone}, and nobody is quite sure which`,
          0.1,
        ]
      : null;
  },
  g => {
    const c = g.w.city[g.at] ? g.w.cities[g.w.city[g.at]] : null;
    const x = c?.wonders.find(q => !q.gone);
    return c && x
      ? [`No house in ${V(c)} may cast its shadow on ${the(x.name)}`, 'it was expensive', 0.35]
      : null;
  },
  g => {
    const r = g.w.religions[g.rel];
    const s = pick(g.w, r.tenets);
    return s
      ? [
          `${r.god} is named as an heir in every will, and has never come to collect`,
          teachingOf(F(r), s),
          0.2,
        ]
      : null;
  },
  g => {
    const r = g.w.res[g.at];
    const n = r ? g.w.m.nat!.goods[r] : '';
    return n && r <= 4 && g.f['t.bronze']
      ? [
          `A bride, a groom and a judge must each be weighed against ${low(n)} once in their life`,
          `there is ${low(n)} in the ground there, and scales in every house`,
          0.1,
        ]
      : null;
  },
  g =>
    g.f.mana > 0.55
      ? [
          'Beds may not be placed along a line in the ground',
          'the ground hums there, and sleepers answer it',
          0.25,
        ]
      : null,
  g =>
    g.w.m.flux[g.at] > 25
      ? [
          'The river may sue, and has been given a lawyer',
          'it runs past the court, and it has flooded it before',
          0.2,
        ]
      : null,
];
/** One law of the realm's own, or nothing if nothing there asks for one. */
export function oddLaw(g: Ground, taken: (say: string) => boolean): OddDraft | null {
  if (!g.w.m.nat || !g.w.cfg.nature) return null;
  const start = hash(g.w.cfg.seed, g.w.year, g.p.id) % MAKERS.length;
  for (let k = 0; k < 6; k++) {
    const d = MAKERS[(start + k * 7) % MAKERS.length](g);
    if (d && !taken(d[0])) return [d[0][0].toUpperCase() + d[0].slice(1), d[1], d[2]];
  }
  return null;
}
