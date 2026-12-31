// A world where knowledge stops, or takes another road. Wars, faiths, dynasties, trade and art go on as ever. Only the list
// of what can be found out is another one. To add a road, add a row to ROADS.
import { NAME } from './words/names';
import { learn } from './core';
import { ERAS, TECHS, type Tech } from './tech';
import type { MapConfig } from './terrain';
import type { World } from './types';

export interface Age {
  /** The last age whose ideas can be had, by its place in ERAS. */ until?: number;
  /** Everybody begins with all the ideas of the ages up to this one. */ from?: number;
  /** Another road, by its key in ROADS. */ road?: RoadKey;
}
interface Road {
  name: string;
  note: string;
  until: number;
  from: number;
  /** Ideas of later ages that this road reaches all the same. */ also: string[];
  /** Ideas it never has. */ never: string[];
  /** What the ideas are called here, and how easily they come. */ tech: Record<string, Partial<Tech>>;
}
export const ROADS = {
  steam: {
    name: 'Steam',
    note: 'Nobody ever tames lightning. Everything that would have needed it is done with steam, brass and nerve.',
    until: 6,
    from: 4,
    also: ['flight', 'computers', 'fertiliser'],
    never: ['telegraph'],
    tech: {
      steam: { w: 0.7, note: 'It can move anything, and here it has to.' },
      railways: { w: 0.7 },
      flight: { name: 'Airships', note: 'Slow, large, and full of something that burns.', w: 0.45 },
      computers: {
        name: 'Counting engines',
        note: 'Forty thousand brass wheels. It takes a stoker to do sums.',
        w: 0.3,
      },
      fertiliser: { name: 'Bone mills', note: 'The fields eat what the towns leave.' },
    },
  },
  green: {
    name: NAME.sunAndGardens,
    note: 'Glass comes early and coal hardly at all. Nobody finds out what is inside an atom, or nobody says so.',
    until: 9,
    from: 5,
    also: ['towers'],
    never: ['atom', 'shield', 'fusion'],
    tech: {
      electric: { name: 'Sun glass', note: 'A roof that works for its living.', w: 0.6 },
      gunpowder: { w: 0.12 },
      rifles: { w: 0.1 },
      steam: { name: 'Wind and water wheels', note: 'Turned by whatever is passing.', w: 0.5 },
      railways: { name: 'Sun carriages', w: 0.4 },
      fertiliser: { name: 'Rotating gardens', w: 0.5 },
      medicine: { w: 0.5 },
      towers: { name: 'Hanging gardens', note: 'Lunch grows on the outside of the building.', w: 0.35 },
      genes: { w: 0.35 },
      computers: { w: 0.35 },
      space: { w: 0.12 },
    },
  },
} satisfies Record<string, Road>;
export type RoadKey = keyof typeof ROADS;

const whole = (x: unknown) =>
  Number.isInteger(x) && (x as number) >= 0 && (x as number) < ERAS.length ? (x as number) : undefined;
/** Reads the setting from a link. */
export function cleanAge(x: unknown): Age | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const q = x as Record<string, unknown>;
  const road = typeof q.road === 'string' && Object.hasOwn(ROADS, q.road) ? (q.road as RoadKey) : undefined;
  const age = { until: whole(q.until), from: whole(q.from), road };
  const kept = Object.entries(age).filter(([, v]) => v !== undefined);
  return kept.length ? Object.fromEntries(kept) : undefined;
}
const roadOf = (a: Age): Road | undefined => (a.road ? ROADS[a.road] : undefined);
const last = (a: Age) => a.until ?? roadOf(a)?.until ?? ERAS.length;
/** What this does to one idea. */
export function aged(c: MapConfig, t: Tech): Partial<Tech> {
  if (!c.age) return {};
  const road = roadOf(c.age);
  const late = t.era > last(c.age) && !road?.also.includes(t.key);
  return { ...road?.tech[t.key], ...(late || road?.never.includes(t.key) ? { off: true } : {}) };
}
/** Gives everybody what the world begins with, where it is told to begin later. */
export function headstart(w: World) {
  const a = w.cfg.age;
  if (!a) return;
  const from = Math.min(a.from ?? roadOf(a)?.from ?? -1, last(a));
  if (from < 0) return;
  for (const t of TECHS) {
    if (t.off || t.era > from || (t.mana && !w.m.mana)) continue;
    for (const i of w.m.landCells) if (t.where !== 'coast' || w.m.coast[i]) learn(w, i, t.id);
    w.firsts[t.key] = 1;
  }
}
/** What to say about it in a sentence. */
export function ageLine(a: Age | undefined): string {
  if (!a) return '';
  if (a.until !== undefined)
    {return `Knowledge ends with the ${ERAS[a.until].toLowerCase()} age, and nothing else does`;}
  return roadOf(a)?.note ?? '';
}
