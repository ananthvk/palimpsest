// Names for the parts of a city, in its own language, and where on the plan each story lives.
import { hash01 } from '../sim/rng';
import type { CityLife } from './citylife';
import type { Spot, Tale } from './citylore';
import { len, near, type Plan, type Pt, type Use, type Ward } from './plan';

/** What each kind of quarter tends to be named after. */
const AFTER: Record<Use, string[]> = {
  market: ['market', 'gold', 'salt'],
  palace: ['king', 'great', 'gold'],
  temple: ['temple', 'god', 'star'],
  wonder: ['great', 'star', 'sun'],
  harbour: ['sea', 'salt', 'wind', 'water'],
  rich: ['oak', 'gold', 'sun', 'hill'],
  homes: ['hill', 'stone', 'oak', 'horse', 'grain', 'mother', 'wolf', 'moon', 'valley', 'fire'],
  crafts: ['river', 'water', 'iron', 'stone'],
  outskirts: ['valley', 'winter', 'wolf', 'forest', 'wind'],
  works: ['fire', 'iron', 'black'],
  station: ['iron', 'fort', 'stone'],
  towers: ['star', 'wind', 'eagle', 'white'],
  park: ['forest', 'oak', 'eagle'],
  fields: ['grain', 'valley'],
};
const BEFORE = ['old', 'new', 'white', 'red', 'black', 'great', 'sun', 'wolf', 'star', 'eagle', 'king'];
const glue = (a: string, b: string) => {
  const x = /[aeiouy]$/.test(a) && /^[aeiouy]/i.test(b) ? a.slice(0, -1) : a;
  return x + b.toLowerCase();
};
const SIDES = ['East', 'South-east', 'South', 'South-west', 'West', 'North-west', 'North', 'North-east'];
const PLAIN: Partial<Record<Use, string>> = {
  market: 'Market place',
  palace: 'The seat of power',
  temple: 'Temple quarter',
  harbour: 'Harbour',
  works: 'Works',
  station: 'Station quarter',
  park: 'Park',
};
/** Where a quarter lies and what it is for, on the Earth, where a name would have to be made up. */
function plainly(p: Plan, w: Ward, used: Set<string>): Quarter {
  const side = SIDES[Math.round((Math.atan2(w.p[1], w.p[0]) / (Math.PI * 2)) * 8 + 8) % 8];
  const far = len(w.p) / Math.max(1, p.r);
  const kind =
    w.use === 'fields'
      ? 'fields'
      : w.use === 'crafts'
        ? 'workshops'
        : w.use === 'outskirts' || far > 0.75
          ? 'edge'
          : far < 0.35
            ? 'centre'
            : 'quarter';
  const first = w.wonder ? w.wonder.name : (PLAIN[w.use] ?? `${side} ${kind}`);
  let name = first;
  for (let k = 2; used.has(name); k++) name = `${first} ${k}`;
  used.add(name);
  return { name, means: '' };
}
export interface Quarter {
  name: string;
  means: string;
}
/** A name for every quarter, none used twice. Young quarters are new, the first ones are old. */
export function quarters(p: Plan, l: CityLife): Quarter[] {
  const used = new Set<string>();
  if (l.real) return p.wards.map(w => plainly(p, w, used));
  return p.wards.map(w => {
    const list = AFTER[w.use];
    const r = (k: number) => hash01(p.in.seed, w.i, 700 + k);
    let name = '';
    let means = '';
    for (let k = 0; k < 9; k++) {
      const b = list[Math.floor(r(k * 2) * list.length)];
      const a = k === 0 && w.i < 5 ? 'old' : BEFORE[Math.floor(r(k * 2 + 1) * BEFORE.length)];
      if (a === b) continue;
      const alone = k === 0 && w.i % 3 === 0;
      name = alone ? l.words[b] : glue(l.words[a], l.words[b]);
      means = alone ? l.means[b] : `${l.means[a]} ${l.means[b]}`;
      if (!used.has(name) && name.length > 2 && name.length < 13 && name !== l.name) break;
    }
    used.add(name);
    return { name, means };
  });
}
/** Finds the spot of a story. It must be a place that exists in the year looked at. */
export function place(p: Plan, s: Spot, year: number): { p: Pt; ward: number } | null {
  const n = p.size(year);
  const built = p.wards.filter(w => w.i < n);
  if (!built.length) return null;
  const one = (l: Ward[]) => (l.length ? l[s.salt % l.length] : null);
  const of = (...u: Use[]) => built.filter(w => u.includes(w.use));
  const at = (w: Ward | null) => (w ? { p: w.p, ward: w.i } : null);
  const homes = of('homes', 'crafts', 'rich', 'outskirts', 'towers');
  const beside = (v: Pt) => ({
    p: v,
    ward: built.reduce((a, w) =>
      len([w.p[0] - v[0], w.p[1] - v[1]]) < len([a.p[0] - v[0], a.p[1] - v[1]]) ? w : a,
    ).i,
  });
  const rim = [...built].sort((a, b) => len(b.p) - len(a.p)).slice(0, Math.max(2, Math.ceil(n / 5)));
  switch (s.at) {
    case 'wonder':
      return at(built.find(w => w.wonder?.name === s.name) ?? null) ?? at(one(homes));
    case 'temple':
    case 'palace':
    case 'market':
    case 'harbour':
      return at(one(of(s.at))) ?? at(one(homes));
    case 'works':
      return at(one(of('works', 'station'))) ?? at(one(homes));
    case 'oldest':
      return at(one(homes.filter(w => w.i < 7))) ?? at(built[0]);
    case 'wall': {
      const w = p.walls.filter(x => x.y <= year).pop();
      const l = w?.lines.reduce((a, b) => (b.length > a.length ? b : a), [] as Pt[]);
      return l?.length ? beside(l[s.salt % l.length]) : at(one(rim));
    }
    case 'gate': {
      const w = p.walls.filter(x => x.y <= year).pop();
      return w?.gates.length ? beside(w.gates[s.salt % w.gates.length].p) : at(one(rim));
    }
    case 'river': {
      if (!p.river) return at(one(homes));
      const l = p.river.filter(v => len(v) < p.r);
      return l.length ? beside(l[s.salt % l.length]) : at(one(homes));
    }
    case 'edge':
      return at(one(rim));
    default:
      return at(one(homes)) ?? at(one(built));
  }
}
export interface Mark {
  tale: Tale;
  p: Pt;
  ward: number;
}
/** Marks for the stories already told by this year, nudged apart so that each can be pressed. */
export function marks(p: Plan, tales: Tale[], year: number): Mark[] {
  const o: Mark[] = [];
  for (const t of tales) {
    if (t.y > year) continue;
    const at = place(p, t.spot, year);
    if (!at) continue;
    const v: Pt = [at.p[0], at.p[1]];
    for (let k = 0; k < 12 && o.some(m => len([m.p[0] - v[0], m.p[1] - v[1]]) < 6); k++) {
      const a = k * 2.4 + t.spot.salt;
      v[0] = at.p[0] + Math.cos(a) * (3 + k);
      v[1] = at.p[1] + Math.sin(a) * (3 + k);
    }
    o.push({ tale: t, p: v, ward: at.ward });
  }
  return o;
}
/** Is a quarter by the water? For its description. */
export const waterside = (p: Plan, w: Ward) => !!p.river && near(w.p, p.river) < p.rw / 2 + 9;
