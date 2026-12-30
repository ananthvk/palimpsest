// What the panels show about how a realm is ruled and what its laws are. Everything is read off the world.
import { column } from '../sim/around';
import { HOW, OWNS, PARTS, WHO, fxOf, type Fx } from '../sim/axes';
import { cellsOf, index } from '../sim/core';
import { formOf, meaning } from '../sim/forms';
import { codeAt, codeOf, painOf, placeOf, type Code, type Law } from '../sim/statutes';
import { GROUPS, SUBJECTS } from '../sim/subjects';
import type { Polity, World } from '../sim/types';

export interface RuleD {
  name: string;
  mean: string;
  axes: [string, string][];
  /** What it does, in words. */ does: string[];
  since: number;
  why: string;
  idea: { name: string; by: string; book: string; gloss: string } | null;
  past: { name: string; from: number; to: number; why: string }[];
  heard: {
    name: string;
    by: string;
    book: string;
    gloss: string;
    y: number;
    city: string;
    why: string;
    how: number;
    aim: string;
    won: string[];
  }[];
}
export interface LawLine {
  name: string;
  say: string;
  punish: string;
  y: number;
  why: string;
  by: string;
  /** Towns or lands of the realm where it is otherwise: [place, what it says there]. */ other: [
    string,
    string,
  ][];
}
export interface BookD {
  great: Code['great'] | null;
  count: number;
  groups: { name: string; laws: LawLine[] }[];
  odd: { say: string; punish: string; y: number; why: string; by: string }[];
  /** Parts of the realm with a book of their own. */ parts: {
    place: string;
    kept: string;
    n: number;
    differ: number;
  }[];
  does: string[];
  /** Realms worth comparing with. */ near: { id: number; name: string }[];
}
export interface VersusD {
  a: string;
  b: string;
  same: number;
  rows: { name: string; a: string; b: string; crime: '' | 'a' | 'b' }[];
}
export interface HereD {
  own: string;
  /** Deeds that are crimes here and not over there, and the other way round. */ over: {
    place: string;
    here: string[];
    there: string[];
  }[];
  odd: string[];
  kept: string;
}

/** Effects in plain words. Only what can be felt is mentioned. */
export function effectWords(x: Fx): string[] {
  const o: string[] = [];
  const say = (v: number | undefined, up: string, down: string) => {
    if ((v ?? 1) > 1.015) o.push(up);
    else if ((v ?? 1) < 0.985) o.push(down);
  };
  say(x.reach, 'orders travel further', 'orders fade sooner');
  say(x.levy, 'more soldiers', 'fewer soldiers');
  say(x.tax, 'fuller treasury', 'less tax');
  say(x.trade, 'more trade', 'less trade');
  say(x.rot, 'offices rot faster', 'offices rot more slowly');
  if ((x.calm ?? 0) > 0.008) o.push('calmer provinces');
  else if ((x.calm ?? 0) < -0.008) o.push('angrier provinces');
  return o;
}
const say = (k: number, l: Law | 0 | undefined) => (l ? SUBJECTS[k].stances[l[0]].say : '');
const crime = (k: number, l: Law | 0 | undefined) => !!l && !!SUBJECTS[k].stances[l[0]].crime;
const deed = (k: number) => SUBJECTS[k].deed;

export function ruleOf(w: World, id: number): RuleD | null {
  const p = w.pol[id];
  const a = p?.rule;
  if (!p || !a) return null;
  const f = formOf(w, p, a);
  const q = a.idea !== undefined ? w.ideas?.[a.idea] : null;
  return {
    name: f.name,
    mean: f.mean,
    axes: [
      ['Who decides', WHO[a.who].say],
      [
        'How they get there',
        a.how === 'birth' && a.who !== 'one' ? 'The crown is inherited.' : HOW[a.how].say,
      ],
      ['The provinces', PARTS[a.parts].say],
      ['Land and workshops', OWNS[a.owns].say],
    ],
    does: effectWords(fxOf(a)),
    since: a.y,
    why: a.why,
    idea: q ? { name: q.name, by: q.by, book: q.book, gloss: q.gloss } : null,
    past: eras(a.past, f.name),
    heard: (p.died ? [] : (p.stir ?? []))
      .filter(([k]) => w.ideas?.[k])
      .sort((x, y) => y[1] - x[1])
      .map(([k, v]) => {
        const i = w.ideas![k];
        return {
          name: i.name,
          by: i.by,
          book: i.book,
          gloss: i.gloss,
          y: i.y,
          city: w.cities[i.city].name,
          why: i.why,
          how: v,
          aim: aim(w, p, i.want),
          won: i.won.map(([r]) => w.pol[r].name),
        };
      }),
  };
}
/** Past forms, latest first. A change that did not change the name is not worth a line. */
function eras(past: RuleD['past'], now: string) {
  const o: RuleD['past'] = [];
  for (const x of past) {
    const last = o[o.length - 1];
    if (last?.name === x.name) last.to = x.to;
    else o.push({ ...x });
  }
  if (o[o.length - 1]?.name === now) o.pop();
  return o.reverse();
}
const aim = (w: World, p: Polity, want: Partial<RuleAxes>) => {
  const a = { ...p.rule!, ...want };
  return `${formOf(w, p, { ...a, gov: p.gov }).name}. ${meaning(a)}`;
};
type RuleAxes = NonNullable<Polity['rule']>;

