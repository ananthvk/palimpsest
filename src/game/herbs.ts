// Plants, mixtures and sicknesses, as their pages show them.
import { C, P } from '../sim/core';
import { doseOf, herbName } from '../sim/herbs';
import { EFFECTS, PART_NAME, bounty, type Effect, type Part } from '../sim/herbs/parts';
import { guarded, illsOf } from '../sim/ills';
import { PRACTICES, WAYS } from '../sim/ills/kinds';
import { nearCity } from '../sim/land';
import { natureOf } from '../sim/nature';
import type { World } from '../sim/types';

const plants = (w: World) => (w.m.nat ?? natureOf(w.cfg, w.m)).plants;
const effects = (does: Partial<Record<Effect, number>>): [string, number][] =>
  (Object.entries(does) as [Effect, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([e, v]) => [EFFECTS[e].says, v]);
export interface PlantD {
  id: number;
  parts: {
    name: string;
    does: [string, number][];
    hook: number;
    /** Who found out first, or empty while nobody has. */ first: string;
    y: number;
    known: number;
  }[];
  mixes: string[];
  sacred: string[];
  banned: string[];
  asked: string;
}
export function plantPage(w: World, id: number): PlantD | null {
  if (!plants(w).some(p => p.id === id)) return null;
  const h = w.herbs;
  const mine = (key: string) => key.split('.')[0] === `${id}`;
  const live = w.cultures.filter(c => c && !c.died);
  const cult = w.divine?.cults.find(c => c.was === 'plant' && c.ref === id && !c.gone);
  return {
    id,
    parts: [...bounty(w.m)]
      .filter(([k]) => mine(k))
      .map(([k, d]) => {
        const f = h?.first[k];
        return {
          name: PART_NAME[k.split('.')[1] as Part],
          does: effects(d.does),
          hook: d.hook,
          first: f ? C(w.cultures[f.cul]) : '',
          y: f?.y ?? 0,
          known: live.filter(c => c.herbs?.[k]).length,
        };
      }),
    mixes: (h?.mixes ?? []).filter(q => q.of.some(mine)).map(q => `${q.name}, in ${q.y}`),
    sacred: w.religions
      .filter(r => r && !r.died && r.sacred && mine(r.sacred.key))
      .map(r => `[[r${r.id}|${r.name}]]`),
    banned: w.alive
      .map(q => w.pol[q])
      .filter(p => p.habit?.ban && mine(p.habit.key))
      .map(P),
    asked: cult
      ? `One of them, near ${nearCity(w, cult.cell)}, is called ${cult.name} and is prayed to${cult.rose ? '. It is a god now' : ''}`
      : '',
  };
}
/** The plants that grow in a province. */
export const growsAt = (w: World, i: number): number[] =>
  w.m.land[i]
    ? plants(w)
        .filter(p => p.biomes.includes(w.m.biome[i]))
        .map(p => p.id)
    : [];

export interface MedicineD {
  ills: { name: string; true: string; n: number; dead: number; best: string }[];
  cares: { name: string; belief: string; who: number; works: string[] }[];
  mixes: {
    name: string;
    by: string;
    y: number;
    of: string;
    how: string;
    does: [string, number][];
    hook: number;
    who: number;
  }[];
  bans: { y: number; to: number; who: string; what: string; why: string }[];
  found: { y: number; by: string; who: string; at: string } | null;
}
export function medicine(w: World): MedicineD {
  const s = illsOf(w);
  const live = w.cultures.filter(c => c && !c.died);
  const found = Object.entries(s.found).sort((a, b) => a[1].y - b[1].y)[0];
  return {
    ills: s.all.map(q => {
      const best = [...live].sort((a, b) => guarded(w, a, q.way) - guarded(w, b, q.way))[0];
      return {
        name: q.name,
        true: WAYS[q.way].true,
        n: q.n,
        dead: q.dead,
        best:
          best && guarded(w, best, q.way) < 0.7
            ? `The ${C(best)} lose ${Math.round(100 * (1 - guarded(w, best, q.way)))}% fewer to it than people who do nothing`
            : 'Nobody does anything that helps',
      };
    }),
    cares: Object.entries(PRACTICES)
      .map(([k, p]) => ({
        name: p.name,
        belief: p.belief,
        who: live.filter(c => c.cares?.[k]).length,
        works: s.all.filter(q => (p.against[q.way] ?? 1) < 0.8).map(q => q.name),
      }))
      .filter(p => p.who),
    mixes: (w.herbs?.mixes ?? [])
      .map(q => ({
        name: q.name,
        by: `${q.by} of the ${C(w.cultures[q.cul])}`,
        y: q.y,
        of: q.of.map(k => herbName(w, k)).join(' and '),
        how: q.how,
        does: effects(q.does),
        hook: q.hook,
        who: live.filter(c => c.herbs?.[`m${q.id}`]).length,
      }))
      .reverse()
      .slice(0, 60),
    bans: (w.herbs?.bans ?? [])
      .map(b => ({
        y: b.y,
        to: b.to ?? (w.pol[b.pol].died || 0),
        who: P(w.pol[b.pol]),
        what: herbName(w, b.key),
        why: b.why ?? (w.pol[b.pol].died ? 'the realm is gone' : ''),
      }))
      .reverse()
      .slice(0, 40),
    found: found
      ? { y: found[1].y, by: found[1].by, who: C(w.cultures[+found[0]]), at: nearCity(w, found[1].c) }
      : null,
  };
}
export interface HabitD {
  what: string;
  plant: number;
  share: number;
  since: number;
  from: string;
  ban: number;
  does: [string, number][];
}
export function habitOf(w: World, id: number): HabitD | null {
  const p = w.pol[id];
  const q = p?.habit;
  if (!q || p.died || q.share < 0.01) return null;
  return {
    what: herbName(w, q.key),
    plant: q.key[0] === 'm' ? -1 : +q.key.split('.')[0],
    share: q.share,
    since: q.since,
    from: q.from > 0 ? P(w.pol[q.from]) : '',
    ban: q.ban,
    does: effects(doseOf(w, q.key)!.does),
  };
}
export const sacredOf = (w: World, id: number): { what: string; plant: number; y: number } | null => {
  const s = w.religions[id]?.sacred;
  return s ? { what: herbName(w, s.key), plant: +s.key.split('.')[0], y: s.y } : null;
};
