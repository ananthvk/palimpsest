// Sicknesses of a world and the long business of finding out about them. While nobody knows the cause, people keep what
// seems to help, which is not always what helps. Those who write down who died and where drop the bells first.
import { skill } from '../learning';
import { C, ev, know, woven } from '../core';
import { theyTry } from '../small-told';
import { cureUndone } from '../tellings';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { personName } from '../language';
import { chance, hash, pick, rnd, wpick } from '../rng';
import { isOn, num } from '../rules';
import { TK } from '../tech';
import { view } from '../thought/questions';
import type { Culture, World } from '../types';
import { PRACTICES, WAYS, type Way } from './kinds';

export interface Ill {
  name: string;
  way: Way;
  /** How deadly, around 1. */ force: number;
  /** Outbreaks so far, and the year of the last. */ n: number;
  y: number;
  dead: number;
  /** The outbreak that goes on now. */ run?: import('./outbreak').Outbreak;
}
export interface Ills {
  all: Ill[];
  /** Which of them each province has, counted from 1. */ at: Uint8Array;
  /** Peoples that have found the cause: year and who. */ found: Record<
    number,
    { y: number; by: string; c: number }
  >;
}
/** The sicknesses of a world, rolled once from its seed. */
function begin(w: World): Ills {
  const g = { rng: hash(w.cfg.seed, 4711) | 0 };
  const ways = (Object.keys(WAYS) as Way[]).filter(
    k => !WAYS[k].needs || (WAYS[k].needs === 'mana' ? !!w.m.mana : !!w.m.nat),
  );
  const all: Ill[] = [];
  for (const way of ways) {
    const names = [...WAYS[way].marks];
    const n = rnd(g) < 0.45 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const name = pick(g, names);
      names.splice(names.indexOf(name), 1);
      all.push({ name, way, force: 0.6 + rnd(g) * 0.9, n: 0, y: 0, dead: 0 });
    }
  }
  return { all, at: new Uint8Array(w.m.n), found: {} };
}
export const illsOf = (w: World): Ills => (w.ills ??= begin(w));
/** Which sickness a place invites. */
export function comes(w: World, i: number): Ill {
  const s = illsOf(w);
  const m = w.m;
  const c = w.city[i] ? w.cities[w.city[i]].civic : undefined;
  const lie = w.city[i] ? w.cities[w.city[i]].waste?.lie : undefined;
  const likes: Record<Way, number> = {
    water:
      0.4 +
      (c ? clamp(1.4 - c.water) : 0.3) +
      (m.flux[i] > 14 ? 0.5 : 0) +
      (lie?.sewage ?? 0) +
      (w.waste?.water[i] ?? 0),
    air: 0.5 + clamp(w.pop[i] / 60) + 0.3 * (lie?.smoke ?? 0),
    touch: 0.7 + (lie?.ward ?? 0),
    // Flies and rats come for the rubbish and stay for the people.
    bite: 0.2 + 0.8 * (lie?.rubbish ?? 0) * m.temp[i] + 1.2 * m.sick[i] + 0.4 * clamp(w.traffic[i]),
    food: w.boon[i] < 0.8 ? 1.6 : 0.15,
    crystal: 2.4 * (m.mana?.[i] ?? 0) + (m.mana ? (lie?.dregs ?? 0) : 0),
    spore: 0.3 + 0.8 * m.moist[i] * m.trees[i],
  };
  const x = wpick(w, s.all, q => likes[q.way])!;
  s.at[i] = s.all.indexOf(x) + 1;
  x.n++;
  x.y = w.year;
  return x;
}
/** What is left of a sickness once a people has done all it does about it, both for the sick and for the next one. */
export function guard(w: World, i: number): number {
  const s = w.ills;
  if (!s || !isOn(w, 'ills')) return 1;
  const q = s.all[s.at[i] - 1];
  return q ? q.force * guarded(w, w.cultures[w.cul[i]], q.way) * (1 - 0.35 * skill(w, w.cul[i], 'healer')) : 1;
}
/** What a people’s habits leave of a sickness. As long as nobody knows why a habit helps, it is kept by some, on some days. */
export function guarded(w: World, c: Culture | undefined, way: Way): number {
  if (!c) return 1;
  const kept = 0.3 + 0.7 * view(w, 'sickness', c.id);
  let left = 1;
  for (const k in c.cares) {
    const done = PRACTICES[k]?.against[way] ?? 1;
    left *= done < 1 ? 1 - (1 - done) * kept : done;
  }
  return Math.max(0.05, left);
}
export function ills(w: World) {
  const s = illsOf(w);
  for (const c of w.cultures) {
    if (!c || c.died || c.pop < 3 || (c.id + w.year) % 6) continue;
    const i = w.m.land[c.home] ? c.home : -1;
    if (i < 0) continue;
    const own = (c.cares ??= {});
    const knows = view(w, 'sickness', c.id);
    // A people that has buried many this lifetime will try anything.
    const scared = 0.15 + clamp(w.immu[i]) + (w.plag[i] > 0 ? 0.6 : 0);
    const pool = Object.entries(PRACTICES).filter(
      ([k, p]) =>
        !own[k] &&
        !remembers(w, c, k) &&
        (!p.tech || know(w, i, TK[p.tech])) &&
        (!p.knows || knows > 0.5) &&
        (k !== 'away' || w.m.mana) &&
        (k !== 'shield' || w.m.mana),
    );
    if (pool.length && chance(w, 0.12 * scared * num(w, 'ills.tries') * (1 + 2 * knows))) {
      const [key, p] =
        wpick(
          w,
          pool,
          ([, q]) => q.odds * (knows > 0.5 && !Object.values(q.against).some(v => v < 0.8) ? 0 : 1),
        ) ?? pool[0];
      own[key] = w.year;
      const first = !w.firsts[`care ${key}`];
      if (first) w.firsts[`care ${key}`] = w.year;
      ev(
        w,
        'culture',
        first && p.odds < 1.5 ? 1 : 0,
        p.knows
          ? `Doctors of the ${C(c)} near ${nearCity(w, i)} work out ${p.name}. This time they know why it helps`
          : woven(w, ...theyTry(C(c), nearCity(w, i), p.name, p.belief)),
        i,
      );
    }
    // Counting is a slow cure. It works on doctors.
    const counts =
      (know(w, i, TK.writing) ? 0.01 : 0) +
      (know(w, i, TK.math) ? 0.02 : 0) +
      (know(w, i, TK.science) ? 0.12 : 0) +
      0.5 * Math.max(0, knows - 0.4);
    for (const k of Object.keys(own)) {
      const a = Object.values(PRACTICES[k]?.against ?? {});
      if (a.some(v => v < 0.8) || !chance(w, counts)) continue;
      delete own[k];
      (c.unlearnt ??= {})[k] = w.year;
      ev(
        w,
        'culture',
        0,
        woven(
          w,
          ...cureUndone(
            nearCity(w, i),
            C(c),
            PRACTICES[k].name,
            a.some(v => v > 1),
          ),
        ),
        i,
      );
    }
    if (knows > 0.5 && !s.found[c.id]) {
      const by = personName(w, w.langs, c.lang, chance(w, 0.5));
      s.found[c.id] = { y: w.year, by, c: i };
    }
  }
  for (const r of w.routes) {
    if ((r.a + w.year) % 12) continue;
    const a = w.cultures[w.cul[w.cities[r.a].cell]];
    const b = w.cultures[w.cul[w.cities[r.b].cell]];
    if (!a || !b || a === b) continue;
    lend(w, a, b);
    lend(w, b, a);
  }
}
/** Whether a people still knows that a cure is none. It takes them two centuries to forget. */
const remembers = (w: World, c: Culture, k: string) => w.year - (c.unlearnt?.[k] ?? -999) < 200;
function lend(w: World, a: Culture, b: Culture) {
  const own = (b.cares ??= {});
  for (const k in a.cares)
    {if (!own[k] && !remembers(w, b, k) && chance(w, PRACTICES[k]?.knows ? 0.15 : 0.05)) own[k] = w.year;}
}
