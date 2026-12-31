// The daily challenge: one world, one aim, the same for everyone. Whoever needs the fewest miracles did it best.
import { heads } from '../sim/amounts';
import type { PowerKey } from '../sim/powers';
import type { Shape } from '../sim/terrain';
export const FROM = 400;
interface R {
  id: number;
  name: string;
  cells: number;
  pop: number;
  died: number;
  born: number;
}
/** The little that a goal needs to see. Both the live frame and the bare simulation can give it. */
export interface Sight {
  year: number;
  land: number;
  people: number;
  pols: R[];
  rels: (R & { folk: boolean })[];
  cities: { id: number; name: string; pop: number; dead: number }[];
}
export interface Goal {
  key: string;
  name: string;
  need: number;
  /** Years allowed. */ years: number;
  /** `mark` is whoever was picked out in the first year. */ say: (mark: string) => string;
  pick?: (s: Sight) => number;
  at: (s: Sight, mark: number) => { v: number; now: string; who: string; id?: number };
  /** A word of advice, and powers worth trying first. */ tip: string;
  kit: PowerKey[];
  kind?: 'polity' | 'religion' | 'city';
}
const alive = <T extends { died: number }>(a: T[]) => a.filter(p => p && !p.died);
const best = <T>(a: T[], f: (t: T) => number) =>
  a.reduce<T | null>((b, x) => (!b || f(x) > f(b) ? x : b), null);
const pc = (x: number) => (x > 0 && x < 0.01 ? 'under 1%' : `${Math.round(100 * x)}%`);
const the = (n: string) => (/ /.test(n) ? `the ${n}` : n);
export const GOALS: Goal[] = [
  {
    key: 'crown',
    tip: 'Nothing makes an empire like a great ruler, and nothing breaks one like the next. Anoint, and watch for the day they die.',
    kit: ['anoint', 'heir', 'calm'],
    kind: 'polity',
    name: 'One crown',
    need: 0.1,
    years: 400,
    say: () => 'Make one realm rule 10% of all land',
    at: s => {
      const p = best(alive(s.pols), q => q.cells);
      const v = p ? p.cells / s.land : 0;
      return {
        v,
        now: p ? `${p.name} rules ${pc(v)}` : 'No one rules anything',
        who: p ? the(p.name) : '',
        id: p?.id,
      };
    },
  },
  {
    key: 'small',
    tip: 'A small realm needs someone worth following. Read its stars first, then anoint its ruler while there is still a realm to rule.',
    kit: ['anoint', 'gold', 'peace'],
    kind: 'polity',
    name: 'The underdog',
    need: 0.04,
    years: 400,
    say: m => `Raise ${the(m)}, one of the smallest realms in the world, until it rules 4% of all land`,
    pick: s =>
      best(
        alive(s.pols).filter(q => q.cells >= 12),
        q => -q.cells * 1e5 - q.id,
      )?.id ?? 0,
    at: (s, m) => {
      const p = s.pols.find(q => q.id === m);
      const v = p && !p.died ? p.cells / s.land : 0;
      return {
        v,
        now: p
          ? p.died
            ? `${p.name} is gone. Only a miracle can raise it now`
            : `${p.name} rules ${pc(v)}`
          : '',
        who: p ? the(p.name) : '',
        id: p?.id,
      };
    },
  },
  {
    key: 'giant',
    tip: 'It is too strong to fight from outside. Break it from within, then watch the pieces.',
    kit: ['schism', 'discord', 'revolt'],
    kind: 'polity',
    name: 'The giant',
    need: 1,
    years: 45,
    say: m => `Wipe ${the(m)}, the greatest realm in the world, from the map`,
    pick: s => best(alive(s.pols), q => q.cells * 1e5 - q.id)?.id ?? 0,
    at: (s, m) => {
      const p = s.pols.find(q => q.id === m);
      const v = !p ? 0 : p.died ? 1 : Math.max(0, 0.97 - p.cells / Math.max(60, s.land * 0.12));
      return {
        v,
        now: p ? (p.died ? `${p.name} is gone` : `${p.name} still holds ${p.cells} provinces`) : '',
        who: p ? the(p.name) : '',
        id: p?.id,
      };
    },
  },
  {
    key: 'faith',
    tip: 'Only a prophet can begin it. After that, turn hearts in the largest cities, or raise it a temple.',
    kit: ['prophet', 'convert', 'shrine'],
    kind: 'religion',
    name: 'A new voice',
    need: 0.11,
    years: 400,
    say: () => `Have a faith founded after year ${FROM} win 11% of all people`,
    at: s => {
      const r = best(
        alive(s.rels).filter(q => !q.folk && q.born > FROM),
        q => q.pop,
      );
      const v = r ? r.pop / (s.people + 1) : 0;
      return {
        v,
        now: r ? `${r.name} has ${pc(v)}` : 'No new faith has been founded yet',
        who: r ? the(r.name) : '',
        id: r?.id,
      };
    },
  },
  {
    key: 'city',
    tip: 'Great rulers build great capitals. A new idea at the right time does nearly as much.',
    kit: ['anoint', 'inspire', 'bless'],
    kind: 'city',
    name: 'A great city',
    need: 900,
    years: 400,
    say: () => 'Grow a city of 900,000 people',
    at: s => {
      const c = best(
        s.cities.filter(q => q && !q.dead),
        q => q.pop,
      );
      const v = c?.pop ?? 0;
      return {
        v,
        now: c ? `${c.name} has ${heads(v)} people` : 'There are no cities',
        who: c?.name ?? '',
        id: c?.id,
      };
    },
  },
  {
    key: 'shards',
    tip: 'Large realms hold the pieces together. Break the largest, then the next, before anyone gathers them up again.',
    kit: ['schism', 'revolt', 'madden'],
    name: 'A thousand banners',
    need: 50,
    years: 400,
    say: () => 'Break the world until 50 realms stand at once',
    at: s => {
      const n = alive(s.pols).length;
      return { v: n, now: `${n} realms stand`, who: 'a broken world' };
    },
  },
];
const SH: Shape[] = ['continents', 'pangaea', 'inland sea', 'archipelago', 'two worlds'];
export const today = () => Math.floor(Date.now() / 864e5);
/** Islands never break into enough pieces, so those days get a new faith instead. */
const goalOf = (day: number) => {
  const g = GOALS[(day * 5 + Math.floor(day / 6)) % GOALS.length];
  return g.key === 'shards' && SH[day % 5] === 'archipelago' ? GOALS.find(q => q.key === 'faith')! : g;
};
export const trialOf = (day: number) => ({
  goal: goalOf(day),
  cfg: { seed: (day * 7919) >>> 0, shape: SH[day % 5], w: 176, h: 110, land: 0.38 },
});

/** What is kept in the browser: the fewest miracles for each day it was done. */
const KEY = 'elsewhen-daily';
export const results = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
};
export function keep(day: number, n: number) {
  const r = results();
  if (r[day] === undefined || n < r[day]) {
    r[day] = n;
    try {
      localStorage.setItem(KEY, JSON.stringify(r));
    } catch {
      /* private window */
    }
  }
}
export function streak(day: number): number {
  const r = results();
  let n = 0;
  let d = r[day] === undefined ? day - 1 : day;
  while (r[d] !== undefined) {
    n++;
    d--;
  }
  return n;
}
