// The shapes a good story can have, and how to find each in a history. A finder reads only the records of the world.
// It gives back every place where the shape fits, how much is at stake there, and what the parts are. To teach the game
// a new kind of story, add an entry to FINDERS.
import { livingPeoples } from '../living';
import { captains, lenders, theKey } from './road';
import { theBox } from './box';
import { theWrongName } from './court';
import { afterThem, theBook } from './horizon';
import { C, F, P, V } from '../../sim/core';
import type { Polity, Reign, War, World } from '../../sim/types';

export interface Act {
  name: string;
  from: number;
  to: number;
  text: string;
}
export interface Drama {
  key: string;
  /** The key as a number, for links to its page. */ id?: number;
  /** What kind of story it is. */ kind: string;
  title: string;
  /** What it is about, in a sentence or two. */ line: string;
  /** How much of a story there is, 0 and up. */ pull: number;
  from: number;
  to: number;
  cast: { who: string; what: string }[];
  acts: Act[];
  /** The question the story turns on. */ asks: string;
  /** Whose eyes to tell it through. All of them were there. */ eyes: string[];
  /** Links that mark a line of the chronicle as part of it. */ tags: string[];
}
/** One of several ways to say the same thing, always the same way for the same story. */
const way = <T>(id: number, ways: T[]): T => ways[id % ways.length];
/** Two pairs of eyes out of several. */
const two = (id: number, all: string[]) => [all[id % all.length], all[(id + 1) % all.length]];
/** A phrase that goes on in the middle of a sentence. Names inside it keep their capitals. */
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export type Finder = (w: World) => Drama[];
interface Crown extends Reign {
  now?: boolean;
}
const some = <T>(a: (T | null | undefined)[]): T[] => a.filter((x): x is T => !!x);
/** All who ever ruled a realm, with the one who rules now. */
function rulers(w: World, p: Polity): Crown[] {
  if (p.died) return p.reigns;
  const r = p.ruler;
  const now = {
    ...r,
    ep: '',
    to: w.year,
    how: '',
    title: '',
    gov: p.gov,
    tr: [r.mart, r.stew, r.dipl, r.piety, r.amb],
    deeds: [],
    era: 0,
    now: true,
  } as unknown as Crown;
  return [...p.reigns, now];
}
const full = (r: Crown) => (r.ep ? `${r.name} ${r.ep}` : r.name);
const his = (r: { fem: boolean }) => (r.fem ? 'her' : 'his');
const BAD_END =
  /overthrown|murder|poison|battle|thrown|balcony|bath|stairs|mushroom|choked|supper|throne|deposed|sudden|nobody else/;
const HELD = [
  'a sword',
  'an account book',
  'a room full of people',
  'a prayer',
  'a map of somebody else’s land',
];
const nature = (r: Crown) => {
  const top = r.tr.indexOf(Math.max(...r.tr));
  const low = r.tr.indexOf(Math.min(...r.tr));
  return `at ease with ${HELD[top]}, and never with ${HELD[low]}`;
};
const realm = (w: World, id: number) => w.pol[id];
const tag = (kind: 'p' | 'r' | 't' | 'c', id: number) => `[[${kind}${id}|`;
const years = (n: number) => (n === 1 ? 'one year' : `${n} years`);
const many = (n: number, one: string, more = `${one}s`) => (n === 1 ? `one ${one}` : `${n} ${more}`);
/** Who took a realm in the end, if anybody did. */
function taker(w: World, p: Polity): Polity | undefined {
  const m = /^(?:Conquered|Absorbed) by (.+)$/.exec(p.end);
  return m ? w.pol.find(q => q && q.id !== p.id && q.name === m[1] && q.born <= p.died) : undefined;
}
const warsOf = (w: World, a: number, b: number): War[] =>
  w.wars.filter(x => x && ((x.a.includes(a) && x.d.includes(b)) || (x.a.includes(b) && x.d.includes(a))));

