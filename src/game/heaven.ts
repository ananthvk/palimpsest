// What the panels show about gods: who they are, what they were, how they stand with each other and who may be next.
import { thingOf, type ThingKey } from '../sim/divine/things';
import { authority, titleOf, type AuthKey } from '../sim/divine/authority';
import { seats } from '../sim/divine/ascend';
import { CULT, openCults, type Told, type Was } from '../sim/divine/cult';
import type { First } from '../sim/divine/ascend';
import { THEFT, odds } from '../sim/divine/theft';
import { load, relief, weights } from '../sim/divine/strain';
import { allHere, factsOf, matchup } from '../sim/divine/matchup';
import { PLAIN, because, edge, pull } from '../sim/divine/nature';
import { bond, feeling, reason, BECAUSE } from '../sim/heaven';
import { nearCity } from '../sim/land';
import { P } from '../sim/core';
import { ideaOf } from '../sim/divine/ideas';
import { nextRank, rankName } from '../sim/divine/ranks';
import { stepOf } from '../sim/fiction/stream';
import type { God } from '../sim/pantheon';
import type { World } from '../sim/types';

export interface GodD {
  id: number;
  title: string;
  rank: string;
  /** What the next step asks for. */ next: string;
  was: string;
  /** In the order they are kept, so an order can name one by its place. `odds` is the chance to take it. */
  auth: { key: AuthKey; name: string; how: string; y: number }[];
  odds: number;
  tale: Told[];
  end: string;
  masks: { id: number; name: string; y: number }[];
  /** How it stands with each living god that it feels something about. */
  ties: { id: number; name: string; state: '' | 'war' | 'pact'; feel: number; why: string }[];
  faiths: { id: number; name: string }[];
  /** How near it is to coming apart, whether that grows, and what weighs on it. */
  strain: number;
  heavier: boolean;
  weighs: { v: number; why: string }[];
  /** What letting it out would take off, out of 1. */ relief: number;
  /** How it stands against the player by what the two are gods of, from -1 to 1. */ edge: number;
}
export interface CultD {
  id: number;
  name: string;
  was: string;
  cell: number;
  at: string;
  souls: number;
  /** How far it is towards godhood. */ far: number;
  step: string;
  /** For ideas: what it could never touch. */ but: string;
  /** The war it is out in. */ war: string;
  auth: string[];
  tale: Told[];
}
export interface HeavenD {
  gods: GodD[];
  cults: CultD[];
  first: First[];
  theft: number;
}
const WAS: Record<Exclude<Was, ThingKey>, string> = {
  beast: 'a beast that people feared',
  mortal: 'a ruler that people missed',
  plant: 'a plant that people talked to',
  city: 'a dead city',
  woe: 'a calamity',
  machine: 'a machine',
  faith: 'a name in a prayer',
  outsider: 'something from outside',
  voice: 'a voice that nobody had heard before',
  hero: 'a person, and still alive',
  idea: 'nothing at all',
  echo: 'what was left of a god',
  part: 'half of another god',
};
const whatWas = (k: Was, what?: string) => what ?? thingOf(k)?.name ?? WAS[k as keyof typeof WAS];
export const isWas = (k: Was | undefined, what?: string) =>
  k ? whatWas(k, what) : (what ?? 'always there, by its own account');

