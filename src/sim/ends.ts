// How a ruler dies. Nobody draws a line from a hat: what is likely depends on the winter, the river, the age, the craft
// of the doctors, what grows by the wayside, and on who at court would be glad of it. A new way to die is one entry below.
import { END, drownedAt } from './words/endings';
import { know, the } from './core';
import { clamp } from './dmath';
import { bounty, partName } from './herbs/parts';
import { hash01, pick, wpick } from './rng';
import { TK } from './tech';
import type { Party } from './court';
import type { Polity, Ruler, World } from './types';

interface Scene {
  w: World;
  p: Polity;
  r: Ruler;
  /** In years of a human life, whatever the kind. */ age: number;
  at: number;
  /** 0 is mild and 1 is a winter that kills. */ cold: number;
  river: boolean;
  coast: boolean;
  steep: number;
  wild: number;
  /** What doctors can do, 0 to 1. */ cure: number;
  /** What people ride here, or nothing. */ mount: string | null;
  /** The sickness this province has or last had. */ ill?: string;
  /** Who at court likes the ruler least, if anyone does. */ enemy?: Party;
  /** How much they would like it, 0 to 1. */ hate: number;
  knows: (craft: string) => boolean;
}
interface End {
  /** How likely it is beside the others, or 0. */ odds: (s: Scene) => number;
  says: (s: Scene) => string[];
  /** Somebody else's hand. */ killed?: true;
}
const young = (s: Scene) => clamp((50 - s.age) / 25);
const old = (s: Scene) => clamp((s.age - 45) / 25);
/** A plant that grows near the seat and should not be eaten. */
function venom(w: World, at: number): string {
  const bad = [...bounty(w.m)].filter(([, d]) => (d.does.poison ?? 0) > 0.3).map(([key]) => key);
  return bad.length
    ? partName(w.m, bad[Math.floor(hash01(w.cfg.seed, at, 77) * bad.length)])
    : 'something that looked like supper';
}
const sender = (f: Party) => (f.kind === 'house' ? `the ${f.name}` : f.name);

