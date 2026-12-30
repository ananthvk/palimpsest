// The kinds of magic, read for the encyclopedia, for the pages of peoples and realms, and for a page of its own that puts
// what a people believes about its magic next to what is true.
import { V } from '../sim/core';
import { answer, fill, graspOf, loreOf, skillsOf, type Art } from '../sim/magic';
import { FACTS, FACT_KEYS, forceOf } from '../sim/magic/force';
import { ACTS, METHODS } from '../sim/magic/parts';
import { ASKED, QUESTIONS, SOURCES, type Source } from '../sim/magic/sources';
import type { World } from '../sim/types';

export interface ArtD {
  id: number;
  name: string;
  source: string;
  method: string;
  act: string;
  /** What it is in one sentence, and how it follows from its source. */ sums: string;
  how: string;
  cost: string;
  found: string;
  built: string;
  wild: number;
  lost?: number;
  who: { id: number; name: string; v: number; grasp: number }[];
}
const low = (s: string) => s[0].toLowerCase() + s.slice(1);
function read(w: World, a: Art): ArtD {
  const from: Source = SOURCES[a.source];
  const who = Object.entries(w.magic!.skill)
    .filter(([c, s]) => s[a.id] && w.cultures[+c])
    .map(([c, s]) => ({
      id: +c,
      name: w.cultures[+c].name,
      v: s[a.id],
      grasp: graspOf(w, +c, a.id),
    }))
    .sort((x, y) => y.v - x.v);
  const mixed = a.from?.map(id => w.magic!.arts[id - 1].name);
  return {
    id: a.id,
    name: a.name,
    source: a.source,
    method: a.method,
    act: a.act,
    sums: `It draws on ${from.word}, holds it with ${METHODS[a.method].say}, and can ${ACTS[a.act].say}`,
    how: from.does[a.act] ?? '',
    cost: from.cost,
    found: `${a.by} of the [[c${a.cul}|${w.cultures[a.cul].name}]] ${mixed ? `made it out of ${mixed.join(' and ')}` : 'was the first to do it twice'}, in ${a.y}`,
    built: a.built
      ? `In ${a.built.y} its masters built ${ACTS[a.act].makes} in ${V(w.cities[a.built.city])}. ${ACTS[a.act].made}`
      : '',
    wild: a.wild,
    lost: a.lost,
    who,
  };
}
export const artsOf = (w: World): ArtD[] =>
  (w.magic?.arts ?? [])
    .map(a => read(w, a))
    .sort((a, b) => (b.who[0]?.v ?? 0) * b.who.length - (a.who[0]?.v ?? 0) * a.who.length);
export const knownArts = (w: World, cul: number): { a: ArtD; v: number }[] =>
  skillsOf(w, cul)
    .map(x => ({ a: read(w, x.a), v: x.v }))
    .sort((a, b) => b.v - a.v);

/** What one people thinks about one kind of magic. */
export interface Belief {
  people: { id: number; name: string };
  skill: number;
  grasp: number;
  asked: { q: string; say: string; right: 0 | 1 | 2 }[];
  rites: { text: string; why: string; y: number; real: boolean }[];
  log: [number, string][];
  /** Which facts about all magic it has found out, by their place in `facts`. */ knows: number[];
}
export interface MagicD {
  a: ArtD;
  seen: string;
  truth: { q: string; is: string }[];
  /** Why this way of holding it works, and why it can do what it does. */ holds: string;
  facts: string[];
  /** Where the last of the power is going: how much of the ground's hum is used up at the heart of those who use it. */
  spent: { people: string; v: number }[];
  draws: string;
  beliefs: Belief[];
}
const DRAWS: Record<Source['draws'], string> = {
  ground: 'It uses up the hum of the ground around it',
  soil: 'It uses up the strength of the soil around it',
  gems: 'It uses up crystals, which do not come back in any time that matters',
  people: 'It uses up the people who do it',
};
export function magicPage(w: World, id: number): MagicD | null {
  const a = w.magic?.arts[id - 1];
  if (!a) return null;
  const from: Source = SOURCES[a.source];
  const d = read(w, a);
  const blank = { fill: { place: 'the country', god: 'a god', plant: 'a plant', beast: 'an animal' } };
  const beliefs = d.who.slice(0, 8).flatMap((q): Belief[] => {
    const l = loreOf(w, q.id, a.id);
    if (!l) return [];
    return [
      {
        people: { id: q.id, name: q.name },
        skill: q.v,
        grasp: q.grasp,
        asked: QUESTIONS.map(k => ({
          q: ASKED[k],
          say: answer(a.source, l, k),
          right: l.at[k] as 0 | 1 | 2,
        })),
        rites: l.rites.map(r => ({ text: r.text, why: r.why, y: r.y, real: !!r.real })),
        log: l.log,
        knows: (w.cultures[q.id].force ?? []).map(f => FACT_KEYS.indexOf(f)),
      },
    ];
  });
  const force = forceOf(w);
  return {
    a: d,
    seen: from.seen,
    truth: QUESTIONS.map(k => ({ q: ASKED[k], is: fill(from[k].is, blank) })),
    holds: fill(
      from.holds[a.method] ?? `The other school’s way with ${low(METHODS[a.method].word)} happens to work`,
      blank,
    ),
    facts: FACT_KEYS.map(k => FACTS[k](force)),
    spent:
      from.draws === 'ground' ? d.who.slice(0, 5).map(q => ({ people: q.name, v: spentBy(w, q.id) })) : [],
    draws: DRAWS[from.draws],
    beliefs,
  };
}
/** How empty the most used ground of a people is. */
function spentBy(w: World, cul: number): number {
  let v = 0;
  const s = w.magic?.spent;
  if (s) for (const i of w.m.landCells) if (w.cul[i] === cul && s[i] > v) v = s[i];
  return v;
}