/** Books of this realm other than the main one, largest first. */
const partsOf = (w: World, p: Polity, main: Code) => {
  const n = new Map<number, number>();
  for (const i of cellsOf(p.id)) {
    const c = codeAt(w, i);
    if (c && c.id !== main.id) n.set(c.id, (n.get(c.id) ?? 0) + 1);
  }
  return [...n].map(([id, cells]) => ({ c: w.codes![id]!, cells })).sort((a, b) => b.cells - a.cells);
};
const differ = (a: Code, b: Code) =>
  SUBJECTS.filter((_, k) => say(k, a.laws[k]) !== say(k, b.laws[k])).length;
export function bookOf(w: World, id: number): BookD | null {
  const p = w.pol[id];
  const c = p && !p.died ? codeOf(w, p) : null;
  if (!c) return null;
  index(w);
  const parts = partsOf(w, p, c);
  const groups = GROUPS.map(name => ({
    name: name as string,
    laws: SUBJECTS.flatMap((s, k) => {
      const l = c.laws[k];
      if (!l || s.group !== name) return [];
      const other = parts
        .filter(q => q.c.laws[k] && (q.c.laws[k] as Law)[0] !== l[0])
        .slice(0, 3)
        .map(q => [placeOf(w, q.c), say(k, q.c.laws[k])] as [string, string]);
      return [{ name: s.name, say: say(k, l), punish: painOf(w, l[1]), y: l[2], why: l[3], by: l[4], other }];
    }),
  })).filter(g => g.laws.length);
  return {
    great: c.great ?? null,
    count: c.laws.filter(Boolean).length + c.odd.length,
    groups,
    odd: c.odd.map(o => ({ say: o.say, punish: painOf(w, o.punish), y: o.y, why: o.why, by: o.by })),
    parts: parts
      .slice(0, 8)
      .map(q => ({ place: placeOf(w, q.c), kept: q.c.kept, n: q.cells, differ: differ(c, q.c) })),
    does: effectWords(c.fx),
    near: [...p.relto]
      .filter(([q]) => !w.pol[q].died && w.pol[q].law)
      .sort((a, b) => b[1].border - a[1].border)
      .slice(0, 12)
      .map(([q]) => ({ id: q, name: w.pol[q].name })),
  };
}
/** Two realms side by side. The question carries both: the first times 65536 plus the second. */
export function versus(w: World, ref: number): VersusD | null {
  const [a, b] = [w.pol[Math.floor(ref / 65536)], w.pol[ref % 65536]];
  const x = a && codeOf(w, a);
  const y = b && codeOf(w, b);
  if (!x || !y) return null;
  const rows: VersusD['rows'] = [];
  let same = 0;
  SUBJECTS.forEach((s, k) => {
    const [l, m] = [x.laws[k], y.laws[k]];
    if (!l && !m) return;
    if (l && m && l[0] === m[0]) {
      same++;
      return;
    }
    const [p, q] = [crime(k, l), crime(k, m)];
    rows.push({ name: s.name, a: say(k, l), b: say(k, m), crime: !deed(k) || p === q ? '' : p ? 'a' : 'b' });
  });
  return { a: a.name, b: b.name, same, rows };
}
/** Standing in one province and looking over the nearest borders of law. */
export function lawHere(w: World, i: number): HereD | null {
  const c = w.m.land[i] && w.own[i] ? codeAt(w, i) : null;
  if (!c) return null;
  const m = w.m;
  const seen = new Set([c.id]);
  const over: HereD['over'] = [];
  const x0 = i % m.w;
  const y0 = Math.floor(i / m.w);
  // Rings outward, so the nearest other law comes first.
  for (let r = 1; r < 14 && over.length < 2; r++) {
    for (let y = y0 - r; y <= y0 + r && over.length < 2; y++) {
      for (let x = x0 - r; x <= x0 + r; x += Math.abs(y - y0) === r ? 1 : 2 * r) {
        const col = column(m, x);
        if (col < 0 || y < 0 || y >= m.h) continue;
        const o = codeAt(w, y * m.w + col);
        if (!o || seen.has(o.id)) continue;
        seen.add(o.id);
        const here: string[] = [];
        const there: string[] = [];
        SUBJECTS.forEach((s, k) => {
          const [a, b] = [crime(k, c.laws[k]), crime(k, o.laws[k])];
          if (!s.deed || !c.laws[k] || !o.laws[k] || a === b) return;
          (a ? here : there).push(s.deed);
        });
        if (here.length || there.length) over.push({ place: placeOf(w, o), here, there });
      }
    }
  }
  return {
    own: placeOf(w, c),
    over,
    odd: c.odd.map(o => o.say),
    kept: c.kept,
  };
}