/** Destroyed, remembered, and back again. */
const returned: Finder = w =>
  some(
    w.pol.map(n => {
      const old = n?.how.startsWith('Restored') && realm(w, n.parent);
      if (!old || !old.died) return null;
      const by = taker(w, old);
      const gone = n.born - old.died;
      const last = old.reigns[old.reigns.length - 1];
      const first = rulers(w, n)[0];
      if (!last || !first || gone < 8) return null;
      const again = by ? warsOf(w, n.id, by.id) : [];
      const revenge = by && by.died >= n.born && taker(w, by)?.id === n.id;
      return {
        key: `returned${n.id}`,
        kind: 'A return',
        title: way(n.id, [
          `${gone} years without ${old.stem}`,
          `The road back to ${old.stem}`,
          `${old.stem}, twice`,
        ]),
        line: way(n.id >> 1, [
`${P(old)} is wiped off the map${by ? ` by ${P(by)}` : ''}. For ${years(gone)} it exists only in songs and in what grandparents say when the door is shut. Then it has an army`,
`${by ? `${P(by)} wins, and ` : ''}${P(old)} is over. ${years(gone)} later a country with the same name asks for its border back`,
`${P(old)} is gone, and the maps are printed without it. It takes ${years(gone)}. Then the old flag comes out of a mattress`,
]),
        pull:
          1.1 +
          Math.min(1, gone / 120) +
          (revenge ? 1.2 : 0) +
          again.length * 0.12 +
          Math.min(0.6, old.peak / 200),
        from: Math.max(old.born, last.from),
        to: Math.min(w.year, n.died || n.born + 60),
        cast: [
          { who: `${full(last)}, the last ruler of ${P(old)}`, what: nature(last) },
          {
            who: `${full(first)}, the first ruler after the return`,
            what: `born in ${first.born}, ${first.born > old.died ? 'and never saw the country that the songs are about' : 'and old enough to remember'}`,
          },
          ...(by ? [{ who: `${P(by)}`, what: 'which believes the matter is closed' }] : []),
        ],
        acts: [
          {
            name: 'The last summer',
            from: last.from,
            to: old.died - 1,
            text: `${full(last)} rules ${P(old)} from ${last.from}. It was ${years(old.died - old.born)} old when it fell, and nobody alive had known anything else`,
          },
          { name: 'The end of it', from: old.died, to: old.died + 3, text: `${old.end}, in ${old.died}` },
          {
            name: 'The quiet years',
            from: old.died + 1,
            to: n.born - 1,
            text: `${years(gone)} under other rulers. The street signs change. What is said at home does not`,
          },
          {
            name: 'The door opens',
            from: n.born,
            to: n.born + 5,
            text: `In ${n.born} there is ${P(n)} again, under ${full(first)}`,
          },
          {
            name: 'What it costs',
            from: n.born + 1,
            to: Math.min(w.year, n.died || n.born + 60),
            text: revenge
              ? `In ${by.died} ${P(by)} is taken in turn, by the country it had erased`
              : n.died
                ? `It holds until ${n.died}. ${n.end}`
                : 'It is still there today',
          },
        ],
        asks: 'Is the thing that came back the thing that was lost?',
        eyes: [
          'a child who is taught two histories, one at school and one at home',
          `a clerk of ${by ? P(by) : 'the new rulers'} who finds the old flag and has to decide what to write down`,
        ],
        tags: [tag('p', old.id), tag('p', n.id)],
      };
    }),
  );
