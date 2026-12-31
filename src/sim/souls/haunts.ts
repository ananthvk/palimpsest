// The dead who stay. Somebody stays when a death was sudden and nobody made it right. What they do depends on how they
// died, and so does what lets them go. To add a kind of haunting, add an entry.
import { P, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { chance, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { worksAt } from '../town';
import { note } from '../nobles';
import type { Polity, World } from '../types';

export type HauntKey = 'field' | 'sack' | 'drowned' | 'murdered' | 'plague' | 'ruin' | 'unburied';
export interface Haunt {
  id: number;
  kind: HauntKey;
  cell: number;
  y: number;
  /** A name, when it is one person. */ name: string;
  /** Thousands who are in it. A single one counts for little, and is much more trouble. */ souls: number;
  /** How bad it is, 0 to 1. */ anger: number;
  /** For the murdered: whose crown it was, and who has it because of that. */ pol?: number;
  heir?: string;
  /** Traits it had in life: war, rule, charm, faith, ambition. */ tr?: number[];
  /** The ruler it is wearing. */ in?: { pol: number; name: string; y: number; was: number[] };
  gone?: number;
  how?: string;
  log: [number, string][];
}
interface Kind {
  name: string;
  /** Told when people notice. */ first: string[];
  /** What it is like, for as long as it lasts. */ now: string;
  /** What it does in a year to the place. */ hurts: { boon?: number; unrest?: number; trade?: number };
  /** What would let it go, and whether that has happened. */ rest: string;
  freed: (w: World, h: Haunt) => string | string[];
}
export const HAUNTS: Record<HauntKey, Kind> = {
  field: {
    name: 'an army that has not noticed',
    first: [
      'On foggy mornings there is drilling on the old field near TOWN. The sergeant’s voice is good. There is no sergeant',
      'A farmer near TOWN ploughs up a helmet and is asked, from behind, to give it back',
      'Carters on the road past TOWN are stopped at night for a password. It is the right one if it is eighty years old',
      'Horses will not cross the old field near TOWN. One that did came back with a rider, who asked how the left wing was doing',
      'The dead of the old field near TOWN are counted again every night, aloud, and the number is always one short',
      'Whoever sleeps in the barn by the old field near TOWN is woken at four and given a spear',
      'There are campfires on the old field near TOWN in winter. They leave no ash, and smell of a stew that nobody makes now',
      'A tax collector near TOWN takes the short way over the old field and is saluted all along it',
      'A deserter begs for a bed at a farm near TOWN. The battle that he ran from is in the school books',
    ],
    now: 'They still hold the hill. Nobody has told them who won, and nobody wants to be the one',
    hurts: { boon: 0.97, unrest: 0.01 },
    rest: 'peace between the two sides, for a lifetime',
    freed: (w, h) =>
      w.year - h.y > 60 && !w.battles.includes(h.cell)
        ? [
            'Somebody reads out the peace on the field, all of it, and then says “dismissed”',
            'A very old woman walks out to them and tells them the date. They thank her, and form up, and march home',
            'Children play at the battle on the old field, and both sides win. The next foggy morning is only foggy',
            'The two old enemies sign for one road across the field. On the first market day the drilling has stopped',
          ]
        : '',
  },
  sack: {
    name: 'a street that is still burning',
    first: [
      'One night a year there is smoke in TOWN with no fire under it, and people run past who do not live there any more',
      'New tenants in TOWN hear furniture being pushed against the door, from the inside',
      'In one street of TOWN bread will not rise and candles lean the same way, away from the gate',
      'A baker in TOWN gives water to a woman with ash in her hair, every year on the same night, and no longer asks',
    ],
    now: 'It happens again every year, at the same hour, and the neighbours leave a lamp on',
    hurts: { unrest: 0.015, trade: 0.99 },
    rest: 'the town growing past the size it had then',
    freed: (w, h) => {
      const c = w.city[h.cell] ? w.cities[w.city[h.cell]] : null;
      return c && w.year - h.y > 50 && c.pop >= c.peak * 0.98
        ? 'The street is full again, and louder than they were. They stand about for a while, and then they are not there'
        : '';
    },
  },
  drowned: {
    name: 'a crew that came home',
    first: [
      'Wet footprints come up from the harbour at TOWN every spring tide, stop at certain doors, and wait',
      'A ship that went down last year is seen off TOWN with its lamps lit, tacking, tacking',
    ],
    now: 'Fishermen leave a plank out for them. They have never once been seen to use it',
    hurts: { trade: 0.985 },
    rest: 'a light on the shore, kept burning',
    freed: (w, h) =>
      worksAt(w, h.cell, 'trade') > 0.25 && w.year - h.y > 30
        ? 'There is a proper light on the shore now. On the first night a great many people are heard to say “there it is”'
        : '',
  },
  murdered: {
    name: 'somebody who was in the way',
    first: [
      'WHO is buried with every honour near TOWN, and is back within the week, standing behind whoever is talking',
      'The chair of WHO in TOWN is taken away three times, and three times it is back at the table in the morning, warm',
      'Every letter sealed in TOWN this month is found to be signed by WHO, who was buried in spring',
    ],
    now: 'It has only one question, and it knows the answer',
    hurts: { unrest: 0.02 },
    rest: 'whoever gained by it losing everything',
    freed: (w, h) => {
      const p = h.pol ? w.pol[h.pol] : null;
      return !p || p.died
        ? 'There is no crown left to be angry about. WHO looks at the empty chair for a while, and goes'
        : h.heir &&
            p.ruler.name !== h.heir &&
            !p.reigns.some(r => r.name === h.heir && r.to > w.year - 1) &&
            w.year - h.y > 3
          ? `${h.heir} is dead. WHO is seen smiling, once, and never again`
          : '';
    },
  },
  plague: {
    name: 'a cough in an empty house',
    first: [
      'In TOWN they closed up the sick houses with people still in them. The knocking has not stopped, and it has been years',
      'There is a coughing in one house in TOWN that has stood empty since the sickness. The neighbours have learned to sleep through it',
      'A nurse is seen going from door to door in TOWN at night with a covered basket. She died in the first week of it',
    ],
    now: 'One does not knock back',
    hurts: { boon: 0.985, unrest: 0.01 },
    rest: 'somebody who heals taking an interest',
    freed: (w, h) =>
      worksAt(w, h.cell, 'health') > 0.3
        ? [
            'A doctor has the doors opened, goes in alone, and sits with each of them for a while. Then the houses are only empty',
            'A healer writes every name from that year on the wall of the new hospital. Nobody coughs there any more, except the living',
          ]
        : '',
  },
  ruin: {
    name: 'a town that goes on',
    first: [
      'Nobody has lived in TOWN for generations. The market is still held, and shepherds have begun to buy there',
    ],
    now: 'The prices are very old, and the coins one gets back are real',
    hurts: { unrest: 0.004 },
    rest: 'living people moving in',
    freed: (w, h) =>
      w.city[h.cell] && !w.cities[w.city[h.cell]].dead
        ? 'People have moved in. The old inhabitants show them where the well is, and leave them to it'
        : '',
  },
  unburied: {
    name: 'the ones nobody counted',
    first: [
      'So many died near TOWN that year that not all were buried. They walk along the road with everybody else now, and are always a little behind',
    ],
    now: 'They do not want anything. That is what people cannot stand',
    hurts: { boon: 0.98, unrest: 0.012 },
    rest: 'a good harvest and a proper funeral',
    freed: (w, h) =>
      w.boon[h.cell] > 1.25 && w.year - h.y > 12
        ? 'In a good year there is enough for a funeral for all of them at once. It takes three days, and everybody is given a name, some of them guessed'
        : '',
  },
};
const HAUNT = { most: 26, gap: 5 };
export const haunting = (w: World) => (w.souls?.haunts ?? []).filter(h => !h.gone);
const TR = (r: { mart: number; stew: number; dipl: number; piety: number; amb: number }) => [
  r.mart,
  r.stew,
  r.dipl,
  r.piety,
  r.amb,
];

export function haunt(w: World, kind: HauntKey, cell: number, souls: number, more: Partial<Haunt> = {}) {
  const s = w.souls!;
  if (haunting(w).length >= HAUNT.most || haunting(w).some(h => h.cell === cell && h.kind === kind)) return;
  const h: Haunt = {
    id: ++s.id,
    kind,
    cell,
    y: w.year,
    name: '',
    souls,
    anger: 0.35 + 0.3 * w.unrest[cell],
    log: [],
    ...more,
  };
  const line = fresh(w, HAUNTS[kind].first).replace('TOWN', townOf(w, h)).replace('WHO', h.name);
  s.loose = Math.max(0, s.loose - souls);
  s.haunts.push(h);
  note(h.log, [w.year, line], 12);
  ev(w, 'faith', kind === 'murdered' || kind === 'ruin' ? 1 : 0, line, cell);
}
const townOf = (w: World, h: Haunt) => {
  const dead = h.kind === 'ruin' ? w.cities.find(c => c?.dead && c.cell === h.cell) : null;
  return dead ? `[[t${dead.id}|${dead.name}]]` : nearCity(w, h.cell);
};
/** Where people died badly this year, somebody may stay. More do where no god ever opened a door for them. */
export function stay(w: World, homeless: number) {
  const s = w.souls!;
  const often = num(w, 'souls.haunts') * (0.35 + homeless);
  if (!often || s.loose < 1) return;
  if (w.battles.length && chance(w, 0.05 * often)) {
    const i = pick(w, w.battles);
    haunt(w, 'field', i, Math.min(s.loose, 1 + rint(w, 5)));
  }
  for (const c of w.cities) {
    if (!c) continue;
    if (c.dead) {
      if (c.peak > 20 && w.year - c.dead === 60 && chance(w, 0.35 * often)) {
        haunt(w, 'ruin', c.cell, Math.min(s.loose, c.peak * 0.2));
      }
      continue;
    }
    const last = c.scars?.[c.scars.length - 1];
    if (last && last[0] === w.year && last[1] > 0.2 && chance(w, 0.25 * often)) {
      haunt(w, 'sack', c.cell, Math.min(s.loose, c.pop * 0.1));
    }
    const sick = c.annals?.sick;
    if (sick?.length && sick[sick.length - 1] === w.year && chance(w, 0.012 * often)) {
      haunt(w, 'plague', c.cell, Math.min(s.loose, c.pop * 0.05));
    }
    if (w.boon[c.cell] < 0.5 && (c.civic?.food ?? 1) < 0.7 && chance(w, 0.06 * often)) {
      haunt(w, 'unburied', c.cell, Math.min(s.loose, c.pop * 0.05));
    }
  }
  const ships = w.woes?.ships ?? 0;
  if (ships > (s.ships ?? 0)) {
    s.ships = ships;
    const port = wpick(
      w,
      w.cities.filter(c => c && !c.dead && w.m.coast[c.cell]),
      c => c.trade + 0.1,
    );
    if (port && chance(w, 0.08 * often)) haunt(w, 'drowned', port.cell, Math.min(s.loose, 0.2));
  }
  for (const id of w.alive) {
    const p = w.pol[id];
    const r = p.reigns[p.reigns.length - 1];
    if (
      r &&
      r.to === w.year &&
      /murder|poison|stabbed|strangl|mushroom|throne room|cousin/.test(r.how) &&
      chance(w, 0.5 * often)
    ) {
      haunt(w, 'murdered', p.cap, 0.001, { name: r.name, pol: id, heir: p.ruler.name, tr: r.tr, anger: 0.6 });
    }
  }
}
/** A year of being haunted. */
export function linger(w: World) {
  for (const h of haunting(w)) {
    const k = HAUNTS[h.kind];
    const i = h.cell;
    if (!w.m.land[i]) {
      leave(w, h, 'The sea has it now, and it is quiet under there');
      continue;
    }
    if (h.in) {
      wearing(w, h);
      continue;
    }
    const by = h.anger;
    if (k.hurts.boon) w.boon[i] *= 1 - (1 - k.hurts.boon) * by;
    if (k.hurts.unrest) w.unrest[i] = clamp(w.unrest[i] + k.hurts.unrest * by);
    if (k.hurts.trade && w.city[i]) w.cities[w.city[i]].trade *= 1 - (1 - k.hurts.trade) * by;
    h.anger = clamp(h.anger + 0.004 * (w.unrest[i] - 0.4), 0.05, 1);
    const how = k.freed(w, h);
    const free = (typeof how === 'string' ? how : fresh(w, how)).replaceAll('WHO', h.name);
    if (free) {
      leave(w, h, free);
      continue;
    }
    if (h.kind === 'murdered' && chance(w, 0.05 * h.anger * num(w, 'souls.possess'))) step(w, h);
    else if (priests(w, h)) continue;
    else if (w.year - h.y > 150 && chance(w, 0.02)) {
      leave(w, h, 'Nobody has seen anything for years, and somebody notices that nobody has looked');
    }
  }
  const s = w.souls!;
  if (s.haunts.length > 90) s.haunts = s.haunts.filter(h => !h.gone || h.name).slice(-90);
}
function leave(w: World, h: Haunt, how: string) {
  h.gone = w.year;
  h.how = how;
  w.souls!.loose += h.souls;
  note(h.log, [w.year, how], 12);
  if (h.name || h.anger > 0.6) {
    ev(w, 'faith', 0, `${how}. That was ${h.name || HAUNTS[h.kind].name}, near ${townOf(w, h)}`, h.cell);
  }
}
/** Somebody comes with a bell, a book and a good deal of nerve. */
function priests(w: World, h: Haunt): boolean {
  const r = w.religions[w.rel[h.cell]];
  const nerve = 0.012 * (0.3 + (r?.hier ?? 0) + worksAt(w, h.cell, 'calm'));
  if (!chance(w, nerve)) return false;
  if (chance(w, 0.55 * (1 - 0.5 * h.anger))) {
    leave(
      w,
      h,
      fresh(w, [
        'A priest sits there for nine nights and says nothing, and on the ninth somebody else begins to talk',
        'They are driven out with bells. It is done kindly, and takes all night',
        'A priest asks what they want. In all those years nobody had asked',
      ]),
    );
    return true;
  }
  h.anger = clamp(h.anger + 0.15);
  note(
    h.log,
    [
      w.year,
      fresh(w, [
        'A priest goes in with a bell. Only the bell comes out, still ringing',
        'A priest goes in to shout at them, and comes out whispering, and whispers from then on',
        'Three priests go in. Four come out, and nobody can say which one is new',
        'The priest who was sent for reads the wrong page. It is worse now',
      ]),
    ],
    12,
  );
  return false;
}
const near = (w: World, h: Haunt): Polity | null => {
  const p = h.pol ? w.pol[h.pol] : null;
  return p && !p.died && p.ruler.beast === undefined && !p.ruler.mind ? p : null;
};
/** It puts on whoever has its chair. */
function step(w: World, h: Haunt) {
  const p = near(w, h);
  if (!p || !h.tr || haunting(w).some(q => q.in?.pol === p.id)) return;
  const r = p.ruler;
  h.in = { pol: p.id, name: r.name, y: w.year, was: TR(r) };
  [r.mart, r.stew, r.dipl, r.piety, r.amb] = h.tr;
  const line = fresh(w, [
    `${r.name} of ${P(p)} wakes up, asks for the breakfast that ${h.name} always had, and signs the first letter with the wrong hand`,
    `The dogs at the court of ${P(p)} will not go near ${r.name} any more, except for one very old dog that used to belong to ${h.name}`,
    `${r.name} of ${P(p)} knows where the second key is. Only ${h.name} knew that, and ${h.name} was murdered`,
  ]);
  note(h.log, [w.year, line], 12);
  ev(w, 'ruler', p.cells > 60 ? 2 : 1, line, p.cap);
}
function wearing(w: World, h: Haunt) {
  const x = h.in!;
  const p = w.pol[x.pol];
  if (p.died || p.ruler.name !== x.name) {
    h.in = undefined;
    note(h.log, [w.year, `${x.name} is dead, and it has to look for somewhere else to live`], 12);
    return;
  }
  p.legit = clamp(p.legit - 0.006);
  if (!chance(w, 0.04 + 0.06 * (w.religions[p.rel]?.zeal ?? 0))) return;
  const r = p.ruler;
  [r.mart, r.stew, r.dipl, r.piety, r.amb] = x.was;
  h.in = undefined;
  const line = `They tie ${r.name} of ${P(p)} to the bed and read aloud for two days. On the third ${r.name} asks what year it is. It has been ${w.year - x.y || 'less than one'} ${w.year - x.y === 1 || w.year === x.y ? 'year' : 'years'}, and ${h.name} had been the one who reigned`;
  ev(w, 'faith', 1, line, p.cap);
  leave(w, h, `Driven out of ${r.name}`);
}