const pc = (n: number) => `${Math.round(n * 100)} in a hundred`;
function ladder(w: World, g: God): string {
  if (w.fiction?.stream) return stepOf(w.fiction.stream, g.id);
  const n = nextRank(g);
  if (!n) return 'There is nothing above it';
  return `To be a ${rankName(w, (g.rank ?? 0) + 1)} it would need ${pc(n.share)} of all people, ${n.years} years and ${n.auth} ${n.auth === 1 ? 'authority' : 'authorities'}`;
}
function outWith(w: World, cult: number): string {
  for (const [p, x] of Object.entries(w.divine?.field ?? {})) {
    if (x.cult === cult) return `It is out with the army of ${P(w.pol[+p])}, in the ${w.wars[x.war].name}`;
  }
  return '';
}
const STEP = ['a name', 'a name in songs', 'one with a shrine', 'half a god'];
export function heavenPage(w: World): HeavenD {
  const pan = w.pan;
  const me = pan?.gods[(pan.free ? (pan.you ?? 0) : 1) - 1];
  const gods = (pan?.gods ?? []).map(g => ({
    id: g.id,
    title: titleOf(g.auth),
    rank: rankName(w, g.rank ?? 0),
    next: ladder(w, g),
    was: isWas(g.was, g.what),
    auth: (g.auth ?? []).map(h => ({ key: h.k, name: authority(h.k).name, how: h.how, y: h.y })),
    odds: me && me !== g && !me.fell ? odds(me, g, w) : 0,
    tale: g.tale ?? [],
    end: g.end ?? '',
    masks: (g.masks ?? []).map(k => ({ id: k.of, name: pan!.gods[k.of - 1].name, y: k.y })),
    ties: pan!.gods
      .filter(v => v !== g && !v.fell && !g.fell)
      .map(v => ({ v, b: bond(pan!, g.id, v.id) }))
      .filter(x => x.b)
      .map(({ v, b }) => ({
        id: v.id,
        name: v.name,
        state: b!.state,
        feel: feeling(b!),
        why: BECAUSE[reason(b!)],
      }))
      .filter(t => t.state || Math.abs(t.feel) > 0.12)
      .sort((a, b) => a.feel - b.feel),
    strain: g.strain ?? 0,
    heavier: load(g) > 1,
    weighs: weights(g).sort((a, b) => b.v - a.v),
    relief: relief(g),
    edge: me && me !== g ? matchup(w, g, me) : 0,
    faiths: w.religions
      .filter(r => r && !r.died && pan!.of[r.id] === g.id && r.pop > 0)
      .sort((a, b) => b.pop - a.pop)
      .slice(0, 4)
      .map(r => ({ id: r.id, name: r.name })),
  }));
  const top = CULT.steps[CULT.steps.length - 1];
  const cults = [...openCults(w)]
    .sort((a, b) => b.heat - a.heat)
    .map(c => ({
      id: c.id,
      name: c.name,
      was: whatWas(c.was, c.what),
      cell: c.cell,
      at: nearCity(w, c.cell),
      souls: c.souls,
      far: Math.min(1, c.heat / top),
      step: STEP[Math.min(3, c.step)],
      but: ideaOf(c) ? `People pray to ${ideaOf(c)!.name}. ${ideaOf(c)!.but}` : '',
      war: outWith(w, c.id),
      auth: c.auth.slice(0, 2).map(k => authority(k).name),
      tale: c.tale,
    }));
  return { gods, cults, first: w.divine?.first ?? [], theft: THEFT.cost };
}
/** Which authority beats which in this world, and which cannot live in one god. */
export interface TableD {
  names: string[];
  /** For each and each other: 1 where it beats the other, -1 where it is beaten, 0 where they are even. */ beats: number[][];
  /** Why the first of a pair wins, where it does. */ why: string[][];
  /** Pairs that pull one god apart. */ apart: boolean[][];
}
export function tablePage(w: World): TableD {
  const all = allHere(w).map(k => authority(k));
  const facts = factsOf(w);
  const side = (v: number) => (v > PLAIN ? 1 : v < -PLAIN ? -1 : 0);
  const beats = all.map(a => all.map(b => side(edge(a.nature, b.nature, facts))));
  return {
    names: all.map(a => a.name),
    beats,
    why: all.map((a, i) => all.map((b, j) => (beats[i][j] > 0 ? because(a.nature, b.nature, facts) : ''))),
    apart: all.map(a => all.map(b => a !== b && pull(a.nature, b.nature) > 0.55)),
  };
}
export interface SeatD {
  code: number;
  was: string;
  name: string;
  cell: number;
  at: string;
  auth: { name: string; price: number }[];
  tale: Told[];
  points: number;
  souls: number;
}
export const seatsPage = (w: World): SeatD[] =>
  seats(w).map(s => ({
    code: s.code,
    was: whatWas(s.was, s.what),
    name: s.name,
    cell: s.cell,
    at: nearCity(w, s.cell),
    auth: s.auth.map(k => ({ name: authority(k).name, price: authority(k).price })),
    tale: s.tale,
    points: s.points,
    souls: s.souls,
  }));