/** One great ruler, and what is left of it a lifetime later. */
const shadow: Finder = w =>
  some(
    w.pol.map(p => {
      if (!p?.died || p.peak < 40) return null;
      const list = rulers(w, p);
      const k = list.findIndex(r => r.from <= p.peakY && r.to >= p.peakY);
      const great = list[k];
      if (!great || k === list.length - 1) return null;
      const after = list.slice(k + 1);
      const left = p.died - great.to;
      if (left > 90 || left < 8 || great.to - great.from < 8) return null;
      const bad = after.filter(r => BAD_END.test(r.how)).length;
      const by = taker(w, p);
      const heir = after[0];
      return {
        key: `shadow${p.id}`,
        kind: 'A fall',
        title: way(p.id, [
          `After ${great.name}`,
          `The house that ${great.name} built`,
          `What ${great.name} left`,
        ]),
        line: way(p.id >> 1, [
`${full(great)} makes ${P(p)} larger than anybody thought a country could be. ${years(left)} after ${his(great)} death there is no such country`,
`${full(great)} leaves ${P(p)} so large that nobody can lift it. It stands for ${years(left)}`,
`Everybody in ${P(p)} remembers ${full(great)}. That is the trouble. Whoever comes next is measured against a statue, for ${years(left)}, and then there is no country`,
]),
        pull: 1.2 + p.peak / 260 + bad * 0.16 + (90 - left) / 120,
        from: great.from,
        to: p.died,
        cast: [
          { who: `${full(great)}, who made it`, what: nature(great) },
          {
            who: `${full(heir)}, who got it`,
            what: `${nature(heir)}. ${heir.how ? `The end: ${heir.how}` : ''}`,
          },
          ...after.slice(1, 3).map(r => ({
            who: full(r),
            what: r.how ? `ruled for ${years(r.to - r.from)}. The end: ${r.how}` : nature(r),
          })),
        ],
        acts: [
          {
            name: 'The making',
            from: great.from,
            to: p.peakY,
            text: `By ${p.peakY} ${P(p)} holds ${p.peak} provinces${great.won ? `, and ${full(great)} has won ${many(great.won, 'war')}` : ''}`,
          },
          {
            name: 'The empty chair',
            from: great.to - 1,
            to: great.to + 3,
            text: `${full(great)} is gone in ${great.to}: ${great.how}. ${full(heir)} sits down`,
          },
          {
            name: 'The unravelling',
            from: great.to + 1,
            to: p.died - 1,
            text: `${many(after.length, 'ruler')} in ${years(left)}${bad ? `, and ${bad === 1 ? 'one of them does' : `${bad} of them do`} not leave in peace` : ''}`,
          },
          { name: 'The last day', from: p.died, to: p.died + 1, text: `${p.end}, in ${p.died}` },
        ],
        asks: `Did ${great.name} build it, or only hold ${his(great)} breath for ${years(great.to - great.from)}?`,
        eyes: [
          `the servant who dressed ${great.name}, and then everybody after ${great.fem ? 'her' : 'him'}`,
          by
            ? `a scout of ${P(by)}, counting which watchtowers still have lights`
            : 'the last governor who still sends in his reports',
        ],
        tags: [tag('p', p.id)],
      };
    }),
  );
