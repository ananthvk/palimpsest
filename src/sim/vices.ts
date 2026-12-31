// The seven great vices and the virtues that answer them, in people who rule. Each comes out of the nature somebody was born
// with, and each does something to the realm. Beasts have the same ones, see beastmind.ts.
import { alsoShown } from './habits-told';
import { clamp } from './dmath';
import { chance, rnd, wpick } from './rng';
import { P, V, cellsOf, ev, fresh } from './core';
import { mend, relOf } from './realm';
import { kinName, note } from './nobles';
import type { Polity, Ruler, World } from './types';

export type Vice = 'pride' | 'greed' | 'lust' | 'envy' | 'gluttony' | 'wrath' | 'sloth';
export type Virtue =
  'humility' | 'charity' | 'faithfulness' | 'gratitude' | 'temperance' | 'patience' | 'diligence';
interface Habit {
  name: string;
  /** How much a nature leans this way. */ pull: (r: Ruler) => number;
  /** What it does, now and then. Returns what is told, or nothing if there was no occasion. */
  act: (w: World, p: Polity) => string[] | null;
  /** What they are called after they are gone. */ called: string[];
}
/** The neighbour a realm looks at most, by some measure. */
const neighbour = (w: World, p: Polity, by: (o: Polity) => number) => {
  let best: Polity | null = null;
  for (const [id] of p.relto) {
    const o = w.pol[id];
    if (!o.died && (!best || by(o) > by(best))) best = o;
  }
  return best;
};
const seat = (w: World, p: Polity) => (w.city[p.cap] ? V(w.cities[w.city[p.cap]]) : P(p));
const stirUp = (w: World, p: Polity, by: number) => {
  for (const i of cellsOf(p.id)) w.unrest[i] = clamp(w.unrest[i] + by);
};

const more = (habit: Vice | Virtue, w: World, p: Polity, o?: Polity) =>
  alsoShown(habit, { r: p.ruler.name, p: P(p), t: seat(w, p), o: o && P(o) });

