// What the pages say about games: one game with its family, the games of a people, who meets where, and the whole list.
import { C, P, V } from '../sim/core';
import { gamesOf, loves, sentence, type Game, type Meet, type Result } from '../sim/games';
import { AIMS, ODD, type AimKey, type GroundKey, type ThingKey } from '../sim/games/kinds';
import type { World } from '../sim/types';

export interface GameCard {
  id: number;
  name: string;
  /** What the name means. */ gloss: string;
  is: string;
  sides: string;
  odd: string[];
  y: number;
  by: string;
  fans: number;
  gone?: number;
  /** For the drawing. */ ground: GroundKey;
  thing: ThingKey;
  aim: AimKey;
  side: number;
  two: boolean;
}
export interface MeetD {
  id: number;
  game: string;
  town: string;
  since: number;
  every: number;
  why: string;
  held: number;
  over: string;
  best: { who: string; n: number }[];
  last: (Omit<Result, 'pol'> & { of: string })[];
}
export interface GameD extends GameCard {
  from: { name: string; bent: string } | null;
  children: { name: string; bent: string; y: number }[];
  loved: { who: string; v: number }[];
  bans: string[];
  meets: MeetD[];
}
const link = (g: Game) => `[[y${g.id}|${g.name}]]`;
const sides = (g: Game) => {
  if (AIMS[g.aim].sides) return g.side ? `Two sides of ${g.side}` : 'Two sides, each as large as it likes';
  if (g.side === 1) return 'One against one';
  return g.side ? `Pairs` : 'Each for themselves, and as many as come';
};
const card = (w: World, g: Game): GameCard => ({
  id: g.id,
  name: g.name,
  gloss: g.gloss[1] === 'great' ? `great ${g.gloss[0]}` : g.gloss.join(' '),
  is: sentence(g),
  sides: sides(g),
  odd: g.odd.map(k => ODD[k].s),
  y: g.y,
  by: C(w.cultures[g.cul]),
  fans: Object.keys(g.fans).reduce((n, k) => n + (w.cultures[+k].died ? 0 : w.cultures[+k].pop * g.fans[+k]), 0),
  gone: g.died,
  ground: g.ground,
  thing: g.thing,
  aim: g.aim,
  side: g.side,
  two: AIMS[g.aim].sides,
});
const meetD = (w: World, m: Meet): MeetD => ({
  id: m.id,
  game: link(w.play!.all[m.game - 1]),
  town: V(w.cities[m.city]),
  since: m.since,
  every: m.every,
  why: m.why,
  held: m.held,
  over: m.died ? `It ended in year ${m.died}: ${m.end}` : '',
  best: Object.entries(m.wins)
    .sort((a, b) => b[1] - a[1] || +a[0] - +b[0])
    .slice(0, 4)
    .map(([k, n]) => ({ who: P(w.pol[+k]), n })),
  last: [...m.last].reverse().map(({ pol, ...r }) => ({ ...r, of: P(w.pol[pol]) })),
});
export function gamePage(w: World, id: number): GameD | null {
  const g = w.play?.all[id - 1];
  if (!g) return null;
  const all = w.play!.all;
  const from = g.from ? all[g.from - 1] : null;
  return {
    ...card(w, g),
    from: from && { name: link(from), bent: g.bent ?? '' },
    children: all.filter(q => q.from === id).map(q => ({ name: link(q), bent: q.bent ?? '', y: q.y })),
    loved: w.cultures
      .filter(c => c && !c.died && loves(g, c.id) > 0.08)
      .sort((a, b) => loves(g, b.id) - loves(g, a.id) || a.id - b.id)
      .slice(0, 8)
      .map(c => ({ who: C(c), v: loves(g, c.id) })),
    bans: Object.entries(w.play!.bans)
      .filter(([k, b]) => b.g === id && !w.pol[+k].died)
      .map(([k, b]) => `Forbidden in ${P(w.pol[+k])} since year ${b.y}`),
    meets: w.play!.meets.filter(m => m.game === id).map(m => meetD(w, m)),
  };
}
export const gamesHere = (w: World, cul: number): GameCard[] => gamesOf(w, cul).map(g => card(w, g));
export const meetsIn = (w: World, city: number): MeetD[] =>
  (w.play?.meets ?? []).filter(m => m.city === city).map(m => meetD(w, m));
export interface GamesD {
  all: GameCard[];
  made: number;
  meets: MeetD[];
}
/** The games most people play today, and every meeting there has been, the living ones first. */
export function gamesPage(w: World): GamesD | null {
  if (!w.play) return null;
  return {
    all: w.play.all
      .filter(g => !g.died)
      .map(g => card(w, g))
      .sort((a, b) => b.fans - a.fans || a.id - b.id)
      .slice(0, 24),
    made: w.play.all.length,
    meets: [...w.play.meets].sort((a, b) => +!!a.died - +!!b.died || b.held - a.held).slice(0, 12).map(m => meetD(w, m)),
  };
}
/** For the guide: how it is played, in sentences. */
export const inWords = (g: GameCard) => [`${g.name} (${g.gloss})`, `${g.sides}`, g.is, ...g.odd];