/** A court where hardly anybody dies in bed. */
const court: Finder = w =>
  some(
    w.pol.map(p => {
      if (!p || p.reigns.length < 4) return null;
      let best: Reign[] = [];
      for (let k = 0; k + 4 <= p.reigns.length; k++) {
        const run = p.reigns.slice(k, k + 6).filter(r => BAD_END.test(r.how) && r.how !== 'lost the throne');
        if (run.length > best.length) best = run;
      }
      if (best.length < 3) return null;
      const [a, z] = [best[0], best[best.length - 1]];
      const houses = [...new Set(best.map(r => w.dyn[r.dyn]?.name))];
      return {
        key: `court${p.id}`,
        kind: 'A court of knives',
        title: way(p.id, [
          `Nobody dies in bed in ${p.stem}`,
          `The chair of ${p.stem}`,
          `${p.stem} buries another one`,
          `Long live whoever it is in ${p.stem}`,
        ]),
        line: way(p.id >> 1, [
`Between ${a.to} and ${z.to}, ${many(best.length, 'ruler')} of ${P(p)} come to a bad end. Each of them knew about the one before`,
`${many(best.length, 'ruler')} of ${P(p)} die in ways that are written down in few words, between ${a.to} and ${z.to}. The throne is never empty for long`,
`In ${P(p)} it is dangerous to be poor, and more dangerous to be crowned. From ${a.to} to ${z.to} it happens to ${many(best.length, 'ruler')}`,
]),
        pull: 0.7 + best.length * 0.32 + houses.length * 0.14 + best.filter(r => r.mad).length * 0.2,
        from: a.from,
        to: z.to,
        cast: best.slice(0, 5).map(r => ({
          who: `${full(r)}, of the ${w.dyn[r.dyn]?.name ?? 'old house'}`,
          what: `${nature(r)}. The end: ${r.how}`,
        })),
        acts: best.slice(0, 5).map((r, k) => ({
          name: ['The first', 'The second', 'The third', 'The fourth', 'The fifth'][k],
          from: r.from,
          to: r.to,
          text: `${full(r)} takes the chair in ${r.from}, aged ${r.from - r.born}. ${r.to - r.from < 6 ? `It lasts ${years(r.to - r.from)}` : `${years(r.to - r.from)} go by`}. ${r.how.charAt(0).toUpperCase()}${r.how.slice(1)}`,
        })),
        asks: 'Who would still want that chair, and what did they tell themselves?',
        eyes: [
          way(p.id, [
            'the taster, who is always the first to know',
            'the tailor, who measures for a coronation and a shroud in one visit',
            'a physician who has learned not to finish sentences',
          ]),
          houses.length > 1
            ? `a cousin in the ${houses[1]} who wants none of it and is next`
            : way(p.id, [
                'the youngest of the family, who has worked out the order',
                'the clerk who has to change the name on every letter again',
              ]),
        ],
        tags: [tag('p', p.id)],
      };
    }),
  );
