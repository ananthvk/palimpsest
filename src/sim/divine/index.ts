// The divine: what people pray to, what comes of it, and how much any of it is real. In a world where gods are only
// belief there are still shrines and songs. Where they are more, belief makes gods, and gods make trouble.
import { asked, dial } from '../make';
import { chance, hash } from '../rng';
import { mostGods } from '../fiction/gods';
import { hasMana } from '../nature';
import { openPantheon, type Pan } from '../pantheon';
import type { MapConfig } from '../terrain';
import type { World } from '../types';
import { firstPowers, fromCult, fromFaith, silentFaiths, type First } from './ascend';
import { growCult, newCults, openCults, type Cult } from './cult';
import type { AuthKey } from './authority';
import { strain } from './strain';
import { engines, type Told as Clash } from './engines';
import { takeField } from './field';
import { gather, mortality } from './mortality';
import { rankGods } from './ranks';
import { thieves } from './theft';

export interface Divine {
  id: number;
  cults: Cult[];
  first: First[];
  /** Which half gods are out with which army this year. See field.ts. */
  field?: Record<number, { cult: number; good: number; war: number }>;
  /** What dead gods were gods of, until somebody picks it up. */ loose?: {
    k: AuthKey;
    of: string;
    y: number;
  }[];
  /** Divinity that fell to the ground when a god came apart, until something wakes in it. */ shards?: {
    y: number;
    cell: number;
    of: string;
    might: number;
  }[];
  /** What gods and engines did to each other, and when it last was serious. See engines.ts. */ told?: Clash[];
  struck?: number;
  /** Ideas that have a god of their own already. */ born?: number[];
}
const KEEP = 60;
/** How much gods matter, from 0 (belief and nothing more) to 2. Worlds with mana have real ones unless told otherwise,
 *  and so do two in three of those made from nothing. */
export const sway = (c: MapConfig) =>
  asked(c, 'gods')
    ? dial(c, 'gods')
    : hasMana(c.nature) || (c.nature === 'wild' && hash(c.seed, 606) % 3 > 0)
      ? 1
      : 0;

/** Makes room for gods in a world. Nobody is up there yet. `fair` makes the player pay like anyone else. */
export function openHeaven(w: World, hard: number, wise: boolean, fair: boolean): Pan {
  openPantheon(w, hard, wise, true);
  const pan = w.pan!;
  pan.phase = 'live';
  pan.you = 0;
  if (fair) pan.fair = true;
  return pan;
}
export function divine(w: World) {
  const d = (w.divine ??= { id: 0, cults: [], first: firstPowers(w) });
  const s = w.pan?.free ? Math.max(0.5, asked(w.cfg, 'gods') ? dial(w.cfg, 'gods') : 1) : sway(w.cfg);
  if (s > 0 && !w.pan && w.year < 3) openHeaven(w, 0.6 + 0.4 * s, false, false);
  const pan = w.pan?.free ? w.pan : null;
  if (w.year % 5 === 0) {
    newCults(w);
    const room = !!pan && pan.gods.filter(g => !g.fell).length < mostGods(w);
    for (const c of openCults(w)) {
      if (!growCult(w, c, pan ? 4 : 2)) continue;
      // A god needs room in the sky as well as people below. Until there is some, it waits.
      if (!room || !fromCult(w, pan!, c)) c.step = 3;
    }
    if (d.cults.length > KEEP) d.cults = d.cults.filter(c => !c.gone).slice(-KEEP);
  }
  if (!pan) return;
  takeField(w);
  if (w.year % 5 === 0) {
    rankGods(w, pan);
    mortality(w, pan);
  }
  strain(w, pan);
  engines(w, pan);
  gather(w, pan);
  if (w.year % 10 === 0 && w.year > 60) {
    const living = pan.gods.filter(g => !g.fell).length;
    const r = living < mostGods(w) ? silentFaiths(w, pan, 0.03)[0] : undefined;
    if (r && chance(w, (0.1 * s) / (1 + living * 0.6))) fromFaith(w, pan, r.id);
  }
  // In a world of fiction a god is a certain god. There is nothing about it that another could carry off.
  if (!w.fiction) thieves(w, pan, pan.you ?? 0);
}
