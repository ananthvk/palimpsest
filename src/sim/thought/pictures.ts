// What people think the world looks like. The same list serves for what holds up a flat world, where one of them is true.
import { hash } from '../rng';
import type { World } from '../types';

export type PictureKey =
  | 'raft'
  | 'tent'
  | 'bowl'
  | 'tree'
  | 'beast'
  | 'egg'
  | 'ring'
  | 'pillars'
  | 'hand'
  | 'loom'
  | 'stair'
  | 'falling';
/** What the home of a people is like, for choosing a picture it would think of. */
interface Home {
  coast: boolean;
  trees: number;
  grass: number;
  high: number;
  river: boolean;
  cold: boolean;
}
interface Picture {
  /** How well it suits a home. 0 means never. */ suits: (h: Home) => number;
  /** Said as a belief, after "The world is". `it` is a beast or the like. */ say: (it: string) => string;
  /** Can it be the truth of a flat world, and what is felt above when it moves. */ stirs?: (
    it: string,
  ) => string;
}
export const PICTURES: Record<PictureKey, Picture> = {
  raft: {
    suits: h => (h.coast ? 3 : 0),
    say: () => 'a raft of land on a sea with no floor',
    stirs: () => 'The raft under the world grinds against something',
  },
  tent: { suits: h => 3 * h.grass, say: () => 'a floor of grass, and the sky is a tent held up by one pole' },
  bowl: { suits: h => (h.river ? 2 : 0.4), say: () => 'a bowl, which is why the water stays in it' },
  tree: {
    suits: h => 3 * h.trees,
    say: () => 'one leaf on a tree, and there are other leaves',
    stirs: () => 'A wind moves the tree that holds the world',
  },
  beast: {
    suits: () => 1.2,
    say: it => `carried on the back of ${it}`,
    stirs: it => `${it[0].toUpperCase()}${it.slice(1)} under the world shifts its weight`,
  },
  egg: { suits: () => 0.5, say: () => 'the yolk of an egg, and the sky is the shell' },
  ring: { suits: h => 3 * h.high, say: () => 'a valley, and the mountains round the edge hold up the sky' },
  pillars: {
    suits: h => 0.4 + h.high,
    say: () => 'a slab on four pillars, and nobody asks about the floor',
    stirs: () => 'One of the pillars of the world settles',
  },
  hand: {
    suits: () => 0.6,
    say: it => `lying in the open hand of ${it}`,
    stirs: () => 'The hand that holds the world grows tired and flexes',
  },
  loom: {
    suits: h => 0.8 * h.grass,
    say: () => 'a cloth still on the loom, and the far end is not woven yet',
  },
  stair: {
    suits: h => (h.cold ? 1.5 : 0.2),
    say: () => 'the middle step of a stair. It is colder further down',
  },
  falling: {
    suits: () => 0.15,
    say: () => 'falling, and has been for so long that nobody notices',
    stirs: () => 'The world falls past something, and it is close',
  },
};
const KEYS = Object.keys(PICTURES) as PictureKey[];
const HUGE = ['blind', 'sleeping', 'patient', 'moss grown', 'three eyed', 'grey', 'singing', 'half drowned'];
const BEASTS = ['ox', 'boar', 'bear', 'mole', 'toad', 'badger', 'ram', 'hound'];
const wild = (a: number, b: number) =>
  `a ${HUGE[hash(a, b, 31) % HUGE.length]} ${BEASTS[hash(a, b, 32) % BEASTS.length]}`;

/** The picture a people grew up with. It follows from its first home and never changes. What it believes of it does. */
export function pictureOf(w: World, cul: number): { key: PictureKey; say: string } {
  const m = w.m;
  const i = w.cultures[cul].home;
  const home: Home = {
    coast: m.coast[i] > 0,
    trees: m.trees[i],
    grass: m.graze[i],
    high: Math.max(0, m.elev[i]),
    river: m.flux[i] > 14,
    cold: m.temp[i] < 0.35,
  };
  const all = KEYS.map(k => PICTURES[k].suits(home));
  let at = ((hash(w.cfg.seed, cul, 77) % 1000) / 1000) * all.reduce((s, x) => s + x, 0);
  let key = KEYS[0];
  for (let k = 0; k < KEYS.length; k++) {
    key = KEYS[k];
    at -= all[k];
    if (at <= 0) break;
  }
  const god = w.religions.find(r => r?.cul === cul)?.god ?? 'someone';
  return { key, say: PICTURES[key].say(key === 'hand' ? god : wild(w.cfg.seed, cul)) };
}
/** What really holds up a flat world. Decided by the seed. Round worlds need nothing. */
export function carrierOf(w: World): { key: PictureKey; it: string; say: string } | null {
  if (w.m.round) return null;
  const can = KEYS.filter(k => PICTURES[k].stirs);
  const weight = (k: PictureKey) => (k === 'beast' ? 4 : 1);
  let at = hash(w.cfg.seed, 5, 78) % can.reduce((s, k) => s + weight(k), 0);
  const key = can.find(k => (at -= weight(k)) < 0) ?? 'beast';
  const it = key === 'hand' ? 'someone who has not been introduced' : wild(w.cfg.seed, 0);
  return { key, it, say: PICTURES[key].say(it) };
}
