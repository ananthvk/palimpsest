// How a people joins the stars. Bright stars that rise over its own land are linked to their near neighbours, so that no
// line crosses another, and each group is named after something this people really has: a beast of its country, a tool it
// can make, its god, a dead ruler, a burnt town. Daughters keep their mother's figures and slowly change them.
import { dcos } from './dmath';
import { cap, word } from './language';
import { hash, pick, rint, rnd, chance, type HasRng } from './rng';
import { alongPath, cross, decOf, dot, gap, heavensOf, latOf, sunAt, type Heavens, type Star } from './sky';
import { earthBeasts } from './life';
import { TECHS, has } from './tech';
import type { Culture, World } from './types';

export const FIGURES = {
  /** How many a people starts with, and where it stops. */ first: 8,
  most: 14,
  /** Only stars that climb this high above the horizon are worth a story, in degrees. */ height: 10,
  /** Longest step between two joined stars, in degrees. */ reach: 15,
  /** Faintest star that is used. */ faint: 3.75,
};
export type FigKind = 'beast' | 'thing' | 'craft' | 'god' | 'ruler' | 'town' | 'monster' | 'sight';
export interface Fig {
  /** Pairs of stars that are joined. */ s: number[];
  k: FigKind;
  /** What it is, in our words. */ g: string;
  /** Root of its name in the language, and of its tale. Kin share it, so kin have kindred names. */ root: number;
  tale: string;
  /** Since when, and for a figure from history, after what. */ y: number;
  why?: string;
  /** The people it came from, when it was borrowed. */ of?: number;
}
/** What a people knows of its sky. */
export interface Lore {
  figs: Fig[];
  /** From 0, nothing written down, to 6, telescopes on mountains. See heavens.ts. */ know: number;
  /** What this people calls the pale band. */ band: [string, string];
  /** Year it first foretold an eclipse, and year it moved the sun to the middle. */ told?: number;
  sun?: number;
}

// ---- drawing
const cosDeg = (d: number) => dcos((d * 3.141592653589793) / 180);
const side = (a: number[], b: number[], c: number[]) =>
  (a[1] * b[2] - a[2] * b[1]) * c[0] +
  (a[2] * b[0] - a[0] * b[2]) * c[1] +
  (a[0] * b[1] - a[1] * b[0]) * c[2];
function crosses(h: Heavens, a: number, b: number, c: number, d: number): boolean {
  if (a === c || a === d || b === c || b === d) return false;
  const [p, q, r, s] = [h.stars[a].v, h.stars[b].v, h.stars[c].v, h.stars[d].v];
  if (dot(p, r) < 0.7) return false;
  return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0;
}
/** Cosine of the angle at star `m` between two lines. */
function bend(h: Heavens, m: number, a: number, b: number): number {
  const n1 = cross(h.stars[m].v, h.stars[a].v);
  const n2 = cross(h.stars[m].v, h.stars[b].v);
  return dot(n1, n2) / Math.sqrt(dot(n1, n1) * dot(n2, n2) + 1e-12);
}
/** Would a line pass right through a star that belongs to no part of it? */
function brushes(h: Heavens, a: number, b: number, used: Set<number>): boolean {
  const n = cross(h.stars[a].v, h.stars[b].v);
  const l = Math.sqrt(dot(n, n)) || 1;
  const long = dot(h.stars[a].v, h.stars[b].v);
  for (const q of used) {
    if (q === a || q === b) continue;
    const v = h.stars[q].v;
    const off = dot(n, v) / l;
    if (off < 0.016 && off > -0.016 && dot(v, h.stars[a].v) > long && dot(v, h.stars[b].v) > long) {
      return true;
    }
  }
  return false;
}
/** How a people likes its figures: long lines, closed shapes, or branching ones. */
type Hand = 0 | 1 | 2;
const handOf = (root: number) => (hash(root, 31) % 3) as Hand;