/** Two realms that cannot leave each other alone. */
const feud: Finder = w => {
  const pairs = new Map<string, War[]>();
  for (const x of w.wars) {
    if (!x) continue;
    const key = [x.a[0], x.d[0]].sort((a, b) => a - b).join('-');
    pairs.set(key, [...(pairs.get(key) ?? []), x]);
  }
  return some(
    [...pairs].map(([key, wars]) => {
      if (wars.length < 3) return null;
      const [a, b] = key.split('-').map(id => realm(w, +id));
      if (!a || !b) return null;
      const from = wars[0].from;
      const to = wars[wars.length - 1].to || w.year;
      const dead = wars.reduce((s, x) => s + x.dead, 0);
      const worst = wars.reduce((x, y) => (y.dead > x.dead ? y : x));
      const lastOf = [a, b].find(p => p.died && taker(w, p)?.id === (p === a ? b.id : a.id));
      return {
        key: `feud${key}`,
        kind: 'Two enemies',
        title: way(a.id, [
          `${a.stem} and ${b.stem}`,
          `The other side of ${b.stem}`,
          `Good neighbours, ${a.stem} and ${b.stem}`,
        ]),
        line: way(a.id >> 1, [
`${P(a)} and ${P(b)} fight ${wars.length} wars in ${years(to - from)}. By the last one the reason for the first is a school question`,
`${wars.length} times in ${years(to - from)} ${P(a)} and ${P(b)} go to war. In between they marry, trade and count each other’s horses`,
`A border, two countries and ${years(to - from)}. ${P(a)} and ${P(b)} fight over it ${wars.length} times. The people who live on it learn both anthems`,
]),
        pull: 0.8 + wars.length * 0.2 + Math.min(1, dead / 900) + (lastOf ? 0.6 : 0),
        from,
        to,
        cast: [a, b].map(p => {
          const r = rulers(w, p).find(q => q.from <= worst.from && q.to >= worst.from);
          return {
            who: P(p),
            what: r ? `ruled in the worst war by ${full(r)}, ${nature(r)}` : `there since ${p.born}`,
          };
        }),
        acts: [
          {
            name: 'The first time',
            from,
            to: wars[0].to || to,
            text: `The ${wars[0].name} begins in ${from}. The reason given is ${wars[0].cause}`,
          },
          {
            name: 'It becomes a habit',
            from: wars[1].from,
            to: wars[wars.length - 2].to || to,
            text: `${many(wars.length - 2, 'more war')} between them. ${way(b.id, ['Children play the two sides, and nobody wants to be the other one', 'There are songs about it now, two versions, with the same tune', 'Officers have fathers who fought at the same ford'])}`,
          },
          {
            name: 'The worst of it',
            from: worst.from,
            to: worst.to || to,
            text: `The ${worst.name}, from ${worst.from}${worst.to ? ` to ${worst.to}` : ''}. About ${Math.max(1, Math.round(worst.dead)).toLocaleString('en')} thousand people do not come home`,
          },
          {
            name: 'How it stops',
            from: Math.max(from, to - 4),
            to: to + 1,
            text: lastOf
              ? `${P(lastOf)} is gone in ${lastOf.died}. Its enemy has nobody left to be better than`
              : a.died || b.died
                ? 'One of them is ended by somebody else, which neither had planned for'
                : 'It has not stopped. There is only a pause at the moment',
          },
        ],
        asks: 'What would either of them be without the other?',
        eyes: two(b.id, [
          'a family with the border running through its orchard',
          'two officers who met as prisoners and write to each other between wars',
          'a widow on one side and a widow on the other, who sell to the same trader',
          'the mapmaker who is asked to draw it again',
        ]),
        tags: [tag('p', a.id), tag('p', b.id)],
      };
    }),
  );
};
/** A faith that begins with one person and ends up on the coins. */
const faith: Finder = w =>
  some(
    w.religions.map(r => {
      if (!r || r.folk || r.real || !r.founder || r.peak < 2500) return null;
      const homes = w.pol.filter(p => p && p.rel === r.id).length;
      if (homes < 2) return null;
      const kids = w.religions.filter(q => q && !q.folk && q.parents.includes(r.id));
      const town = w.cities[w.city[r.holy]];
      const split = kids[0];
      const at = town ? ` in ${V(town)}` : '';
      return {
        key: `faith${r.id}`,
        kind: 'A belief',
        title: way(r.id, [
          `What ${r.founder} said`,
          `The first listeners of ${r.founder}`,
          `${r.founder} and the second book`,
        ]),
        line: r.died
          ? way(r.id >> 1, [
              `${r.founder} tells a few people${at} something, and it becomes ${F(r)}. In ${r.died} the last one who believes it dies, and it is a story again`,
              `${F(r)} begins${at} with ${r.founder} and one good evening. It lasts ${years(r.died - r.born)}, and then it is over`,
            ])
          : way(r.id >> 1, [
              `${r.founder} tells a few people${at} something that ${F(r)} still repeats, ${years(w.year - r.born)} later. It is not quite what was said`,
              `What ${r.founder} meant is a matter of dispute. What came of it is ${F(r)}, ${homes} realms that prayed that way${kids.length ? `, and ${many(kids.length, 'faith')} that began by disagreeing` : ''}`,
              `It starts${at}, with ${r.founder}, who does not want to found anything. ${years(w.year - r.born)} later ${F(r)} has rules about what ${r.founder} would have wanted`,
            ]),
        pull: 0.9 + Math.min(1, r.peak / 60000) + kids.length * 0.2 + homes * 0.03 + (r.died ? 0.4 : 0),
        from: r.born,
        to: r.died || w.year,
        cast: [
          {
            who: `${r.founder}, who started it`,
            what: `taught that ${low(r.tenets[0] ?? 'people should be kind')}`,
          },
          ...(split
            ? [{ who: `${split.founder || 'the ones who left'}, who left it`, what: low(split.how) }]
            : []),
          { who: 'The keeper of the first book', what: 'who knows which page was added later' },
        ],
        acts: [
          {
            name: 'One voice',
            from: r.born,
            to: r.born + 12,
            text: `${r.how}. The rules are few: ${r.tenets.slice(0, 2).join('. ')}`,
          },
          {
            name: 'Many ears',
            from: r.born + 10,
            to: r.born + 150,
            text: `Rulers take it up, one after another. ${homes} realms have prayed this way`,
          },
          {
            name: 'Two books',
            from: split ? split.born : r.born + 150,
            to: split ? split.born + 20 : r.born + 200,
            text: split
              ? `In ${split.born} ${F(split)} goes its own way. Both sides are sure that ${r.founder} would have been with them`
              : 'It does not split, which takes more work than it looks',
          },
          {
            name: 'What is left',
            from: Math.max(r.born, (r.died || w.year) - 40),
            to: r.died || w.year,
            text: r.died
              ? `The last people who kept it die around ${r.died}`
              : `About ${r.pop < 1000 ? `${Math.round(r.pop)} thousand` : `${(r.pop / 1000).toFixed(1)} million`} people keep it today`,
          },
        ],
        asks: `If ${r.founder} came back, would they be let in?`,
        eyes: [
          'one of the first listeners, grown old, hearing the story told by somebody who was not there',
          'a copyist who makes one small mistake on purpose',
        ],
        tags: [tag('r', r.id), ...(split ? [tag('r', split.id)] : [])],
      };
    }),
  );
