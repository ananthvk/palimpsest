// The holy things of a faith: its sign, the figures of its god, and its book. The sign is an old picture turned round a
// centre. The figures are made by people who never saw the god, out of whatever is lying about, with the parts of
// whatever animals live nearby. The book says what the faith really teaches, once there are letters to write it in.
import { F, V, know } from '../sim/core';
import { AUTHORITIES, type AuthKey } from '../sim/divine/authority';
import { B } from '../sim/kinds';
import { CONCEPTS, cap, word, type Concept } from '../sim/language';
import { hash } from '../sim/rng';
import { TEACHINGS } from '../sim/teachings';
import { TK } from '../sim/tech';
import type { Religion, World } from '../sim/types';
import { PICTURES, SHOWS, type Pt } from './script/pictures';
import { mythFor } from './myth/tell';
import { beastsOf, plantsOf } from './view';

export interface Idol {
  at: string;
  y: number;
  of: string;
  color: number;
  /** What it is put together from. */ horn: string;
  wings: number;
  eyes: number;
  ears: number;
  snout: number;
  arms: number;
  tall: number;
  fish: boolean;
  why: string;
}
export interface SacredD {
  god: string;
  color: number;
  sign: { strokes: { p: Pt[]; soft: boolean }[]; fold: number; ring: boolean; why: string };
  idols: Idol[];
  /** Said instead, where pictures are forbidden. */ none: string;
  book: { title: string; means: string; lines: string[]; where: string; kept: string } | null;
}
const PICTURE_OF: Partial<Record<AuthKey, Concept>> = {
  sea: 'sea',
  storm: 'wind',
  river: 'river',
  mountain: 'hill',
  fire: 'fire',
  forest: 'forest',
  frost: 'winter',
  sand: 'sun',
  sky: 'star',
  harvest: 'grain',
  beasts: 'wolf',
  war: 'war',
  law: 'bridge',
  love: 'mother',
  trade: 'market',
  craft: 'iron',
  lore: 'old',
  dream: 'moon',
  death: 'black',
  sickness: 'red',
  crowns: 'king',
  hoard: 'gold',
  mana: 'star',
  moon: 'moon',
  wind: 'wind',
  hearth: 'fire',
  swarm: 'grain',
  void: 'black',
  making: 'new',
};
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
function signOf(w: World, r: Religion): SacredD['sign'] {
  const g = w.pan?.of[r.id] ? w.pan.gods[w.pan.of[r.id] - 1] : null;
  const m = w.m;
  const at = r.holy >= 0 ? r.holy : w.cultures[r.cul].home;
  const auth = g?.auth?.[0]?.k;
  const land: Concept = m.coast[at]
    ? 'sea'
    : m.flux[at] > 40
      ? 'river'
      : m.biome[at] === B.Mountain
        ? 'hill'
        : m.biome[at] === B.Desert
          ? 'sun'
          : m.trees[at] > 0.5
            ? 'forest'
            : 'grain';
  const c = (auth && PICTURE_OF[auth]) || land;
  const fold = [1, 2, 3, 4, 6][hash(w.cfg.seed, r.id, 611) % 5];
  const shows = SHOWS[c];
  return {
    strokes: PICTURES[CONCEPTS.indexOf(c)],
    fold,
    ring: hash(w.cfg.seed, r.id, 612) % 3 === 0,
    why: `${capital(shows)}${fold > 1 ? `, ${['', '', 'twice', 'three times', 'four times', '', 'six times'][fold]} round one point` : ''}. ${auth && PICTURE_OF[auth] ? `It is there because ${g!.name} is a god of ${AUTHORITIES[auth].name}` : 'It is what the first believers saw from the door'}`,
  };
}
/** A god as the people of one place carve it. */
export function idolAt(w: World, r: Religion, cell: number, at: string, y: number): Idol {
  const m = w.m;
  const b = m.biome[cell];
  const pick = <T>(a: T[], k: number): T => a[hash(cell, r.id, k) % a.length];
  const stone = m.nat?.matter.find(x => x.kind === 'stone');
  const tree = plantsOf(w).find(
    p => p.biomes.includes(b) && (p.form === 'tree' || p.form === 'fir' || p.form === 'palm'),
  );
  const metal = know(w, cell, TK.bronze);
  const rich = metal && w.pop[cell] > 40 && hash(cell, r.id, 5) % 3 === 0;
  const near = beastsOf(w).filter(x => x.biomes.includes(b) && !x.monster);
  const x = near.length ? pick(near, 1) : null;
  const z =
    near.length > 1
      ? pick(
          near.filter(q => q !== x),
          2,
        )
      : x;
  const [of, color] = rich
    ? ['bronze', 0xb07a3c]
    : m.rough[cell] > 0.45 && stone
      ? [stone.name.toLowerCase(), stone.color]
      : tree && m.trees[cell] > 0.3
        ? [`the wood of the ${tree.name.toLowerCase()}`, 0x8a5f3a]
        : b === B.Tundra || b === B.Ice
          ? ['bone', 0xe6dcc4]
          : ['baked clay', 0xb8694a];
  const parts: string[] = [];
  if (x && x.body.horn !== 'none') {
    parts.push(`the ${x.body.horn === 'tusk' ? 'tusks' : 'horns'} of the ${x.name.toLowerCase()}`);
  }
  if (z?.body.wings) parts.push(`the wings of the ${z.name.toLowerCase()}`);
  else if (z && z.body.ears > 0.1 && !parts.length) parts.push(`the ears of the ${z.name.toLowerCase()}`);
  return {
    at,
    y,
    of: of as string,
    color: color as number,
    horn: x?.body.horn ?? 'none',
    wings: z?.body.wings ? 1 : 0,
    eyes: x?.body.eyes ?? 2,
    ears: z?.body.ears ?? 0.2,
    snout: x?.body.snout ?? 0,
    arms: pick([2, 2, 2, 4, 6], 3),
    tall: pick([1, 0.8, 1.2, 0.65], 4),
    fish: !!m.coast[cell] && hash(cell, r.id, 6) % 2 === 0,
    why: `${capital(of as string)}, because ${rich ? 'there was money' : 'that is what there is'}. ${parts.length ? `It has ${parts.join(' and ')}, which nobody there had to imagine` : 'The face was left for somebody better to finish'}`,
  };
}
export function sacred(w: World, id: number): SacredD | null {
  const r = w.religions[id];
  if (!r) return null;
  const teach = r.teach ?? [];
  const bans = teach.includes('noimage');
  const towns = w.cities
    .filter(t => t && !t.dead && w.rel[t.cell] === id)
    .sort((a, b) => b.pop - a.pop || a.id - b.id);
  const picked: typeof towns = [];
  for (const t of towns) {
    if (picked.length < 3 && !picked.some(q => w.m.biome[q.cell] === w.m.biome[t.cell])) picked.push(t);
  }
  const at = r.holy >= 0 ? r.holy : w.cultures[r.cul].home;
  const scribe = towns.find(t => know(w, t.cell, TK.writing));
  const lang = w.cultures[r.cul].lang;
  const myth = mythFor(w, id);
  const first = myth?.story[0]?.split('. ')[0]?.replace(/\.$/, '');
  const lines = [...(first ? [first] : []), ...teach.slice(0, 3).map(k => TEACHINGS[k].say)];
  const [n, a] = [hash(w.cfg.seed, id, 613), hash(w.cfg.seed, id, 614)];
  const kinds: [string, number][] = [
    ['The Sayings', 7001],
    ['The Long Answer', 7002],
    ['What Was Heard', 7003],
    ['The Count of Days', 7004],
    ['The Book of the Door', 7005],
    ['The Quiet Words', 7006],
  ];
  const [means, key] = kinds[n % kinds.length];
  const cell = scribe?.cell ?? at;
  const print = know(w, cell, TK.printing);
  return {
    god: r.god,
    color: r.color,
    sign: signOf(w, r),
    idols: bans
      ? []
      : (picked.length ? picked : []).map(t => idolAt(w, r, t.cell, V(t), Math.max(r.born, t.founded))),
    none: bans
      ? `${F(r)} forbids pictures, so there is an empty niche where a figure would be. People clean it every day`
      : '',
    book: scribe
      ? {
          title: cap(word(w.langs, lang, key, 2)),
          means,
          lines,
          where: V(scribe),
          kept: print
            ? 'It is printed, and nobody can lose it any more, or change it without being caught'
            : a % 2
              ? 'Every copy is made by hand, and no two agree about the commas'
              : 'There are few enough copies that each has a name',
        }
      : lines.length
        ? {
            title: '',
            means: '',
            lines,
            where: '',
            kept: 'Nobody can write yet. It is sung, and whoever forgets a line has to begin again',
          }
        : null,
  };
}