export function visible(h: Heavens, lat: number): number[] {
  const o: number[] = [];
  h.stars.forEach((s, i) => {
    const d = lat - decOf(s.v);
    if (90 - (d < 0 ? -d : d) > FIGURES.height && s.mag < FIGURES.faint) o.push(i);
  });
  return o;
}
/** Joins free stars around a bright one into a figure, or gives null when the place will not make one. */
function draw(
  h: Heavens,
  g: HasRng,
  start: number,
  free: number[],
  lines: number[],
  hand: Hand,
): number[] | null {
  const S: Star[] = h.stars;
  const inFig = [start];
  const mine: number[] = [];
  const want = 4 + rint(g, 5);
  const taken = new Set<number>();
  for (let i = 0; i < lines.length; i++) taken.add(lines[i]);
  const ways = new Map<number, number[]>([[start, []]]);
  const far = cosDeg(FIGURES.reach);
  const rim = cosDeg(FIGURES.reach * 2.1);
  const clear = (a: number, b: number) => {
    for (const l of [mine, lines]) {
      for (let i = 0; i < l.length; i += 2) if (crosses(h, a, b, l[i], l[i + 1])) return false;
    }
    return !brushes(h, a, b, taken) && !brushes(h, a, b, new Set(inFig));
  };
  while (inFig.length < want) {
    let best: [number, number] | null = null;
    let low = 1e9;
    for (const a of inFig) {
      const w = ways.get(a)!;
      if (w.length >= (hand === 2 ? 4 : 3)) continue;
      for (const b of free) {
        if (ways.has(b) || taken.has(b)) continue;
        const c = dot(S[a].v, S[b].v);
        if (c < far || c > 0.99985 || dot(S[start].v, S[b].v) < rim) continue;
        // Nearer and brighter is better. Long lines like to go on in the same direction.
        let cost = Math.sqrt(2 - 2 * c) * (0.75 + 0.16 * Math.max(0, S[b].mag)) * (0.88 + 0.24 * rnd(g));
        if (w.length) {
          const turn = Math.max(...w.map(q => bend(h, a, q, b)));
          if (turn > 0.86) continue;
          cost *= hand === 2 ? 1 : w.length > 1 ? 1.7 : 1.15 + turn * 0.5;
        }
        if (cost < low && clear(a, b)) {
          low = cost;
          best = [a, b];
        }
      }
    }
    if (!best) break;
    const [a, b] = best;
    mine.push(a, b);
    inFig.push(b);
    ways.get(a)!.push(b);
    ways.set(b, [a]);
  }
  if (inFig.length < 4) return null;
  close(h, inFig, mine, ways, hand, clear);
  return mine;
}
/** Shuts a figure into a ring where two loose ends nearly meet. */
function close(
  h: Heavens,
  inFig: number[],
  mine: number[],
  ways: Map<number, number[]>,
  hand: Hand,
  clear: (a: number, b: number) => boolean,
) {
  const reach = cosDeg(hand === 1 ? FIGURES.reach * 1.1 : FIGURES.reach * 0.7);
  let best: [number, number] | null = null;
  let top = reach;
  for (const a of inFig) {
    for (const b of inFig) {
      if (a >= b || ways.get(a)!.includes(b)) continue;
      const c = dot(h.stars[a].v, h.stars[b].v);
      if (c <= top || ways.get(a)!.some(q => ways.get(b)!.includes(q) && hand !== 1)) continue;
      if (
        [...ways.get(a)!].some(q => bend(h, a, q, b) > 0.8) ||
        [...ways.get(b)!].some(q => bend(h, b, q, a) > 0.8)
      ) {
        continue;
      }
      if (clear(a, b)) {
        top = c;
        best = [a, b];
      }
    }
  }
  if (best) mine.push(...best);
}
/** Draws one more figure among the stars this people still has free. */
function newShape(w: World, c: Culture, figs: Fig[], g: HasRng, root: number): number[] | null {
  const h = heavensOf(w.cfg);
  const lines = figs.flatMap(f => f.s);
  const taken = new Set(lines);
  const free = visible(h, latOf(w.m, c.home)).filter(i => !taken.has(i));
  // A people looks at the brightest star it has no story for. Now and then someone looks elsewhere.
  const order = free
    .map(i => ({ i, s: h.stars[i].mag + rnd(g) * 1.6 }))
    .sort((a, b) => a.s - b.s)
    .slice(0, 9);
  for (const { i } of order) {
    const s = draw(h, g, i, free, lines, handOf(root));
    if (s) return s;
  }
  return null;
}