/** A town that was dead, and is lived in again. */
const town: Finder = w =>
  some(
    w.cities.map(c => {
      const old = c?.over ? w.cities[c.over] : null;
      if (!old?.dead || old.peak < 12) return null;
      const gap = c.founded - old.dead;
      if (gap < 40) return null;
      return {
        key: `town${c.id}`,
        kind: 'A place',
        title: way(c.id, [
          `Under ${c.name}`,
          `Two towns, one hill: ${c.name}`,
          `The kitchen below ${c.name}`,
        ]),
        line: way(c.id >> 1, [
`${V(old)} had ${Math.round(old.peak)} thousand people and then none. ${years(gap)} later somebody digs a well for ${V(c)} and finds a kitchen`,
`Under the cellars of ${V(c)} there are other cellars. They belong to ${V(old)}, which had ${Math.round(old.peak)} thousand people once, ${years(gap)} before anybody dug here again`,
`Nobody chose the place for ${V(c)} because of ${V(old)}. They chose it for the water, and so had ${V(old)}, ${years(gap)} earlier, and all of its ${Math.round(old.peak)} thousand people`,
]),
        pull: 0.7 + Math.min(0.9, old.peak / 90) + Math.min(0.7, gap / 500) + (old.wonders.length ? 0.3 : 0),
        from: old.founded,
        to: w.year,
        cast: [
          {
            who: `${V(old)}`,
            what: `a town from ${old.founded} to ${old.dead}${old.wonders.length ? `, which had the ${old.wonders[0].name}` : ''}`,
          },
          { who: `${V(c)}`, what: `built on top of it in ${c.founded}` },
        ],
        acts: [
          {
            name: 'The town below',
            from: old.founded,
            to: old.dead - 1,
            text: `It grows to ${Math.round(old.peak)} thousand people. They think it is for ever, as people in towns do`,
          },
          {
            name: 'The last ones',
            from: old.dead - 5,
            to: old.dead + 1,
            text: `By ${old.dead} it is empty. Somebody was the last to leave, and shut the door`,
          },
          {
            name: 'Grass',
            from: old.dead + 1,
            to: c.founded - 1,
            text: `${years(gap)}. Shepherds give the walls new names`,
          },
          {
            name: 'The town above',
            from: c.founded,
            to: w.year,
            text: `${V(c)} is founded in ${c.founded}, with stones that have been used before`,
          },
        ],
        asks: 'Do the people above owe anything to the people below?',
        eyes: [
          'the last one to leave, who comes back for something small',
          'the well digger, who has told nobody what else was down there',
        ],
        tags: [tag('t', old.id), tag('t', c.id)],
      };
    }),
  );
