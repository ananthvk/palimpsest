// Which house is the smithy. Trades open when the town learns the tool they need, and close when something replaces them.
// Each takes a real house of the plan, chosen the same way every time, so the smith does not move when the town grows.
import { hash01 } from '../sim/rng';
import type { CityLife } from './citylife';
import { area, len, middle, near, type Plan, type Pt, type Use, type Ward } from './plan';

/** What was true of a city in one year. */
export interface Then {
  year: number;
  era: number;
  has: (tool: string) => boolean;
  war: CityLife['wars'][0] | null;
  sick: boolean;
  siege: boolean;
  cap: boolean;
  realm: string;
  faith: CityLife['faiths'][0] | null;
  walls: boolean;
  dead: boolean;
  now: boolean;
}
const last = <T extends { y: number }>(l: T[], year: number): T | null => {
  let o: T | null = null;
  for (const x of l) if (x.y <= year) o = x;
  return o;
};
const within = (l: [number, number][], y: number) => l.some(s => y >= s[0] && y <= s[1]);
/** Reads the records of a city for one year. Today is read off the living city instead, which also knows what was forgotten. */
export function thenOf(p: Plan, l: CityLife, year: number): Then {
  const now = year >= l.year;
  const ring = p.in.rings.reduce((a, r) => (r[0] <= year ? r : a), p.in.rings[0] ?? [0, 1, 0, 0]);
  const known = new Set(now ? l.now : Object.keys(l.since).filter(k => l.since[k] <= year));
  const wars = l.wars.filter(w => year >= w.from && year <= w.to && w.foes);
  return {
    year,
    era: now ? l.era : ring[2],
    has: t => known.has(t),
    war: wars[wars.length - 1] ?? null,
    sick: within(l.sick, year),
    siege: now && l.siege,
    cap: within(l.seat, year),
    realm: last(l.owners, year)?.name ?? '',
    faith: last(l.faiths, year),
    walls: p.walls.some(w => w.y <= year && year < w.upto) && !known.has('rifles') && !known.has('steam'),
    dead: p.in.dead > 0 && year >= p.in.dead,
    now,
  };
}
export interface TradeKind {
  key: string;
  name: string;
  /** One line about what goes on there. %t is what this world calls the tool. */ does: string;
  /** Every one of these must be known. */ needs: string[];
  /** Any one of these puts it out of business. */ until?: string[];
  only?: (t: Then, p: Plan, l: CityLife) => boolean;
  uses: Use[];
  by?: 'water' | 'road' | 'edge' | 'sea' | 'heart';
  /** One for this many quarters. */ per: number;
  most?: number;
  /** What the drawing does with the roof. */ look:
    | 'forge'
    | 'kiln'
    | 'vats'
    | 'yard'
    | 'hull'
    | 'mill'
    | 'columns'
    | 'stall'
    | 'plain'
    | 'big'
    | 'stack'
    | 'ring'
    | 'mast'
    | 'pad'
    | 'graves'
    | 'arch';
  tint?: string;
}
const TOWN: Use[] = ['homes', 'crafts', 'rich', 'outskirts'];
export const TRADES: TradeKind[] = [
  {
    key: 'smith',
    name: 'Smithy',
    does: 'The forge is lit before dawn. Ploughs, hinges, and blades when there is a war.',
    needs: ['bronze'],
    until: ['electric'],
    uses: ['crafts', 'homes', 'outskirts'],
    by: 'road',
    per: 11,
    most: 6,
    look: 'forge',
    tint: '#6f5a4c',
  },
  {
    key: 'potter',
    name: 'Potter',
    does: 'Kilns, and a yard full of things that did not survive the kiln.',
    needs: ['pottery'],
    until: ['railways'],
    uses: ['crafts', 'outskirts', 'homes'],
    by: 'water',
    per: 16,
    most: 4,
    look: 'kiln',
    tint: '#b5714a',
  },
  {
    key: 'baker',
    name: 'Bakery',
    does: 'Awake while everyone else sleeps, and forgiven for it by breakfast.',
    needs: ['farming', 'pottery'],
    uses: ['homes', 'rich', 'towers'],
    per: 9,
    most: 9,
    look: 'kiln',
    tint: '#c98a54',
  },
  {
    key: 'tanner',
    name: 'Tannery',
    does: 'Hides soak in coloured pits. It stands downwind, and the wind changes.',
    needs: ['herding', 'pottery'],
    until: ['electric'],
    uses: ['crafts', 'outskirts', 'homes'],
    by: 'water',
    per: 26,
    most: 3,
    look: 'vats',
  },
  {
    key: 'inn',
    name: 'Inn',
    does: 'Beds, stables, soup, and news from the road that is at most a month old.',
    needs: ['wheel'],
    until: ['flight'],
    uses: ['homes', 'outskirts', 'rich'],
    by: 'road',
    per: 13,
    most: 6,
    look: 'yard',
    tint: '#a9553c',
  },
  {
    key: 'hotel',
    name: 'Hotel',
    does: 'The same bed as in every other city, which is the point of it.',
    needs: ['flight'],
    uses: ['homes', 'towers', 'rich'],
    by: 'road',
    per: 22,
    most: 4,
    look: 'big',
    tint: '#c9b48a',
  },
  {
    key: 'mill',
    name: 'Watermill',
    does: 'The river turns the wheel, the wheel turns the stone, and the miller takes his share of the flour.',
    needs: ['irrigation', 'wheel'],
    until: ['steam'],
    only: (_, p) => !!p.river,
    uses: ['crafts', 'homes', 'outskirts'],
    by: 'water',
    per: 28,
    most: 3,
    look: 'mill',
  },
  {
    key: 'windmill',
    name: 'Windmill',
    does: 'It grinds when the wind likes. The miller is a patient person.',
    needs: ['rotation', 'wheel'],
    until: ['steam'],
    only: (_, p) => !p.river,
    uses: ['fields', 'outskirts'],
    by: 'edge',
    per: 30,
    most: 3,
    look: 'mill',
  },
  {
    key: 'granary',
    name: 'Granary',
    does: 'Grain for the winter, a clerk for the grain, and a cat for the mice.',
    needs: ['farming', 'pottery'],
    until: ['fertiliser'],
    uses: ['homes', 'crafts'],
    by: 'heart',
    per: 45,
    most: 2,
    look: 'big',
    tint: '#cdb36f',
  },
  {
    key: 'shipwright',
    name: 'Shipyard',
    does: 'A hull stands in its ribs. Somebody has already named it.',
    needs: ['boats'],
    until: ['minds'],
    only: (_, p) => !!p.shore || !!p.river,
    uses: ['harbour', 'crafts'],
    by: 'sea',
    per: 60,
    most: 2,
    look: 'hull',
  },
  {
    key: 'dyer',
    name: 'Dyers',
    does: 'Cloth dries on long lines, and the drain runs a different colour each day.',
    needs: ['irrigation', 'herding'],
    until: ['steam'],
    uses: ['crafts', 'homes'],
    by: 'water',
    per: 34,
    most: 2,
    look: 'vats',
  },
  {
    key: 'changer',
    name: 'Money changer',
    does: 'Foreign coins are weighed, bitten and sighed over.',
    needs: ['coinage'],
    until: ['banking'],
    uses: ['homes', 'rich', 'crafts'],
    by: 'heart',
    per: 50,
    most: 2,
    look: 'plain',
    tint: '#d0a53a',
  },
  {
    key: 'bank',
    name: 'Bank',
    does: 'Money sleeps here and wakes up slightly larger, or not at all.',
    needs: ['banking'],
    uses: ['rich', 'homes', 'towers'],
    by: 'heart',
    per: 40,
    most: 3,
    look: 'columns',
  },
  {
    key: 'school',
    name: 'School',
    does: 'Letters in the morning, sums after. The yard is louder than the market.',
    needs: ['writing'],
    uses: ['homes', 'rich'],
    per: 30,
    most: 5,
    look: 'yard',
    tint: '#8fa0a8',
  },
  {
    key: 'bath',
    name: 'Bath house',
    does: 'Hot water, cold water, and most of the politics of the quarter.',
    needs: ['masonry', 'irrigation'],
    until: ['electric'],
    uses: ['homes', 'rich'],
    per: 48,
    most: 2,
    look: 'columns',
  },
  {
    key: 'theatre',
    name: 'Theatre',
    does: 'A half ring of seats. The front row belongs to people who have been painted.',
    needs: ['philosophy'],
    uses: ['homes', 'rich'],
    per: 70,
    most: 1,
    look: 'ring',
  },
  {
    key: 'barracks',
    name: 'Barracks',
    does: 'Drill in the yard, dice in the hall.',
    needs: ['masonry', 'iron'],
    uses: ['homes', 'outskirts'],
    by: 'road',
    per: 55,
    most: 2,
    look: 'yard',
    tint: '#8a8f8f',
  },
  {
    key: 'university',
    name: 'University',
    does: 'People argue here professionally.',
    needs: ['universities'],
    uses: ['homes', 'rich'],
    per: 70,
    most: 2,
    look: 'yard',
    tint: '#a8674c',
  },
  {
    key: 'printer',
    name: 'Printing house',
    does: 'One page after another, wet, and one letter upside down.',
    needs: ['printing'],
    until: ['computers'],
    uses: ['homes', 'crafts'],
    by: 'heart',
    per: 45,
    most: 2,
    look: 'plain',
    tint: '#7f8a78',
  },
  {
    key: 'hospital',
    name: 'Hospital',
    does: 'Clean sheets, tired people, open all night.',
    needs: ['medicine'],
    uses: ['homes', 'towers', 'rich'],
    per: 38,
    most: 3,
    look: 'big',
    tint: '#e8ebe6',
  },
  {
    key: 'telegraph',
    name: 'Telegraph office',
    does: 'News arrives in taps. Bad news is shorter.',
    needs: ['telegraph'],
    until: ['computers'],
    uses: ['homes', 'rich'],
    by: 'heart',
    per: 80,
    most: 1,
    look: 'mast',
    tint: '#8d8472',
  },
  {
    key: 'factory',
    name: 'Factory',
    does: 'The whistle at six moves more people than the ruler does.',
    needs: ['steam'],
    uses: ['works', 'crafts'],
    per: 7,
    most: 14,
    look: 'stack',
  },
  {
    key: 'power',
    name: 'Power station',
    does: 'Every lamp in the city ends here.',
    needs: ['electric'],
    uses: ['works', 'outskirts', 'homes'],
    by: 'water',
    per: 60,
    most: 2,
    look: 'stack',
    tint: '#59636b',
  },
  {
    key: 'garage',
    name: 'Garage',
    does: 'What the smith’s grandchildren do.',
    needs: ['electric'],
    uses: ['homes', 'works', 'crafts'],
    by: 'road',
    per: 16,
    most: 6,
    look: 'plain',
    tint: '#7c8a92',
  },
  {
    key: 'airfield',
    name: 'Airfield',
    does: 'A long flat place where people wait.',
    needs: ['flight'],
    uses: ['fields'],
    by: 'edge',
    per: 90,
    most: 1,
    look: 'pad',
  },
  {
    key: 'radio',
    name: 'Radio mast',
    does: 'It talks to everyone at once, and hears nobody.',
    needs: ['radio'],
    uses: ['fields', 'homes'],
    by: 'edge',
    per: 90,
    most: 1,
    look: 'mast',
  },
  {
    key: 'burial',
    name: 'Burial ground',
    does: 'Outside the houses, facing the road, so that travellers read the names.',
    needs: ['pottery'],
    uses: ['fields'],
    by: 'road',
    per: 60,
    most: 2,
    look: 'graves',
  },
  {
    key: 'healer',
    name: 'House of charms',
    does: 'You say where it hurts, and somebody hums at it.',
    needs: ['charms'],
    uses: ['homes', 'rich'],
    per: 34,
    most: 3,
    look: 'ring',
    tint: '#7a6bb0',
  },
  {
    key: 'seer',
    name: 'Seer’s house',
    does: 'She opens the door before you knock, which is most of the advertising.',
    needs: ['sight'],
    uses: ['homes', 'outskirts'],
    per: 40,
    most: 2,
    look: 'ring',
    tint: '#5d5aa8',
  },
  {
    key: 'gate',
    name: 'Standing gate',
    does: 'Two arches and a queue. You arrive before your hat does.',
    needs: ['gates'],
    uses: ['homes', 'rich'],
    by: 'heart',
    per: 200,
    most: 1,
    look: 'arch',
  },
];
export interface Shop {
  id: string;
  t: TradeKind;
  ward: number;
  /** Which house of that quarter, or -1 when it stands in the open. */ house: number;
  p: Pt;
  /** Open since, as far as the records can say. */ y: number;
  name: string;
}
const attract = (p: Plan, by: TradeKind['by'], v: Pt): number => {
  switch (by) {
    case 'water':
      return Math.min(p.river ? near(v, p.river) : 99, p.shore ? near(v, p.shore) : 99);
    case 'sea':
      return p.shore ? near(v, p.shore) : p.river ? near(v, p.river) : 0;
    case 'road':
      return Math.min(...p.streets.map(s => near(v, s.p)), 60);
    case 'heart':
      return len(v) * 0.5;
    default:
      return 0;
  }
};
/** Quarters that could hold a trade, oldest first. Fields count only just outside the built town. */
function fitting(p: Plan, t: TradeKind, n: number): Ward[] {
  const open = t.uses.includes('fields');
  return p.wards.filter(w => {
    if (w.wild === 'wood' || !t.uses.includes(w.use)) return false;
    if (w.use === 'fields') return open && w.i >= n && len(w.p) < p.r + 26 && w.poly.length > 2;
    return w.i < n && w.i > 0 && w.houses.length > 0;
  });
}
/** Every trade in the city in one year. */
export function shops(p: Plan, l: CityLife, t: Then): Shop[] {
  if (t.dead) return [];
  const n = p.size(t.year);
  const out: Shop[] = [];
  const used = new Set<string>();
  TRADES.forEach((k, ki) => {
    if (!k.needs.every(t.has) || k.until?.some(t.has) || (k.only && !k.only(t, p, l))) return;
    // A trade that needs a town waits for one.
    if (n < Math.min(12, k.per * 0.3)) return;
    const all = fitting(p, k, n);
    if (!all.length) return;
    const want = Math.min(k.most ?? 9, Math.max(1, Math.round(n / k.per)));
    const good = (w: Ward) =>
      attract(p, k.by, w.p) +
      hash01(p.in.seed, w.i, ki + 400) * 14 +
      (k.by === 'heart' ? 0 : w.i * 0.35) +
      k.uses.indexOf(w.use) * 3;
    const chosen: Ward[] = [];
    for (const w of [...all].sort((a, b) => good(a) - good(b) || a.i - b.i)) {
      if (chosen.length >= want) break;
      if (chosen.every(c => len([c.p[0] - w.p[0], c.p[1] - w.p[1]]) > 16)) chosen.push(w);
    }
    const y = Math.max(...k.needs.map(q => l.since[q] ?? p.in.founded));
    chosen.forEach((w, j) => {
      let house = -1;
      let at: Pt = w.p;
      if (w.use !== 'fields') {
        let best = 1e9;
        w.houses.forEach((h, hi) => {
          if (used.has(`${w.i}.${hi}`) || (h.cut && h.cut <= t.year)) return;
          const m = middle(h.p);
          const s =
            attract(p, k.by, m) +
            hash01(w.i, hi, ki) * 3 -
            Math.min(6, Math.abs(area(h.p))) * (k.look === 'plain' ? 0 : 0.5);
          if (s < best) {
            best = s;
            house = hi;
            at = m;
          }
        });
        if (house < 0) return;
        used.add(`${w.i}.${house}`);
      }
      out.push({
        id: `${k.key}${j}`,
        t: k,
        ward: w.i,
        house,
        p: at,
        y: Math.max(y, w.i < n ? w.y : 0),
        name: sign(k, l, p.in.seed, j),
      });
    });
  });
  return out;
}
const SIGNS: [string, string][] = [
  ['white', 'wolf'],
  ['red', 'horse'],
  ['black', 'eagle'],
  ['great', 'oak'],
  ['old', 'star'],
  ['new', 'moon'],
  ['red', 'sun'],
  ['white', 'bridge'],
  ['black', 'grain'],
  ['old', 'king'],
  ['great', 'fire'],
];
const up = (s: string) => s[0].toUpperCase() + s.slice(1);
/** What is painted over the door. Inns have signs, the rest have the name of whoever runs them. */
function sign(k: TradeKind, l: CityLife, seed: number, j: number): string {
  const h = Math.floor(hash01(seed, j, k.key.length * 7 + k.key.charCodeAt(0)) * 1e6);
  if (k.key === 'inn' || k.key === 'hotel') {
    const [a, b] = SIGNS[h % SIGNS.length];
    return `The ${up(a)} ${up(l.means[b] ?? b)}`;
  }
  if (['school', 'theatre', 'university', 'hospital', 'bath'].includes(k.key)) {
    const [, b] = SIGNS[h % SIGNS.length];
    return `${l.words[b]} ${k.name.toLowerCase()}`;
  }
  if (
    [
      'smith',
      'potter',
      'baker',
      'tanner',
      'dyer',
      'changer',
      'printer',
      'seer',
      'healer',
      'garage',
      'shipwright',
    ].includes(k.key)
  )
    return `${k.name} of ${l.people[h % l.people.length]}`;
  return k.name;
}