// ---- naming
/** What a beast in the sky is known for, and why it is up there. */
const BEAST_TALES: [string, string][] = [
  ['Limping @', 'It was wounded in the first hunt, and has crossed the night slowly ever since'],
  ['Thirsty @', 'It goes down to the pale band to drink every night, and has not emptied it yet'],
  ['Patient @', 'It is waiting for something below the horizon. Nobody has ever seen what'],
  ['Borrowed @', 'It was lent to the night in a hard winter. The night has not given it back'],
  ['@ That Ran Away', 'It broke its rope when the world was new. The last stars of the figure are the rope'],
  [
    'Sleeping @',
    'It lay down after making the hills with its feet. On the day it wakes there will be new ones',
  ],
  ['@ Without a Shadow', 'It sold its shadow for a place where no hunter could follow'],
  ['Hungry @', 'It eats the moon a little at a time, is ashamed, and gives it back'],
  ['Two @s', 'They quarrelled over one field. The night was given to both, on condition that they share it'],
  ['Laughing @', 'It heard the joke that made the world, and nobody else has been told it'],
  [
    '@ That Fell Upwards',
    'It slipped at the edge of the world, in the one place where that is the wrong way',
  ],
  ['Old @', 'All the others are its grandchildren. It is not impressed by them'],
  ['Drowned @', 'It crossed the flood carrying everyone else, and only its own feet got wet too long'],
  ['Unlucky @', 'Whoever is born under it is given two names, so that trouble may pick the wrong one'],
  ['@ With One Eye', 'The brightest star is the eye that is left. It lost the other in a bet with the sun'],
  ['Singing @', 'On cold nights the very old say they can hear it. The very young say so too'],
  ['Last @', 'When all the others came down to the ground, it stayed to put out the fire'],
  ['Stolen @', 'Two villages both say that it was theirs'],
  ['@ at the Door', 'It asks to be let in at the end of every summer, and it is never let in'],
  ['Grey @', 'It walked through the ashes of the first fire, and never washed'],
];
/** Everyday things, for the places where they are everyday. An empty list of lands means anywhere. */
const THINGS: { g: string; tale: string; at?: ('cold' | 'dry' | 'coast' | 'wood' | 'river')[] }[] = [
  {
    g: 'the First Fire',
    tale: 'The ancestors left it burning when they climbed down, so as to find the way back',
  },
  { g: 'the Broken Basket', tale: 'All the other stars fell out of it' },
  { g: "Grandmother's Needle", tale: 'She sews the day to the night with it. The stitches show at sunset' },
  { g: 'the Open Door', tale: 'The dead go out by it. It is polite not to point' },
  {
    g: 'the Lost Sandal',
    tale: 'Someone was in a hurry to leave the sky. The other sandal has never been found',
  },
  {
    g: 'the Long Argument',
    tale: 'Two families sit across from each other, and it is still about the same field',
  },
  {
    g: 'the Tent Pole',
    tale: 'It holds the night up in the middle. Children are told not to lean on things',
  },
  { g: 'the Digging Stick', tale: 'The valleys were made with it, in one afternoon, for exercise' },
  { g: 'the Seven Guests', tale: 'They came for one meal, and are still at the table' },
  { g: 'the Snow Shoe', tale: 'The winter walks on it, and so it leaves no other tracks', at: ['cold'] },
  { g: 'the Sledge', tale: 'It brings the dark in autumn and takes it away in spring, empty', at: ['cold'] },
  {
    g: 'the Last Well',
    tale: 'Whoever sees it upside down is not to be trusted with the water',
    at: ['dry'],
  },
  { g: 'the Water Skin', tale: 'It leaks. The pale band is what has leaked', at: ['dry'] },
  {
    g: 'the Torn Net',
    tale: 'The big fish went through the hole. The hole is where the moon passes',
    at: ['coast'],
  },
  { g: 'the Drying Rack', tale: 'The sea hangs its dead here to dry', at: ['coast'] },
  { g: 'the Hollow Tree', tale: 'The night birds live in it and come out one by one', at: ['wood'] },
  { g: 'the Trap', tale: 'It has caught the same star for as long as anyone remembers', at: ['wood'] },
  { g: 'the Ford', tale: 'The moon crosses the pale band here, where it is shallow', at: ['river'] },
  {
    g: 'the Bent Reed',
    tale: 'It bowed to the flood and is still there, unlike the one that did not',
    at: ['river'],
  },
];
/** Tools become figures only among people who have the tool. */
const CRAFTS: Record<string, [string, string]> = {
  farming: ['the Bent Sower', 'Nobody has told this one that the field is finished'],
  pottery: ['the Cracked Jar', 'It was made too quickly. Potters show it to their pupils'],
  herding: ['the Gate Left Open', 'Someone will hear about it in the morning'],
  boats: ['the Upturned Boat', 'It is raining on the other side of the sky'],
  irrigation: ['the Ditch Keeper', 'He counts the turns of water, and his own field is always last'],
  bronze: ['the Hot Mould', 'Something is being cast in it. It has not cooled yet'],
  writing: ['the Unfinished Letter', 'The gods began it and were interrupted'],
  wheel: ['the Broken Cart', 'The load is long gone. The driver is still looking for a wheel'],
  riding: ['the Empty Saddle', 'The rider got down to look at the world, and stayed'],
  sailing: ['the Steering Oar', 'The whole sky is turned with it, a little at a time'],
  masonry: ['the Crooked Tower', 'It was to reach the sky, and it did'],
  iron: ['the Cooling Hammer', 'The red star beside it is the last spark'],
  plough: ['the Straight Furrow', 'It is the only one anyone has seen'],
  coinage: ['the Bitten Coin', 'It was tested once, and it is good'],
  law: ["the Judge's Stool", 'It is empty, which is why the world is as it is'],
  philosophy: ['the Raised Finger', 'There is about to be a question'],
  roads: ['the Milestone', 'It has a number on it. The road has not got there yet'],
  math: ['the Knotted Cord', 'Every corner of the sky was measured with it, and one knot is wrong'],
  steel: ['the Quenched Blade', 'The pale band is the steam'],
  castles: ['the Lowered Bridge', 'It is let down for one hour before dawn'],
  universities: ['the Sleeping Student', 'He was told to watch the others'],
  gunpowder: ['the Short Fuse', 'Astronomers stand well back from it'],
  printing: ['the Upside Down Page', 'It will read correctly once the night has been turned over'],
  steam: ['the Boiling Kettle', 'It has been about to whistle for a long time'],
  sight: ['the Third Eye', 'It is looking at whoever is looking at it'],
};
const GOD_TALES: [string, string][] = [
  ["@'s Open Hand", '@ counts the living with it before dawn'],
  ["@'s Lamp", '@ lights it to see who is still awake, and why'],
  ["@'s Ear", 'Things said under it are heard. People lower their voices, or raise them'],
  ["@'s Threshold", 'No one has been asked in yet'],
  ["@'s Folded Cloak", 'On the last night @ will put it on, and it will be time to go'],
];
function landOf(w: World, i: number): Set<string> {
  const m = w.m;
  const o = new Set<string>();
  if (m.temp[i] < 0.32) o.add('cold');
  if (m.moist[i] < 0.3) o.add('dry');
  if (m.coast[i]) o.add('coast');
  if (m.flux[i] > 14) o.add('river');
  if (!o.size || m.moist[i] > 0.55) o.add('wood');
  return o;
}
type Subject = Pick<Fig, 'k' | 'g' | 'tale' | 'why'>;
const title = (s: string) => s.replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
/** Something from this people's own country and life that is not in its sky yet. */
function subject(w: World, c: Culture, g: HasRng, had: Set<string>): Subject {
  const i = c.home;
  const land = landOf(w, i);
  const options: (() => Subject | null)[] = [];
  const beasts = (w.m.nat?.beasts ?? earthBeasts()).filter(
    x =>
      !x.died &&
      !x.monster &&
      x.folk === undefined &&
      (x.biomes.includes(w.m.biome[i]) || (x.sea && land.has('coast'))),
  );
  const beast = () => {
    if (!beasts.length) return null;
    const b = pick(g, beasts);
    const [n, tale] = pick(g, BEAST_TALES);
    if (n.includes('@s') && /(s|x|f|sh|deer|sheep|herring|seal)$/i.test(b.name)) return null;
    return { k: 'beast' as const, g: `the ${n.replace('@', title(b.name))}`, tale };
  };
  const thing = () => {
    const a = THINGS.filter(t => !t.at || t.at.some(q => land.has(q)));
    const t = pick(g, a);
    return { k: 'thing' as const, g: t.g, tale: t.tale };
  };
  const craft = () => {
    const a = TECHS.filter(t => !t.off && CRAFTS[t.key] && has(w.k0[i], w.k1[i], t.id));
    if (!a.length) return null;
    const [n, tale] = CRAFTS[pick(g, a).key];
    return { k: 'craft' as const, g: n, tale };
  };
  const god = () => {
    const r = w.religions[w.rel[i]];
    if (!r?.god) return null;
    const [n, tale] = pick(g, GOD_TALES);
    return { k: 'god' as const, g: n.replace('@', r.god), tale: tale.replace(/@/g, r.god) };
  };
  options.push(beast, beast, beast, beast, thing, thing, thing, craft, craft, god);
  const live = (w.lairs ?? []).filter(q => !q.gone || w.year - q.gone < 300);
  if (live.length) {
    options.push(() => {
      const q = pick(g, live);
      return {
        k: 'monster' as const,
        g: `${q.name.replace(/ the .*/, '')} in Chains`,
        tale: 'The figure is a warning, a promise or a wish. It depends on how near one lives',
      };
    });
  }
  for (let t = 0; t < 40; t++) {
    const s = pick(g, options)();
    if (s && !clash(s.g, had) && !had.has(s.tale)) return s;
  }
  return { k: 'thing', g: 'the Figure Nobody Agrees On', tale: 'Every village sees something else in it' };
}
/** The word that carries a name. A sky does not need two herons. */
const core = (s: string) => {
  const a = s
    .replace(/^the /, '')
    .split(' ')
    .filter(
      x => !/^(That|Ran|Away|Without|Shadow|Fell|Upwards|With|One|Eye|at|a|Door|the|Two|Of|of)$/.test(x),
    );
  return a[a.length - 1] ?? s;
};
const clash = (s: string, had: Set<string>) => had.has(s) || had.has(core(s));
/** Everything already said about a sky: names, the words in them, and tales. */
const names = (figs: Fig[]) => new Set(figs.flatMap(f => [f.g, core(f.g), f.tale]));