export const VICES: Record<Vice, Habit> = {
  pride: {
    name: 'Pride',
    pull: r => r.amb * 0.8 + r.mart * 0.3 + (r.great ? 0.4 : 0),
    act(w, p) {
      const o = neighbour(w, p, q => q.pop);
      if (!o) return null;
      relOf(p, o.id).op = clamp(relOf(p, o.id).op - 0.15, -1, 1);
      relOf(o, p.id).gr = clamp(relOf(o, p.id).gr + 0.15);
      const r = p.ruler.name;
      return [
        `${r} of ${P(p)} has the envoys of ${P(o)} wait outside for nine days, so that they understand the size of the door`,
        `${r} of ${P(p)} orders a statue taller than anything in ${P(o)}, facing ${P(o)}`,
        `${r} of ${P(p)} adds four words to an already long title. One of them is the name of a province of ${P(o)}`,
        ...more('pride', w, p, o),
      ];
    },
    called: ['the Proud', 'the Splendid', 'the Taller'],
  },
  greed: {
    name: 'Greed',
    pull: r => 0.9 * (1 - r.dipl) + 0.4 * r.amb,
    act(w, p) {
      p.gold += p.income * 1.5;
      stirUp(w, p, 0.05);
      const r = p.ruler.name;
      return [
        `${r} of ${P(p)} puts a tax on windows. Then on doors, when people use them instead`,
        `${r} of ${P(p)} counts the treasury in person, every evening, and asks for another candle`,
        `The bridges of ${P(p)} now cost money in both directions. ${r} thinks of it as listening to the public`,
        ...more('greed', w, p),
      ];
    },
    called: ['the Grasping', 'the Tight', 'Moneybags'],
  },
  lust: {
    name: 'Lust',
    pull: r => 0.75 * (1 - r.piety) + 0.35 * r.dipl,
    act(w, p) {
      const r = p.ruler;
      if (r.kids < 6 && chance(w, 0.6)) r.kids++;
      p.legit = clamp(p.legit - 0.04, 0.02);
      return [
        `A child is born in ${seat(w, p)} with the chin of ${r.name}. Nobody at court knows where to look`,
        `${r.name} of ${P(p)} falls in love again. The last one is given a castle and told that it is an honour`,
        `Three people in ${seat(w, p)} discover that ${r.name} promised each of them the same garden`,
        ...more('lust', w, p),
      ];
    },
    called: ['the Fond', 'the Often Married', 'the Welcome Guest'],
  },
  envy: {
    name: 'Envy',
    pull: r => 0.6 * r.amb + 0.6 * (1 - r.stew),
    act(w, p) {
      const o = neighbour(w, p, q => q.income / (q.pop + 1) + (q.golden ? 1 : 0));
      if (!o) return null;
      relOf(p, o.id).gr = clamp(relOf(p, o.id).gr + 0.18);
      const r = p.ruler.name;
      return [
        `${r} of ${P(p)} is told about the markets of ${P(o)}, asks for details, and does not sleep`,
        `${r} of ${P(p)} cannot enjoy a dinner since tasting one in ${P(o)}. The generals are asked to look at a map`,
        `${r} of ${P(p)} buys the same coach as the ruler of ${P(o)}, a size larger, and still minds`,
        ...more('envy', w, p, o),
      ];
    },
    called: ['the Sour', 'the Sidelong'],
  },
  gluttony: {
    name: 'Gluttony',
    pull: r => 0.7 * (1 - r.stew) + 0.3 * (1 - r.mart),
    act(w, p) {
      p.gold -= p.income * 0.8;
      const hungry = w.boon[p.cap] < 0.85;
      if (hungry) stirUp(w, p, 0.06);
      const r = p.ruler.name;
      return hungry
        ? [`There is no bread in ${seat(w, p)}, and forty courses at the table of ${r}. The smell carries`]
        : [
            `${r} of ${P(p)} gives a dinner that begins in one month and ends in the next`,
            `The kitchen of ${r} in ${seat(w, p)} now has more staff than the army has officers`,
            `${r} of ${P(p)} has a chair rebuilt for the third time, in oak`,
            ...more('gluttony', w, p),
          ];
    },
    called: ['the Stout', 'the Well Fed', 'the Second Helping'],
  },
  wrath: {
    name: 'Wrath',
    pull: r => 0.8 * r.mart + 0.5 * (1 - r.dipl),
    act(w, p) {
      stirUp(w, p, 0.03);
      const c = w.courts?.[p.id];
      const f = c?.parties[0];
      if (f) {
        f.mood = clamp(f.mood - 0.25, -1, 1);
        f.sore = { y: w.year, s: 'a public beating at court' };
      }
      const r = p.ruler.name;
      return f
        ? [
            `${r} of ${P(p)} breaks a cup, a chair and the arm of ${f.head.name}, in that order. ${kinName(f)} will remember it`,
            `A letter is opened in ${seat(w, p)} that was not meant for ${r}. ${f.head.name}, of ${kinName(f)}, had written it, and it was accurate`,
            `${r} asks for honest advice in ${seat(w, p)}. ${f.head.name}, of ${kinName(f)}, gives some`,
            `Somebody laughs at the wrong moment in ${seat(w, p)}. ${r} finds out who. It was ${f.head.name}, of ${kinName(f)}`,
          ]
        : [
            `${r} of ${P(p)} has a messenger whipped for the weather`,
            `${r} of ${P(p)} hits the table so hard that the council votes yes`,
            ...more('wrath', w, p),
          ];
    },
    called: ['the Furious', 'Ironfist', 'the Loud'],
  },
  sloth: {
    name: 'Sloth',
    pull: r => 0.9 * (1 - r.stew) + 0.35 * (1 - r.amb),
    act(w, p) {
      p.rot = clamp(p.rot + 0.03);
      const r = p.ruler.name;
      return [
        `${r} of ${P(p)} will look at the letters tomorrow. There are two rooms of them now`,
        `The council of ${P(p)} meets without ${r}, who is resting. It votes itself a raise`,
        `${r} of ${P(p)} signs whatever is on top. The clerks learn to put things on top`,
        ...more('sloth', w, p),
      ];
    },
    called: ['the Idle', 'the Horizontal', 'the Late'],
  },
};
export const VIRTUES: Record<Virtue, Habit> = {
  humility: {
    name: 'Humility',
    pull: r => 0.8 * (1 - r.amb) + 0.3 * r.piety,
    act(w, p) {
      p.legit = clamp(p.legit + 0.03);
      const r = p.ruler.name;
      return [
        `${r} of ${P(p)} is found on a stool in the market of ${seat(w, p)}, listening, and asks not to be bowed to`,
        `${r} of ${P(p)} says at council: I was wrong. The scribe asks how that is spelled`,
        `${r} of ${P(p)} has the statues of ${r} taken down, and asks what else the bronze would be good for`,
        `A farmer calls ${r} of ${P(p)} a fool to ${r}’s face, not knowing who it is. ${r} asks for the reasons, and writes down two of them`,
        `${r} of ${P(p)} walks home from ${seat(w, p)} in the rain, because the carriage was lent to somebody who was having a baby`,
        ...more('humility', w, p),
      ];
    },
    called: ['the Plain', 'the Listener'],
  },
  charity: {
    name: 'Charity',
    pull: r => 0.6 * r.piety + 0.5 * r.dipl,
    act(w, p) {
      if (p.gold < p.income) return null;
      p.gold -= p.income;
      stirUp(w, p, -0.06);
      const r = p.ruler.name;
      return [
        `${r} opens the granaries of ${P(p)} before anyone has to ask`,
        `${r} of ${P(p)} pays off the debts of ${seat(w, p)} and would rather that it was not mentioned`,
        ...more('charity', w, p),
      ];
    },
    called: ['the Openhanded', 'the Good'],
  },
  faithfulness: {
    name: 'Faithfulness',
    pull: r => 0.5 * r.piety + 0.4 * r.stew,
    act(w, p) {
      const o = neighbour(w, p, q => relOf(p, q.id).op);
      if (!o || relOf(p, o.id).op < 0) return null;
      relOf(o, p.id).op = clamp(relOf(o, p.id).op + 0.12, -1, 1);
      return [
        `${p.ruler.name} of ${P(p)} keeps a promise to ${P(o)} that had become expensive. People travel to look at it`,
        ...more('faithfulness', w, p, o),
      ];
    },
    called: ['the True', 'the Kept Word'],
  },
  gratitude: {
    name: 'Gladness for others',
    pull: r => 0.7 * r.dipl + 0.2 * (1 - r.amb),
    act(w, p) {
      const o = neighbour(w, p, q => q.income / (q.pop + 1));
      if (!o) return null;
      const [a, b] = [relOf(p, o.id), relOf(o, p.id)];
      a.gr *= 0.7;
      b.gr *= 0.7;
      return [
        `${p.ruler.name} of ${P(p)} writes to ${P(o)} to congratulate it on its harvest, and means it. The reply takes a year of careful thought`,
        ...more('gratitude', w, p, o),
      ];
    },
    called: ['the Glad', 'the Neighbour'],
  },
  temperance: {
    name: 'Temperance',
    pull: r => 0.6 * r.stew + 0.3 * r.piety,
    act(w, p) {
      p.gold += p.income * 0.6;
      return [
        `${p.ruler.name} of ${P(p)} eats soup, owns two coats and balances the accounts. The court is in despair`,
        `${p.ruler.name} sells the gold plates of ${P(p)} and buys a road`,
        ...more('temperance', w, p),
      ];
    },
    called: ['the Sober', 'the Two Coats'],
  },
  patience: {
    name: 'Patience',
    pull: r => 0.6 * (1 - r.mart) + 0.4 * r.dipl,
    act(w, p) {
      const o = neighbour(w, p, q => relOf(p, q.id).gr);
      if (!o || relOf(p, o.id).gr < 0.1) return null;
      relOf(p, o.id).gr *= 0.6;
      return [
        `An insult arrives from ${P(o)}. ${p.ruler.name} of ${P(p)} reads it, folds it, and goes for a walk. There is no war`,
        ...more('patience', w, p, o),
      ];
    },
    called: ['the Patient', 'the Unhurried'],
  },
  diligence: {
    name: 'Diligence',
    pull: r => 1.1 * r.stew,
    act(w, p) {
      mend(w, p, 0.15);
      return [
        `${p.ruler.name} of ${P(p)} reads every letter and finds the one about the missing bridge money`,
        `The lamp of ${p.ruler.name} is the last one lit in ${P(p)}. Clerks who had been stealing begin to feel watched`,
        ...more('diligence', w, p),
      ];
    },
    called: ['the Tireless', 'the Early Riser'],
  },
};
/** What history calls a ruler after a vice or a virtue. */
export const calledFor = (r: Ruler) => [
  ...(r.vice ? VICES[r.vice].called : []),
  ...(r.virtue ? VIRTUES[r.virtue].called : []),
];
export const VICE = {
  /** How strong a leaning has to be before it is a vice or a virtue at all. */ bar: 0.72,
  /** How often it shows, a year. */ shows: 0.05,
};
/** Which vice and which virtue a new ruler has. Most have one of the two, some have both, and a few have neither. */
export function habitsOf(w: World, r: Ruler) {
  const lean = <K extends string>(of: Record<K, Habit>) => {
    const keys = Object.keys(of) as K[];
    const strong = keys.map(k => clamp(of[k].pull(r) + (rnd(w) - 0.5) * 0.35 - VICE.bar + 0.12));
    return wpick(w, keys, k => strong[keys.indexOf(k)]);
  };
  r.vice = lean(VICES) ?? '';
  const virtue = lean(VIRTUES) ?? '';
  // Nobody is both proud and humble.
  const answer = (Object.keys(VIRTUES) as Virtue[])[(Object.keys(VICES) as Vice[]).indexOf(r.vice as Vice)];
  r.virtue = virtue === answer ? '' : virtue;
}
/** Now and then what somebody is like shows in what they do. */
export function vices(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    const r = p.ruler;
    // A machine or a beast on a throne has no table to sit at too long, and no coach to envy.
    if (r.mind !== undefined || r.beast !== undefined) continue;
    if (r.vice === undefined) habitsOf(w, r);
    if (w.year - r.from < 2 || !chance(w, VICE.shows)) continue;
    const habit =
      r.vice && (!r.virtue || chance(w, 0.55)) ? VICES[r.vice] : r.virtue ? VIRTUES[r.virtue] : null;
    const told = habit?.act(w, p);
    if (!told) continue;
    const s = fresh(w, told);
    if (w.courts?.[id]) note(w.courts[id].log, [w.year, s]);
    ev(w, 'ruler', p.cells > 150 && chance(w, 0.3) ? 1 : 0, s, p.cap);
  }
}
