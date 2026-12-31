// What the names on a page mean, and who says something else. Realms keep their names in the world, because they depend
// on when people met. The names of cities and peoples are worked out here when someone asks.
import { PHRASE } from '../sim/words/phrases';
import { eastOf } from '../sim/around';
import { C, V } from '../sim/core';
import { B } from '../sim/kinds';
import { cap, type Lang } from '../sim/language';
import { bend, compound, folkName, habit, say, type Idea } from '../sim/naming';
import { glossParts, type Called } from '../sim/names';
import { hash, hash01 } from '../sim/rng';
import type { Gov, World } from '../sim/types';

export interface NameLine {
  n: string;
  /** The peoples who say it. */ by: number[];
  means: string;
  why: string;
  y?: number;
  to?: number;
}
export interface NamesD {
  /** The bare name, and what it means. */ own: string;
  means: string;
  /** Its full style, as they say it themselves. */ formal?: string;
  title?: string;
  cul: number;
  also: NameLine[];
  dropped: NameLine[];
  agreed?: {
    n: string;
    by: number;
    y: number;
    why: string;
    past: { n: string; by: number; y: number; to: number }[];
  };
  former: { n: string; from: number; to: number }[];
}
const TITLE: Record<Gov, Idea> = {
  tribe: 'tribe',
  'city-state': 'city',
  chiefdom: 'chief',
  kingdom: 'king',
  empire: 'empire',
  republic: 'common',
  theocracy: 'holy',
  horde: 'rider',
  nation: 'common',
  union: 'union',
};
const TITLED: Partial<Record<Idea, string>> = {
  tribe: 'the clans of',
  city: 'the city of',
  chief: 'the chief’s land of',
  king: 'the king’s land of',
  empire: 'the great rule of',
  common: 'the common land of',
  holy: 'the holy land of',
  rider: 'the riders of',
  union: 'the joined lands of',
};
/** Peoples who use the very same word share a line. */
function gather(all: NameLine[]): NameLine[] {
  const out: NameLine[] = [];
  for (const a of all) {
    const same = out.find(o => o.n === a.n && o.means === a.means);
    if (same) same.by.push(...a.by);
    else out.push({ ...a, by: [...a.by] });
  }
  return out;
}
const line = (c: Called): NameLine => ({ n: c.n, by: [c.by], means: c.means, why: c.why, y: c.y, to: c.to });

export function realmNames(w: World, id: number): NamesD | null {
  const p = w.pol[id];
  const n = p?.names;
  if (!n) return null;
  const lang = w.cultures[p.cul].lang;
  const kind = TITLE[p.gov];
  const word = say(w.langs, lang, kind).toLowerCase();
  const first = habit(w.langs, lang).describeFirst;
  return {
    own: p.stem,
    means: n.means,
    formal: cap(first ? `${p.stem} ${word}` : `${word} ${p.stem}`),
    title: `${TITLED[kind]} ${p.stem}`,
    cul: p.cul,
    also: gather(n.called.filter(c => !c.to && c.n !== p.stem).map(line)),
    dropped: gather(n.called.filter(c => c.to).map(line)),
    agreed: n.agreed,
    former: n.styles.slice(0, -1).map((s, i) => ({ n: s.n, from: s.y, to: n.styles[i + 1].y })),
  };
}

/** Who lives next to a set of places, most often met first. */
function around(w: World, cells: Iterable<number>, not: number, most: number): number[] {
  const met = new Map<number, number>();
  for (const i of cells) {
    for (let d = 0; d < 8; d++) {
      const j = w.m.nb[i * 8 + d];
      const c = j >= 0 && w.m.land[j] ? w.cul[j] : 0;
      if (c && c !== not) met.set(c, (met.get(c) ?? 0) + 1);
    }
  }
  return [...met]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, most)
    .map(x => x[0]);
}