/** Adds a figure to a sky, about a given thing or about something from daily life. */
export function addFigure(w: World, c: Culture, g: HasRng, about?: Subject): Fig | null {
  const l = c.stars;
  if (!l || l.figs.length >= FIGURES.most) return null;
  const used = new Set(l.figs.map(f => nativeName(w, c, f.root)));
  let root = rint(g, 2 ** 31);
  for (let i = 0; i < 6 && used.has(nativeName(w, c, root)); i++) root = rint(g, 2 ** 31);
  const s = newShape(w, c, l.figs, g, c.id);
  if (!s) return null;
  const f: Fig = { s, ...(about ?? subject(w, c, g, names(l.figs))), root, y: w.year };
  l.figs.push(f);
  return f;
}
const BANDS: [string, string, string?][] = [
  ['the Spilled Flour', 'Someone was careless at the first baking'],
  ['the Long Herd', 'It is the dust of all the animals that have died, still walking'],
  ['the Night River', 'The dead cross it, and the good ones know where'],
  ['the Seam', 'The two halves of the sky were sewn together here, in a hurry'],
  ['the Smoke of Many Hearths', 'Every star in it is a house where they are eating late'],
  ['the Old Road', 'The first people walked in on it. Their feet wore it pale'],
  ['the Salt Road', 'A sack had a hole in it, and nobody looked back'],
  ['the Backbone', 'The night is an animal, and one sleeps on its belly'],
  ['the Frost', 'It is cold up there, and nobody sweeps'],
];
/** The first sky of a people that has no mother people to learn from. */
export function firstLore(w: World, c: Culture, g: HasRng) {
  const [n, tale] = pick(g, BANDS);
  c.stars = { figs: [], know: 0, band: [n, tale] };
  const want = FIGURES.first + rint(g, 3);
  for (let k = 0; k < want; k++) addFigure(w, c, g);
}
/** A daughter keeps most of what her mother pointed at. She forgets some, and sees something else in some. */
export function inheritLore(w: World, c: Culture, from: Culture[], g: HasRng) {
  const h = heavensOf(w.cfg);
  const see = new Set(visible(h, latOf(w.m, c.home)));
  const figs: Fig[] = [];
  const all = from.flatMap((p, i) => (p.stars?.figs ?? []).map(f => ({ f, p, i })));
  // With two parents their skies are laid over each other, and the first claim to a star wins.
  if (from.length > 1) all.sort((a, b) => hash(a.f.root, c.id) - hash(b.f.root, c.id));
  for (const { f, p } of all) {
    if (figs.length >= FIGURES.first + 2 && !chance(g, 0.5)) continue;
    if (chance(g, 0.14) || !f.s.every(s => see.has(s)) || !fits(h, f.s, figs)) continue;
    const same = names(figs);
    if (clash(f.g, same)) continue;
    const { why, ...rest } = f;
    void why;
    if (chance(g, 0.2)) {
      figs.push({ ...f, ...subject(w, c, g, same), y: w.year, why: undefined, of: undefined });
    } else {
      figs.push({ ...(f.why ? f : rest), of: f.of ?? (from.length > 1 && p !== from[0] ? p.id : undefined) });
    }
  }
  const p = from[0]?.stars;
  c.stars = {
    figs: figs.slice(0, FIGURES.most),
    know: (p?.know ?? 0) * 0.8,
    band: p && chance(g, 0.75) ? [...p.band] : ([...pick(g, BANDS)] as unknown as [string, string]),
  };
  while (c.stars.figs.length < FIGURES.first && addFigure(w, c, g));
}
/** Can these lines be laid over a sky without crossing or sharing anything? */
function fits(h: Heavens, s: number[], figs: Fig[]): boolean {
  const taken = new Set(figs.flatMap(f => f.s));
  if (s.some(x => taken.has(x))) return false;
  for (const f of figs) {
    for (let i = 0; i < f.s.length; i += 2) {
      for (let k = 0; k < s.length; k += 2) if (crosses(h, f.s[i], f.s[i + 1], s[k], s[k + 1])) return false;
    }
  }
  return true;
}
/** Neighbours who trade also trade stories. */
export function borrowFigure(w: World, c: Culture, from: Culture, g: HasRng): Fig | null {
  const l = c.stars;
  if (!l || !from.stars || l.figs.length >= FIGURES.most) return null;
  const h = heavensOf(w.cfg);
  const see = new Set(visible(h, latOf(w.m, c.home)));
  const a = from.stars.figs.filter(
    f => !clash(f.g, names(l.figs)) && f.s.every(s => see.has(s)) && fits(h, f.s, l.figs),
  );
  if (!a.length) return null;
  const f = pick(g, a);
  const n: Fig = { ...f, y: w.year, of: from.id };
  l.figs.push(n);
  return n;
}