/** A small country among large ones, still there. */
const small: Finder = w => {
  const land = w.m.landCells.length;
  return some(
    w.pol.map(p => {
      if (!p || p.peak > land * 0.012 || p.peak < 3) return null;
      const age = (p.died || w.year) - p.born;
      const wars = w.wars.filter(x => x && (x.a[0] === p.id || x.d[0] === p.id));
      const giants = [...new Set(wars.map(x => (x.a[0] === p.id ? x.d[0] : x.a[0])))]
        .map(id => realm(w, id))
        .filter(q => q.peak > p.peak * 6);
      if (age < 180 || !giants.length) return null;
      const outlived = giants.filter(q => q.died && (!p.died || q.died < p.died));
      const big = giants.sort((a, b) => b.peak - a.peak)[0];
      return {
        key: `small${p.id}`,
        kind: 'A small country',
        title: way(p.id, [`The stubbornness of ${p.stem}`, `${p.stem} says no`, `One bridge, ${p.stem}`]),
        line: `${P(p)} is never larger than ${p.peak} provinces. ${P(big)} has ${big.peak}, and wants one more${outlived.length ? `. ${many(outlived.length, 'giant')} later, the small one is still there` : ''}`,
        pull: 0.8 + age / 700 + giants.length * 0.2 + outlived.length * 0.3 + (p.died ? 0 : 0.4),
        from: p.born,
        to: p.died || w.year,
        cast: [
          { who: P(p), what: `${low(p.how)}, in ${p.born}` },
          ...giants.slice(0, 3).map(q => ({
            who: P(q),
            what: q.died ? `large, sure of itself, and gone in ${q.died}` : 'large and sure of itself',
          })),
        ],
        acts: [
          {
            name: 'Too small to matter',
            from: p.born,
            to: wars[0]?.from ?? p.born + 40,
            text: `It begins in ${p.born}, and the maps of the neighbours leave it out`,
          },
          {
            name: 'The first knock',
            from: wars[0].from,
            to: wars[0].to || w.year,
            text: `The ${wars[0].name}, in ${wars[0].from}. It ought to be over in a season`,
          },
          {
            name: 'Every other time',
            from: wars[0].from + 1,
            to: p.died || w.year,
            text: `${many(wars.length, 'war')} in all against neighbours who were each expected to win`,
          },
          {
            name: p.died ? 'The one time it was over' : 'Still there',
            from: (p.died || w.year) - 20,
            to: p.died || w.year,
            text: p.died
              ? `It lasts ${years(age)}. ${p.end}`
              : `It is ${years(age)} old, and the bridge is still too narrow for a large army`,
          },
        ],
        asks: 'What do they know that the large ones have forgotten?',
        eyes: [
          'the envoy who has to be charming, every time, in another language',
          'the bridge keeper, whose family has had the same orders for generations',
        ],
        tags: [tag('p', p.id)],
      };
    }),
  );
};
/** A people without a country. */
const landless: Finder = w =>
  some(
    w.cultures.map(c => {
      // Real peoples get no invented lines.
      if (!c || c.died || c.pop < 40 || livingPeoples(w)) return null;
      const had = w.pol.filter(p => p && p.cul === c.id);
      if (!had.length || had.some(p => !p.died)) return null;
      const last = had.reduce((a, b) => (b.died > a.died ? b : a));
      const gone = w.year - last.died;
      if (gone < 60) return null;
      return {
        key: `landless${c.id}`,
        kind: 'A people',
        title: way(c.id, [
          `The ${c.name} at other people’s tables`,
          `A flag folded small`,
          `The ${c.name} are still here`,
        ]),
        line: way(c.id >> 1, [
`The ${C(c)} have not ruled themselves since ${last.died}. There are still ${Math.round(c.pop).toLocaleString('en')} thousand of them, and they still count in their own words`,
`${Math.round(c.pop).toLocaleString('en')} thousand ${C(c)} live under other people’s flags, and have since ${last.died}. At home they still use the old word for home`,
`The ${C(c)} had a country until ${last.died}. Now they have ${Math.round(c.pop).toLocaleString('en')} thousand people, a language, and a great many opinions about the ones in charge`,
]),
        pull: 0.9 + Math.min(1, gone / 400) + Math.min(0.5, had.length * 0.1),
        from: last.born,
        to: w.year,
        cast: [
          { who: P(last), what: `the last country they had, from ${last.born} to ${last.died}` },
          way(c.id, [
            {
              who: 'A grandmother',
              what: 'who will not teach the children the other language, and knows it perfectly',
            },
            { who: 'A teacher', what: 'who holds a second school in the evening, with the curtains drawn' },
          ]),
        ],
        acts: [
          {
            name: 'When there was a door',
            from: last.born,
            to: last.died - 1,
            text: `They have ${many(had.length, 'realm')} of their own, one after another`,
          },
          { name: 'The last one', from: last.died, to: last.died + 2, text: `${last.end}, in ${last.died}` },
          {
            name: 'Guests',
            from: last.died + 1,
            to: w.year,
            text: `${years(gone)} in countries with other names. They are counted, taxed and misspelled`,
          },
          {
            name: 'Today',
            from: w.year - 10,
            to: w.year,
            text: 'Somebody has made a flag. It is folded very small',
          },
        ],
        asks: 'When does a people stop waiting and start living where it is?',
        eyes: two(c.id, [
          'a singer whose songs are allowed as long as nobody translates them',
          'an official who changed names and hears the old words in the market',
          'a child who asks where the country is, and is shown a drawer',
          'a soldier in somebody else’s army, sent to the old border',
        ]),
        tags: [tag('c', c.id), tag('p', last.id)],
      };
    }),
  );