const ENDS: End[] = [
  { odds: s => 0.2 + 3 * old(s), says: () => ['died in bed', 'died asleep', 'died of nothing but years', 'sat down after supper and did not get up'] },
  { odds: s => 1.1 * s.cold * (1 - 0.7 * s.cure), says: () => ['a cough that began with the snow', 'a cold winter in a stone house', 'a chill caught at a funeral'] },
  { odds: s => (s.cold < 0.25 ? 0.5 * (1 - s.cure) : 0), says: () => ['a fever that came with the rains', 'a fever in the hot months'] },
  { odds: s => (s.ill ? 1.1 * (1 - s.cure) : 0), says: s => [s.ill!, `${s.ill}, after nine days`, `${s.ill}, caught from a servant`] },
  { odds: s => 0.7 * (1 - s.cure), says: () => ['a bad tooth', 'a cut that went black', 'bad water', 'a stone, and the man who came to take it out'] },
  { odds: s => 0.6 * s.cure * (0.3 + old(s)), says: () => ['a heart that stopped', 'a growth the doctors found too late', 'a stroke, in the middle of a sentence'] },
  { odds: s => (s.r.fem && s.age > 15 && s.age < 44 ? 1.6 * (1 - s.cure) : 0), says: () => ['died in childbed', 'died in childbed, and the child too'] },
  { odds: s => (s.p.gold > 60 ? 0.35 : 0.1) * (1.3 - s.r.stew), says: () => [END.feast, 'too much supper', 'drank a bet and won it'] },
  { odds: s => (s.river ? 0.35 * (1.4 - s.age / 80) : 0), says: s => [drownedAt(seat(s)), 'went through the ice, or so the ferryman says', 'a boat that turned over'].filter(q => s.cold > 0.5 || !q.includes('ice')) },
  { odds: s => (s.coast && s.knows('sailing') ? 0.3 : 0), says: () => ['lost at sea within sight of the harbour', 'went down with a ship on the way home'] },
  { odds: s => (s.mount ? 0.45 * (1.5 - s.age / 60) : 0), says: s => [`thrown by a ${s.mount}`, `kicked by a ${s.mount}`, `fell with the ${s.mount} on a frozen road`].filter(q => s.cold > 0.4 || !q.includes('frozen')) },
  { odds: s => 0.45 * s.wild * young(s), says: s => ['killed on a hunt by what was hunted', 'an arrow on a hunt, meant for something else', `went into the woods behind ${seat(s)} and was found in spring`] },
  { odds: s => 0.2 * s.steep, says: () => ['a fall from a mountain path', 'stones that came down on the road'] },
  { odds: () => 0.12, says: s => [`ate ${venom(s.w, s.at)} by mistake`, 'fell down a stair', 'a roof that had been about to be mended'] },
  { odds: s => 0.35 * s.r.piety * old(s), says: () => ['fasted too long', 'died at prayer, and nobody noticed until noon'] },
  { odds: s => (s.r.won + s.r.lost > 0 ? 0.6 * old(s) : 0), says: s => [`an old wound from ${s.r.won + s.r.lost > 1 ? 'one of too many wars' : 'the one war there was'}`] },
  { odds: s => (s.r.mad ? 1.5 : 0), says: () => ['walked off a tower, explaining something', 'would not eat what others had touched, and then would not eat'] },
  { odds: s => (s.knows('railways') ? 0.12 : 0), says: () => ['a train that left the rails', 'a carriage with a new kind of engine'] },
  { odds: s => (s.knows('flight') ? 0.2 : 0), says: () => ['fell out of the sky with nine others', 'a flight in bad weather'] },
  { killed: true, odds: s => (s.enemy && s.enemy.kind !== 'soldiers' ? 3 * s.hate : 0), says: s => [`poisoned with ${venom(s.w, s.at)}, by somebody who dined with ${sender(s.enemy!)}`, `poisoned, it is said by ${sender(s.enemy!)}`, `murdered on the stairs by a servant of ${sender(s.enemy!)}`] },
  { killed: true, odds: s => (s.enemy?.kind === 'soldiers' ? 4 * s.hate : 0), says: s => [`murdered by the guard, who answer to ${sender(s.enemy!)}`, `stabbed in camp by men of ${sender(s.enemy!)}`] },
  { killed: true, odds: s => 2.2 * clamp(s.p.unrest - 0.35) * (1.2 - s.p.legit), says: s => [`stabbed in the street at ${seat(s)}, in a hungry year`, `murdered by a crowd in ${seat(s)}`, 'stabbed by somebody with a petition'].filter(q => s.w.boon[s.at] < 0.75 || !q.includes('hungry')) },
  { killed: true, odds: s => 0.5 * clamp(0.5 - s.p.legit) * 2, says: () => ['murdered by a cousin', 'poisoned by a cousin, or by a mushroom', 'strangled, and the door was locked from inside'] },
];
const seat = (s: Scene) => {
  const c = s.w.cities[s.w.city[s.at]];
  return c ? c.name : 'home';
};
function sceneOf(w: World, p: Polity, r: Ruler, age: number): Scene {
  const at = p.cap;
  const m = w.m;
  const knows = (craft: string) => know(w, at, TK[craft]);
  const foes = (w.courts?.[p.id]?.parties ?? []).filter(f => f.mood < 0);
  const enemy = foes.sort((a, b) => a.mood * a.power - b.mood * b.power)[0];
  return {
    w,
    p,
    r,
    age,
    at,
    cold: clamp((0.6 - m.temp[at]) * 2),
    river: m.flux[at] > 10,
    coast: !!m.coast[at],
    steep: m.rough[at],
    wild: m.trees[at],
    cure: knows('medicine') ? 0.75 : knows('science') ? 0.4 : knows('philosophy') ? 0.15 : 0,
    mount: knows('riding') && !knows('steam') ? (w.m.nat ? (w.m.nat.mount?.name.toLowerCase() ?? null) : 'horse') : null,
    ill: w.ills?.at[at] ? `the ${w.ills.all[w.ills.at[at] - 1].name.replace(/^the /i, '')}` : undefined,
    enemy,
    hate: enemy ? clamp(-enemy.mood * (0.4 + enemy.power) * (1.5 - p.legit)) : 0,
    knows,
  };
}
/** What a ruler dies of at this age, in this place, with these friends. */
export function endOf(w: World, p: Polity, r: Ruler, age: number): string {
  const s = sceneOf(w, p, r, age);
  return pick(w, wpick(w, ENDS, q => q.odds(s))!.says(s));
}
/** The same, when somebody has seen to it that it looks like an accident. */
export function seemingEnd(w: World, p: Polity, r: Ruler): string {
  const s = sceneOf(w, p, r, w.year - r.born);
  return pick(w, wpick(w, ENDS, q => (q.killed ? 0 : q.odds(s)))!.says(s));
}
/** How much sooner a ruler goes who is hated: added to the chance of dying in a year. */
export function danger(w: World, p: Polity): number {
  const parties = w.courts?.[p.id]?.parties ?? [];
  let hate = 0;
  for (const f of parties) hate = Math.max(hate, -f.mood * (0.4 + f.power));
  return 0.012 * hate * (1.5 - p.legit) + 0.01 * clamp(p.unrest - 0.35);
}
/** Falls in battle, and against whom. */
export function fallen(w: World, p: Polity): string {
  const W = w.active.map(x => w.wars[x]).find(q => q.a.includes(p.id) || q.d.includes(p.id));
  if (!W) return END.battle;
  const foe = w.pol[(W.a.includes(p.id) ? W.d : W.a)[0]];
  return `fell in battle against ${the(foe.name)}`;
}
/** What somebody else at that court dies of, as it stands after "of": a chill, bad water, a fall. */
export function ailment(w: World, p: Polity, age: number): string {
  // The ruler lends the place and the time, not the wounds or the madness.
  const s = sceneOf(w, p, { ...p.ruler, fem: false, won: 0, lost: 0, mad: undefined } as unknown as Ruler, age);
  const fits = (q: End) => (q.killed ? [] : q.says(s).filter(x => /^(a|an|the|bad|too much|stones)\b/.test(x)));
  const end = wpick(w, ENDS, q => (fits(q).length ? q.odds(s) : 0));
  return end ? pick(w, fits(end)) : 'a fever';
}
