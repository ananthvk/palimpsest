// A town cut open from top to bottom, as somebody with a brush and a lot of time would find it. Every layer is a time that
// really passed: it begins where houses were built of something new or where the town had been wrecked, it is as thick as the
// people who lived in it made it, and what lies in it was made, lost or buried there then.
import { STUFF } from '../sim/building/stuff';
import { F, P, V } from '../sim/core';
import { I } from '../sim/relics';
import { TECHS, TK } from '../sim/tech';
import { BUILDINGS } from '../sim/town/buildings';
import type { City, World } from '../sim/types';

export type FindKind = 'ash' | 'bones' | 'tool' | 'altar' | 'walls' | 'work' | 'treasure' | 'grave';
export interface Find {
  kind: FindKind;
  y: number;
  /** What the label under it says. */ says: string;
}
export interface Layer {
  /** The town it belongs to. */ city: number;
  name: string;
  from: number;
  to: number;
  /** Key of the building material, or '' for earth that nobody lived on. */ stuff: string;
  /** The same in words. */ of: string;
  /** How thick, next to the others. */ thick: number;
  /** Share of the town that was wrecked at the end of it, and how. */ burnt: number;
  how: string;
  under: string[];
  finds: Find[];
}
/** What diggers look for first: things that do not rot. */
const LASTING = [
  'pottery',
  'bronze',
  'iron',
  'coinage',
  'steel',
  'gunpowder',
  'printing',
  'steam',
  'electric',
  'radio',
  'computers',
  'atom',
];
/** Only what goes deep into the ground, or is too heavy to carry off. */
const HEAVY = [
  'well',
  'cistern',
  'aqueduct',
  'granary',
  'silos',
  'wall',
  'foundry',
  'baths',
  'drains',
  'theatre',
  'arena',
  'bridge',
  'lighthouse',
  'harbour',
  'powerhouse',
];
const MOST = 9;
const SHORT = 18;
const pairs = (l: number[] = []) =>
  Array.from({ length: l.length / 2 }, (_, k) => [l[k * 2], l[k * 2 + 1]] as const);

function peopleIn(c: City, y: number): number {
  let n = 1;
  for (const [from, size] of c.rings ?? []) if (from <= y) n = size;
  return n;
}
/** The years where one layer stops and the next begins, with the wreck that made the line if there was one. */
function cuts(c: City, end: number): { y: number; share: number; how: string }[] {
  const all = [
    ...(c.scars ?? []).filter(s => s[1] > 0.3).map(([y, share, how]) => ({ y, share, how })),
    ...(c.built?.log ?? [])
      .filter((x, k, l) => k && x[2] !== l[k - 1][2])
      .map(([y]) => ({ y, share: 0, how: '' })),
  ].sort((a, b) => a.y - b.y || b.share - a.share);
  const out: typeof all = [];
  for (const x of all) {
    const before = out.length ? out[out.length - 1].y : c.founded;
    if (x.y - before < SHORT || end - x.y < SHORT) {
      // Two disasters in one lifetime leave one line of ash.
      if (out.length && x.share > out[out.length - 1].share && x.y - before < SHORT) {
        Object.assign(out[out.length - 1], { share: x.share, how: x.how });
      }
      continue;
    }
    out.push(x);
  }
  while (out.length > MOST - 1) out.splice(out.indexOf(out.reduce((a, b) => (b.share < a.share ? b : a))), 1);
  return out;
}
function findsOf(w: World, c: City): Find[] {
  const out: Find[] = [];
  const add = (kind: FindKind, y: number, says: string) => out.push({ kind, y, says });
  for (const [y, t] of pairs(c.annals?.tech)) {
    const q = TECHS[t];
    if (q && LASTING.some(k => TK[k] === t) && y > c.founded)
      {add('tool', y, `the first ${q.name.toLowerCase()} here`);}
  }
  let faith = 0;
  for (const [y, r] of pairs(c.annals?.rel)) {
    if (r && r !== faith && w.religions[r] && !w.religions[r].folk)
      {add('altar', y, `an altar of ${F(w.religions[r])}`);}
    faith = r;
  }
  for (const [from, to] of pairs(c.annals?.sick))
    {add('bones', from, `a pit with the dead of the plague of ${from === to ? from : `${from} to ${to}`}`);}
  for (const [k, y] of Object.entries(c.civic?.built ?? {})) {
    if (HEAVY.includes(k) && BUILDINGS[k]) add('walls', y, `what is left of ${BUILDINGS[k].name}`);
  }
  for (const q of c.wonders)
    {add('work', q.y, q.gone ? `the foundations of ${q.name}` : `the feet of ${q.name}, which still stands`);}
  for (const q of c.known) add('grave', q.y, `the grave of ${q.name}, ${q.what}`);
  for (const x of w.relics?.all ?? []) {
    if (!x.gone && x.keep.in === 'lost' && x.keep.id === c.cell)
      {add('treasure', x.y, `${I(x)}, which nobody up there knows about`);}
  }
  return out;
}
function townLayers(w: World, c: City): Layer[] {
  const end = c.dead || w.year;
  const edges = cuts(c, end);
  const finds = findsOf(w, c);
  const own = pairs(c.annals?.own);
  return [...edges, { y: end, share: 0, how: '' }].map((cut, k): Layer => {
    const from = k ? edges[k - 1].y : c.founded;
    const log = (c.built?.log ?? []).filter(x => x[0] <= from + 1);
    const stuff = (log[log.length - 1] ?? c.built?.log[0])?.[2] ?? 'wood';
    const inside = (y: number) => (y >= from || !k) && (y < cut.y || cut.y === end);
    const lords = new Set<number>();
    own.forEach(([y, p], n) => {
      if (p && y < cut.y && (own[n + 1]?.[0] ?? end) > from) lords.add(p);
    });
    let dirt = 0;
    for (let y = from; y < cut.y; y += 10) dirt += Math.sqrt(peopleIn(c, y));
    return {
      city: c.id,
      name: c.name,
      from,
      to: cut.y,
      stuff,
      of: STUFF[stuff]?.name ?? 'timber',
      thick: 3 + dirt * 0.35,
      burnt: cut.share,
      how: cut.how,
      under: [...lords].slice(-4).map(p => P(w.pol[p])),
      finds: finds.filter(f => inside(f.y)).sort((a, b) => a.y - b.y),
    };
  });
}
/** The answer to "what lies under this town", the newest layer first. */
export function digOf(w: World, id: number): Layer[] | null {
  let c: City | undefined = w.cities[id];
  if (!c || c.high) return null;
  const out: Layer[] = [];
  let above = 0;
  for (let deep = 0; c && deep < 5; deep++) {
    const gap = above ? above - c.dead : c.dead ? w.year - c.dead : 0;
    if (gap > 0) {
      out.push({
        city: c.id,
        name: V(c),
        from: c.dead,
        to: c.dead + gap,
        stuff: '',
        of: 'earth',
        thick: Math.min(9, 2 + gap * 0.02),
        burnt: 0,
        how: '',
        under: [],
        finds: [],
      });
    }
    out.push(...townLayers(w, c).reverse());
    above = c.founded;
    c = c.over ? w.cities[c.over] : undefined;
  }
  return out;
}
