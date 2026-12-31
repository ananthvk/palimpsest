// Two peoples next to each other: how they are related, what lies between them, and where their ways of life differ.
// Every line is read off the world, so two peoples who live alike are said to live alike.
import { C, know } from '../sim/core';
import { moneyAt } from '../sim/economy';
import { langDist, wordFor } from '../sim/language';
import { livingPeoples } from './living';
import { local } from '../sim/nature';
import { TECHS } from '../sim/tech';
import { TRAITS, type Culture, type World } from '../sim/types';
import { marriageOf } from './family';
import { craftsOf } from './learning';
import { smithy } from './metals';
import { peopleBuild } from './building';
import { waysOf, type WaysD } from './ways';

export interface PairD {
  a: { id: number; name: string };
  b: { id: number; name: string };
  /** How they stand to each other, in sentences. */ between: string[];
  /** The two of them at home. */ ways: [WaysD | null, WaysD | null];
  traits: [name: string, a: number, b: number][];
  words: [what: string, a: string, b: string][];
  rows: { title: string; a: string; b: string }[];
}
const WORDS = ['water', 'king', 'mother', 'fire', 'god', 'horse', 'forest', 'gold'] as const;

const line = (w: World, c: Culture) => {
  const all = [c.id];
  for (const id of all) for (const p of w.cultures[id]?.parents ?? []) if (!all.includes(p)) all.push(p);
  return all;
};
const cameFrom = (child: Culture, parent: Culture) =>
  `The ${C(child)} come from the ${C(parent)}, and became a people of their own in ${child.born}`;