/** Somebody the player walked beside. */
const life: Finder = w =>
  some(
    (w.lives ?? []).map(l => {
      const big = l.pages.filter(p => p.big);
      if (big.length < 6) return null;
      const span = Math.ceil(big.length / 4);
      return {
        key: `life${l.id}`,
        kind: 'One life',
        title: l.name,
        line: `${l.name} is born in ${l.born}${l.died ? ` and dies in ${l.died}` : ''}. In the chronicle there is not one word about it. You were there`,
        pull: 1.4 + big.length * 0.05 + (l.secret ? 0.3 : 0),
        from: l.born,
        to: l.died || w.year,
        cast: l.people
          .filter(p => p.role !== 'teacher')
          .slice(0, 6)
          .map(p => ({ who: p.name, what: `${p.role}, ${p.note}` })),
        acts: ['The beginning', 'The reaching', 'The keeping', 'The letting go'].map((name, k) => {
          const part = big.slice(k * span, (k + 1) * span);
          return {
            name,
            from: part[0]?.y ?? l.born,
            to: part[part.length - 1]?.y ?? l.born,
            text: part.map(p => p.s).join('. ') || 'Nothing that was written down',
          };
        }),
        asks: 'What would they have done otherwise, with one more year?',
        eyes: [
          l.name,
          `${l.people.find(p => p.role === 'rival')?.name ?? l.people[0].name}, who remembers it differently`,
        ],
        tags: [],
      };
    }),
  );
export const FINDERS: Finder[] = [
  theBox,
  theWrongName,
  afterThem,
  theBook,
  returned,
  shadow,
  court,
  feud,
  faith,
  town,
  small,
  landless,
  life,
  theKey,
  captains,
  lenders,
];