// ---- reading
export interface Figure {
  id: number;
  /** In the people's own language, and in ours. */ name: string;
  gloss: string;
  kind: FigKind;
  tale: string;
  why: string;
  lines: [number, number][];
  since: number;
  of: number;
  /** Where the sun passes it, in turns along its path, or -1 when the sun never does. */ sun: number;
}
export const nativeName = (w: World, c: Culture, root: number, syl = 2) =>
  cap(word(w.langs, c.lang, 7000 + (root % 90000), syl));
/** The figures a people sees, in the order it learned to see them. Other systems may use this freely. */
export function figuresOf(w: World, c: Culture): Figure[] {
  const h = heavensOf(w.cfg);
  return (c.stars?.figs ?? []).map((f, id) => ({
    id,
    name: nativeName(w, c, f.root),
    gloss: f.g,
    kind: f.k,
    tale: f.tale,
    why: f.why ?? '',
    lines: pairs(f.s),
    since: f.y,
    of: f.of ?? 0,
    sun: sunIn(h, f.s),
  }));
}
const pairs = (s: number[]) => {
  const o: [number, number][] = [];
  for (let i = 0; i < s.length; i += 2) o.push([s[i], s[i + 1]]);
  return o;
};
/** Where along its path the sun meets a figure. */
function sunIn(h: Heavens, s: number[]): number {
  let best = -1;
  let low = 14;
  for (const i of new Set(s)) {
    const [along, above] = alongPath(h, h.stars[i].v);
    const off = above < 0 ? -above : above;
    if (off < low) {
      low = off;
      best = along;
    }
  }
  return best;
}
/** The figure the sun stands in, or the nearest one on its path, at a moment such as 412.5. */
export function signAt(w: World, c: Culture, t: number): Figure | null {
  const at = sunAt(t);
  let best: Figure | null = null;
  for (const f of figuresOf(w, c)) {
    if (f.sun >= 0 && (!best || Math.abs(gap(f.sun, at)) < Math.abs(gap(best.sun, at)))) best = f;
  }
  return best;
}
/** The sign a person was born under. The day is not recorded anywhere, so it is drawn once from who they are. */
export const signOf = (w: World, c: Culture, who: { name: string; born: number }) => {
  let k = who.born;
  for (let i = 0; i < Math.min(4, who.name.length); i++) k = hash(k, who.name.charCodeAt(i));
  return signAt(w, c, who.born + (k % 1000) / 1000);
};
/** When in the year a figure stands highest at midnight, as a share of the year. */
export function highAt(h: Heavens, lines: [number, number][]): number {
  const v = [0, 0, 0];
  for (const l of lines) for (const i of l) for (let q = 0; q < 3; q++) v[q] += h.stars[i].v[q];
  const [along] = alongPath(h, v as [number, number, number]);
  return (along + 0.5 - 0.75 + 2) % 1;
}