function origin(w: World, a: Culture, b: Culture): string {
  const [x, y] = [line(w, a), line(w, b)];
  if (x.includes(b.id)) {
    return cameFrom(a, b);
  }
  if (y.includes(a.id)) {
    return cameFrom(b, a);
  }
  const both = x.find(id => y.includes(id));
  return both
    ? `Both come from the ${C(w.cultures[both])}, by different roads`
    : 'They have no ancestors in common that anyone remembers';
}
function speech(w: World, a: Culture, b: Culture): string {
  const d = langDist(w.langs, a.lang, b.lang);
  if (!d) return 'They speak the same language';
  if (d < 0.36) return 'Each can follow the other, if both speak slowly';
  if (d < 1) {
    return 'Their languages are cousins. A few words give it away, and the rest has to be translated';
  }
  return 'Neither understands a word the other says';
}
/** Where they touch, and who of them lives under whose rule. */
function ground(w: World, a: Culture, b: Culture): string[] {
  const m = w.m;
  let touch = 0;
  let aUnderB = 0;
  let bUnderA = 0;
  for (const i of m.landCells) {
    const c = w.cul[i];
    if (c !== a.id && c !== b.id) continue;
    const lord = w.own[i] ? w.pol[w.own[i]].cul : 0;
    if (c === a.id && lord === b.id) aUnderB++;
    if (c === b.id && lord === a.id) bUnderA++;
    if (c !== a.id) continue;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && w.cul[j] === b.id) {
        touch++;
        break;
      }
    }
  }
  const provinces = (n: number) => (n === 1 ? 'one province' : `${n} provinces`);
  const rules = (over: Culture, cells: number, under: Culture) => `The ${C(over)} rule over ${provinces(cells)} of the ${C(under)}`;
  return [
    touch ? `They live next to each other along ${provinces(touch)}` : 'Their lands do not touch',
    ...(aUnderB ? [rules(b, aUnderB, a)] : []),
    ...(bUnderA ? [rules(a, bUnderA, b)] : []),
  ];
}
function wars(w: World, a: Culture, b: Culture): string {
  let n = 0;
  let dead = 0;
  let last = 0;
  for (const x of w.wars) {
    if (!x) continue;
    const [p, q] = [w.pol[x.a[0]]?.cul, w.pol[x.d[0]]?.cul];
    if (!((p === a.id && q === b.id) || (p === b.id && q === a.id))) continue;
    n++;
    dead += x.dead;
    last = Math.max(last, x.to || w.year);
  }
  if (!n) return 'No realm of the one has ever gone to war with a realm of the other';
  const cost =
    dead >= 1
      ? `, which cost about ${dead >= 1000 ? `${(dead / 1000).toFixed(1)} million` : `${Math.round(dead)} thousand`} lives`
      : '';
  return `Their realms have fought ${n === 1 ? 'one war' : `${n} wars`}${cost}. ${last >= w.year ? 'They are fighting now' : `The last ended in ${last}`}`;
}
/** What the heart of one people can do that the other cannot. */
function ahead(w: World, a: Culture, b: Culture): string {
  const only = TECHS.filter(t => know(w, a.home, t.id) && !know(w, b.home, t.id));
  if (!only.length) return 'Nothing that the others do not know';
  const newest = only.slice(-4).map(t => t.name.toLowerCase());
  return `${newest.join(', ')}${only.length > 4 ? ` and ${only.length === 5 ? 'one more thing' : `${only.length - 4} other things`}` : ''}`;
}
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The faith most of them keep, and what part of them. */
function creed(w: World, c: Culture): string {
  const t = new Map<number, number>();
  let all = 0;
  for (const i of w.m.landCells) {
    if (w.cul[i] !== c.id) continue;
    t.set(w.rel[i], (t.get(w.rel[i]) ?? 0) + w.pop[i]);
    all += w.pop[i];
  }
  const top = [...t].sort((x, y) => y[1] - x[1])[0];
  if (!top) return '';
  const r = w.religions[top[0]];
  const part = top[1] / (all || 1);
  return `[[r${r.id}|${r.name}]], ${part > 0.95 ? 'nearly all of them' : part > 0.5 ? 'most of them' : 'more than any other'}`;
}
function ruled(w: World, c: Culture): string {
  const own = w.alive.map(id => w.pol[id]).filter(p => p.cul === c.id);
  if (!own.length) return 'By others';
  own.sort((x, y) => y.cells - x.cells);
  const rest = own.length - 2;
  return `${own
    .slice(0, 2)
    .map(p => `[[p${p.id}|${p.name}]]`)
    .join(', ')}${rest > 0 ? ` and ${rest} more` : ''}`;
}
type Teller = (w: World, c: Culture) => string | undefined;
/** The table of the page. A line is left out where neither side has anything to say. */
const ROWS: [title: string, tell: Teller][] = [
  ['Clothes', (w, c) => waysOf(w, c.id)?.wear.why[0]],
  ['Houses', (w, c) => waysOf(w, c.id)?.home.why[0]],
  [
    'On the table',
    (w, c) =>
      waysOf(w, c.id)
        ?.table.dishes.slice(0, 3)
        .map(d => d.name)
        .join(', '),
  ],
  [
    'Great buildings',
    (w, c) => {
      const s = peopleBuild(w, c.id);
      return s ? `The ${s.name} style. ${s.looks}` : undefined;
    },
  ],
  ['Faith', creed],
  ['Marriage', (w, c) => marriageOf(w, c.id)?.says[0]],
  ['Who inherits', (w, c) => marriageOf(w, c.id)?.says[4]],
  ['Realms of their own', ruled],
  ['Money', (w, c) => moneyAt(w, c.home)?.name ?? 'They trade in kind'],
  [
    'Best at',
    (w, c) =>
      craftsOf(w, c.id)
        ?.crafts.sort((x, y) => y.v / (y.mean + 0.05) - x.v / (x.mean + 0.05))
        .slice(0, 2)
        .map(x => x.name.toLowerCase())
        .join(', '),
  ],
  [
    'Metal',
    (w, c) =>
      smithy(w, c.id)
        ?.uses.slice(0, 2)
        .map(u => `${u.of} for ${u.what.toLowerCase()}`)
        .join(', '),
  ],
];
export function pairOf(w: World, ref: number): PairD | null {
  const a = w.cultures[Math.floor(ref / 65536)];
  const b = w.cultures[ref % 65536];
  if (!a || !b || a === b || a.died || b.died) return null;
  const real = livingPeoples(w);
  const rows = ROWS.map(([title, tell]) => ({
    title,
    a: upperFirst(tell(w, a) ?? ''),
    b: upperFirst(tell(w, b) ?? ''),
  })).filter(r => r.a || r.b);
  rows.push({ title: 'Only they know', a: upperFirst(ahead(w, a, b)), b: upperFirst(ahead(w, b, a)) });
  return {
    a: { id: a.id, name: a.name },
    b: { id: b.id, name: b.name },
    between: [origin(w, a, b), speech(w, a, b), ...ground(w, a, b), wars(w, a, b)],
    ways: [waysOf(w, a.id), waysOf(w, b.id)],
    traits: real ? [] : TRAITS.map((n, i) => [n, a.tr[i], b.tr[i]]),
    words:
      real || a.lang === b.lang
        ? []
        : WORDS.map(q => [local(w.m, q), wordFor(w.langs, a.lang, q), wordFor(w.langs, b.lang, q)]),
    rows,
  };
}
/** Living peoples whose land touches theirs, the longest border first. */
export function neighbours(w: World, id: number): { id: number; name: string }[] {
  const c = w.cultures[id];
  if (!c || c.died) return [];
  const n = new Map<number, number>();
  for (const i of w.m.landCells) {
    if (w.cul[i] !== id) continue;
    for (let d = 0; d < 8; d++) {
      const j = w.m.nb[i * 8 + d];
      const o = j >= 0 && w.m.land[j] ? w.cul[j] : 0;
      if (o && o !== id && !w.cultures[o].died) n.set(o, (n.get(o) ?? 0) + 1);
    }
  }
  return [...n]
    .sort((x, y) => y[1] - x[1] || x[0] - y[0])
    .slice(0, 8)
    .map(([o]) => ({ id: o, name: w.cultures[o].name }));
}
