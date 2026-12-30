// What the pages of the world's art need: each piece with everything a painter must know to draw it, and what became of it.
import { C, P, V } from '../sim/core';
import { schoolOf, type Piece, type School } from '../sim/art';
import { BODIES, LINES, SPACES, type Manner } from '../sim/art/manner';
import { MEDIA, type Medium, type Surface } from '../sim/art/media';
import type { Script } from '../sim/letters';
import { read as readRunes, type Read, type SayingKey } from '../sim/relics/runes';
import { hash, hash01 } from '../sim/rng';
import { earthPlants, type Beast, type Plant } from '../sim/life';
import { metalName, metalOf } from '../sim/metals';
import type { World } from '../sim/types';
import { sitting } from './people';
import { idolAt, type Idol } from './sacred';
import { waysOf, type WaysD } from './ways';
import type { Sitting } from '../render/figure';

export interface Shown {
  id: number;
  surface: Surface;
  /** The colour of what it is made of. */ stuff: number;
  framed: boolean;
  manner: Manner;
  seed: number;
  topic: Piece['topic'];
  sitters: Sitting[];
  /** The colours of the realms in it. */ colors: number[];
  skin: number;
  biome: number;
  rough: number;
  wet: boolean;
  flatRoofs: boolean;
  tree?: Plant;
  plant?: Plant;
  beast?: Beast;
  idol?: Idol;
}
export interface PieceD {
  id: number;
  title: string;
  by: string;
  y: number;
  what: string;
  made: string;
  now: string;
  shows: string;
  school: SchoolD;
  fame: number;
  gone?: number;
  fate: [number, string][];
  /** The words cut into the foot of a statue. */ runes?: Read;
  script?: Script;
  /** What it says about whoever ordered it. */ note: string;
  shown: Shown;
}
export interface SchoolD {
  id: number;
  name: string;
  people: string;
  y: number;
  died?: number;
  manner: string;
  how: string;
  hues: number[];
  pieces: number;
}
export interface CardD {
  id: number;
  title: string;
  by: string;
  y: number;
  what: string;
  gone?: number;
  shown: Shown;
}
const plantsOf = (w: World) => w.m.nat?.plants ?? earthPlants();
export const mannerOf = (m: Manner) => `${LINES[m.line]}. ${BODIES[m.body]}. ${SPACES[m.space]}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

type Memo = Map<number, WaysD | null>;
const people = (w: World, id: number, memo: Memo) => {
  if (!memo.has(id)) memo.set(id, waysOf(w, id));
  return memo.get(id)!;
};
const sitter = (d: WaysD | null, seed: number, fem: boolean): Sitting[] => (d ? [sitting(d, seed, fem)] : []);

export function shownOf(w: World, x: Piece, memo: Memo = new Map()): Shown {
  const c = w.cities[x.made];
  const i = c.cell;
  const s = schoolOf(w, x.school);
  const m: Medium = MEDIA[x.medium];
  const cul = x.as?.cul ?? s.cul;
  const d = people(w, cul, memo);
  const o: Shown = {
    id: x.id,
    surface: m.surface,
    stuff: x.metal ? metalOf(w, x.metal).color : typeof m.stuff === 'number' ? m.stuff : 0xb8714a,
    framed: x.medium === 'panel',
    manner: s.manner,
    seed: x.seed + 1,
    topic: x.topic,
    sitters: [],
    colors: x.as?.colors ?? [],
    skin: d
      ? d.look.skin[Math.min(d.look.skin.length - 1, Math.floor(d.tone * d.look.skin.length))]
      : 0xb67a50,
    biome: w.m.biome[i],
    rough: w.m.rough[i],
    wet: !!w.m.coast[i],
    flatRoofs: w.m.moist[i] < 0.35,
    tree: plantsOf(w).find(p => p.biomes.includes(w.m.biome[i]) && ['tree', 'fir', 'palm'].includes(p.form)),
  };
  const fem = x.as?.fem ?? hash01(x.seed, x.id, 3) < 0.5;
  if (x.topic === 'ruler') o.sitters = sitter(d, x.seed, fem);
  if (x.topic === 'people') {
    const n = 1 + (hash(x.seed, x.id, 9) % 3);
    for (let k = 0; k < n; k++) o.sitters.push(...sitter(d, x.seed + k * 97, k % 2 ? !fem : fem));
  }
  if (x.topic === 'plague' || x.topic === 'land') o.sitters = sitter(d, x.seed, fem);
  if (x.topic === 'battle') {
    o.sitters = [
      ...sitter(d, x.seed, false),
      ...sitter(people(w, x.as?.foe ?? cul, memo), x.seed + 5, false),
    ];
  }
  if (x.topic === 'god' && w.religions[x.of]) o.idol = idolAt(w, w.religions[x.of], i, c.name, x.y);
  if (x.topic === 'beast') o.beast = w.m.nat?.beasts.find(b => b.id === x.of);
  if (x.topic === 'plant') o.plant = plantsOf(w).find(p => p.id === x.of);
  return o;
}
function showing(w: World, x: Piece): string {
  if (x.topic === 'ruler') return `It shows the ruler of ${P(w.pol[x.of])} in the year ${x.y}`;
  if (x.topic === 'god') {
    const r = w.religions[x.of];
    return `It shows what the faithful of [[r${r.id}|${r.name}]] pray to, as people here see it`;
  }
  if (x.topic === 'battle') {
    const q = w.wars[x.of];
    return q ? `It shows ${q.name}, which ended in ${q.to}. The painter was not there` : 'It shows a war';
  }
  if (x.topic === 'plant') {
    return `It shows [[e${x.of}|${plantsOf(w).find(p => p.id === x.of)?.name ?? 'a plant'}]], which grows outside the door`;
  }
  if (x.topic === 'beast') return 'It shows an animal of the country, seen from a safe distance';
  if (x.topic === 'plague') return 'It was made in a year of sickness';
  if (x.topic === 'town') return `It shows ${V(w.cities[x.of])} as it was in ${x.y}, on a good day`;
  if (x.topic === 'pattern') return 'It shows nothing, and does it very exactly';
  if (x.topic === 'land') return 'It shows the country around the town';
  return 'It shows people nobody would remember otherwise';
}
export function schoolD(w: World, s: School): SchoolD {
  const from = s.from ? schoolOf(w, s.from) : null;
  return {
    id: s.id,
    name: s.name,
    people: C(w.cultures[s.cul]),
    y: s.y,
    died: s.died,
    manner: `${cap(LINES[s.manner.line])}. ${cap(BODIES[s.manner.body])}. The subject is set ${SPACES[s.manner.space]}`,
    how: from
      ? `${s.master} of ${V(w.cities[s.city])} broke with ${from.name}, being tired of ${s.over}`
      : `It began in ${V(w.cities[s.city])}, with ${s.master} and whatever colours the country had`,
    hues: s.manner.hues,
    pieces: s.pieces,
  };
}
const phrase = (w: World, x: Piece) => {
  const m = MEDIA[x.medium];
  return x.metal ? `a statue cast in ${metalName(w, x.metal)}` : m.name;
};
const card = (w: World, x: Piece, memo: Memo): CardD => ({
  id: x.id,
  title: x.title,
  by: x.by,
  y: x.y,
  what: cap(phrase(w, x)),
  gone: x.gone,
  shown: shownOf(w, x, memo),
});
const FOOT: Partial<Record<Piece['topic'], SayingKey>> = {
  ruler: 'stands',
  god: 'watch',
  people: 'folk',
  beast: 'tame',
};
/** The line on the foot of a statue, in the language and letters of those who made it. */
function foot(w: World, x: Piece): Pick<PieceD, 'runes' | 'script'> {
  const key = FOOT[x.topic];
  const c = w.cultures[schoolOf(w, x.school).cul];
  if (!key || !c?.scr || MEDIA[x.medium].surface !== 'statue') return {};
  const owner = x.topic === 'ruler' ? x.title.split(',')[0].split(' at ')[0] : undefined;
  return {
    runes: readRunes(w, c.lang, { key, maker: x.by, place: w.cities[x.made].name, owner }),
    script: c.scr,
  };
}
export function piecePage(w: World, id: number): PieceD | null {
  const x = w.canon?.pieces.find(q => q.id === id);
  if (!x) return null;
  const now = w.cities[x.city];
  return {
    id,
    title: x.title,
    by: x.by,
    y: x.y,
    what: cap(phrase(w, x)),
    made: V(w.cities[x.made]),
    now: V(now),
    shows: showing(w, x),
    school: schoolD(w, schoolOf(w, x.school)),
    fame: x.fame,
    gone: x.gone,
    fate: x.fate,
    note: x.city !== x.made && !x.gone ? `${w.cities[x.made].name} would like it back` : '',
    ...foot(w, x),
    shown: shownOf(w, x),
  };
}
export interface GalleryD {
  best: CardD[];
  lost: CardD[];
  schools: SchoolD[];
  made: number;
}
const SHELF = 24;
/** The best of each kind, so that one fashion does not fill the whole wall. */
function varied(all: Piece[]) {
  const n = new Map<string, number>();
  const more = (k: string) => {
    const v = (n.get(k) ?? 0) + 1;
    n.set(k, v);
    return v;
  };
  return all.filter(x => more(x.medium) <= 4 && more(`${x.topic}${x.of}`) <= 3).slice(0, SHELF);
}
export function gallery(w: World): GalleryD | null {
  const K = w.canon;
  if (!K) return null;
  const memo: Memo = new Map();
  const by = [...K.pieces].sort((a, b) => b.fame - a.fame || a.id - b.id);
  return {
    best: varied(by.filter(x => !x.gone)).map(x => card(w, x, memo)),
    lost: by
      .filter(x => x.gone)
      .slice(0, 8)
      .map(x => card(w, x, memo)),
    schools: K.schools
      .filter(s => !s.died)
      .sort((a, b) => b.pieces - a.pieces)
      .slice(0, 12)
      .map(s => schoolD(w, s)),
    made: K.n,
  };
}
/** A handful of pieces for one page: a city, a people, or the ruler of a realm in some year. */
const few = (w: World, ok: (x: Piece) => boolean, n: number) => {
  const memo: Memo = new Map();
  return (w.canon?.pieces ?? [])
    .filter(ok)
    .sort((a, b) => +!!a.gone - +!!b.gone || b.fame - a.fame)
    .slice(0, n)
    .map(x => card(w, x, memo));
};
export const cityArt = (w: World, id: number) => few(w, x => x.city === id && !x.gone, 6);
export const peopleArt = (w: World, id: number) => {
  const s = w.cultures[id]?.school;
  return s ? { school: schoolD(w, schoolOf(w, s)), pieces: few(w, x => x.school === s, 4) } : null;
};
export const rulerArt = (w: World, id: number) =>
  few(w, x => x.topic === 'ruler' && x.of * 4096 + (x.as?.nth ?? 0) === id, 4);

/** The best statues of a town, which stand where everybody can see them. */
export function outdoors(w: World, id: number) {
  const memo: Memo = new Map();
  return (w.canon?.pieces ?? [])
    .filter(x => x.city === id && !x.gone && MEDIA[x.medium].surface === 'statue' && x.medium !== 'clay')
    .sort((a, b) => b.fame - a.fame)
    .slice(0, 4)
    .map(x => ({ y: x.fate.length ? x.fate[x.fate.length - 1][0] : x.y, shown: shownOf(w, x, memo) }));
}