export function cityNames(w: World, id: number): NamesD | null {
  const t = w.cities[id];
  if (!t) return null;
  const L = w.langs;
  const here = w.cul[t.cell];
  const also: NameLine[] = [];
  const old = t.past[t.past.length - 1];
  for (const c of [w.cul[t.cell], w.cul2[t.cell]]) {
    if (old && c && !t.dead && w.cultures[c].lang !== t.lang && !also.length) {
      also.push({
        n: old.name,
        by: [c],
        means: 'Its old name',
        why: `who never took to the new one of year ${old.y}`,
      });
    }
  }
  const parts = glossParts(t);
  const partners = w.routes
    .filter(r => r.a === id || r.b === id)
    .map(r => w.cul[w.cities[r.a === id ? r.b : r.a].cell]);
  const speakers = [...new Set([...partners, ...around(w, [t.cell], here, 3)])];
  for (const c of speakers
    .filter(c => c && w.cultures[c].lang !== t.lang && !also.some(a => a.by[0] === c))
    .slice(0, 5)) {
    const lang = w.cultures[c].lang;
    const likes = habit(L, lang).taste;
    const translate = parts.length && likes.meaning * (0.5 + hash01(t.id, c, 81)) > likes.sound * 0.75;
    const n = translate
      ? compound(L, lang, say(L, lang, parts[0]!), say(L, lang, parts[1]!))
      : bend(L, lang, t.name);
    if (n === t.name) continue;
    also.push({
      n,
      by: [c],
      means: translate ? `“${t.gloss}” in their own words` : PHRASE.ownName,
      why: partners.includes(c) ? 'who trade there' : 'who live next to it',
    });
  }
  return {
    own: t.name,
    means: t.gloss ? `“${t.gloss}”` : '',
    cul: here,
    also: gather(also),
    dropped: [],
    former: t.past.map((q, i) => ({ n: q.name, from: i ? t.past[i - 1].y : t.founded, to: q.y })),
  };
}

const OF_THE_PLAIN: [Idea, string] = ['plain', 'People of the plain'];
const COUNTRY: Partial<Record<number, [Idea, string]>> = {
  [B.Tundra]: ['ice', 'Ice people'],
  [B.Taiga]: ['forest', 'Forest people'],
  [B.Forest]: ['forest', 'Forest people'],
  [B.Grass]: OF_THE_PLAIN,
  [B.Steppe]: OF_THE_PLAIN,
  [B.Savanna]: OF_THE_PLAIN,
  [B.Desert]: ['sand', 'Sand people'],
  [B.Jungle]: ['forest', 'Forest people'],
  [B.Mountain]: ['hill', 'Hill people'],
  [B.Marsh]: ['marsh', 'Marsh people'],
};
/** What a people is called by one of its neighbours. */
function nickname(w: World, id: number, by: number, L: Lang[]): NameLine {
  const cu = w.cultures[id];
  const lang = w.cultures[by].lang;
  const likes = habit(L, lang).taste;
  const m = w.m;
  const home = COUNTRY[m.biome[cu.home]];
  const dx = eastOf(m, cu.home, w.cultures[by].home);
  const dy = m.sy[cu.home] - m.sy[w.cultures[by].home];
  const flat = Math.abs(dx) > Math.abs(dy);
  const side: Idea = flat ? (dx > 0 ? 'sunrise' : 'sunset') : dy > 0 ? 'south' : 'north';
  const from = { sunrise: 'the sunrise', sunset: 'the sunset', south: 'the south', north: 'the north' }[
    side as 'south'
  ];
  const fight = w.wars.findLast(x => {
    const has = (s: number[], c: number) => s.some(q => w.pol[q].cul === c);
    return x && ((has(x.a, id) && has(x.d, by)) || (has(x.d, id) && has(x.a, by)));
  });
  const options: [number, NameLine][] = [
    [
      likes.sound * 0.9,
      { n: bend(L, lang, cu.name), by: [by], means: 'Their own name, as well as they can say it', why: '' },
    ],
    [
      likes.way,
      {
        n: folkName(L, lang, say(L, lang, side)),
        by: [by],
        means: `People of ${from}`,
        why: 'seen from where they live',
      },
    ],
  ];
  if (home) {
    options.push([
      likes.meaning,
      {
        n: folkName(L, lang, say(L, lang, home[0])),
        by: [by],
        means: home[1],
        why: 'after the country they come from',
      },
    ]);
  }
  if (fight) {
    options.push([
      likes.insult * 1.1,
      {
        n: folkName(L, lang, say(L, lang, 'mumbler')),
        by: [by],
        means: 'The mumblers',
        why: `an old joke, no kinder since the ${fight.name.replace(/^The /, '')}`,
      },
    ]);
  }
  return options
    .map(([s, o], k) => ({ o, s: s * (0.6 + hash01(hash(w.cfg.seed, 82), id * 8 + k, by)) }))
    .sort((a, b) => b.s - a.s)[0].o;
}
export function peopleNames(w: World, id: number): NamesD | null {
  const cu = w.cultures[id];
  if (!cu) return null;
  const mine: number[] = [];
  for (const i of w.m.landCells) if (w.cul[i] === id) mine.push(i);
  const also = around(w, mine, id, 5).map(by => nickname(w, id, by, w.langs));
  const town = w.cities.find(c => c && c.name === cu.name);
  return {
    own: cu.name,
    means: town
      ? `After ${V(town)}`
      : cu.parents[0]
        ? `A name they took when they stopped being ${C(w.cultures[cu.parents[0]])}`
        : '',
    cul: id,
    also: gather(also.filter(a => a.n !== cu.name)),
    dropped: [],
    former: [],
  };
}
