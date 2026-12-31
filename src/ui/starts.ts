// The ways to play, as a list. The title page and the world builder both make their buttons from it, so a new way to play
// is one more entry here.
import { SAY } from '../words/screen';
import { E, makeSave, store } from './engine';
import { WORLDS } from '../sim/laws';
import type { Mode, Save } from '../protocol';
import type { MapConfig, Shape } from '../sim/terrain';

/** How strong and how clever the rival gods are. Clever ones think with minds from sim/minds.ts. */
export const RIVALS: Record<string, { name: string; hard: number; wise?: boolean }> = {
  gentle: { name: 'Gentle', hard: 0.8 },
  fair: { name: 'Fair', hard: 1.1 },
  clever: { name: 'Clever', hard: 0.9, wise: true },
  cruel: { name: 'Cruel', hard: 1.5 },
  both: { name: 'Clever and cruel', hard: 1.6, wise: true },
};
/** When a sandbox opens. */
export const BEGINNINGS = [
  { year: 0, name: 'At the first fields' },
  { year: 400, name: 'With the first kingdoms' },
  { year: 1000, name: 'In an age of many realms' },
];
/** What the player chose about the game rather than about the world. */
export interface Choices {
  from: number;
  rivals: string;
  /** A set of sandbox laws from sim/laws.ts. */ laws: string;
}
export const USUAL: Choices = { from: 400, rivals: 'fair', laws: 'nature' };

export interface Start {
  key: string;
  mode: Mode;
  name: string;
  /** A few words, read when the page is drawn. */ note: () => string;
  /** Looks: 'wide' takes the whole row, 'alt' is red. */ look?: 'wide' | 'alt';
  /** Changes the world itself. */ world?: (cfg: MapConfig) => MapConfig;
  /** Adds to the save what this way to play needs. */ prepare?: (c: Choices) => Partial<Save>;
}
const rivals = (c: Choices): Partial<Save> => ({ hard: RIVALS[c.rivals].hard, wise: RIVALS[c.rivals].wise });
const sandbox = (c: Choices): Partial<Save> => ({
  year: c.from,
  acts: WORLDS.find(q => q.key === c.laws)!.set.flatMap((v, i) =>
    v === 3 ? [] : [{ y: 1, k: 'law' as const, c: i * 10 + v }],
  ),
});
export const STARTS: Start[] = [
  {
    key: 'pantheon',
    mode: 'pantheon',
    name: SAY.pantheon,
    note: () =>
      'Four gods, one world. Choose a people, live on their worship, and win three in five souls before your rivals do.',
    look: 'wide',
    prepare: rivals,
  },
  {
    key: 'sandbox',
    mode: 'sandbox',
    name: SAY.sandbox,
    note: () => 'Every power, no price. Rewind time and try again.',
    prepare: sandbox,
  },
  {
    key: 'after',
    mode: 'sandbox',
    name: SAY.afterTheEnd,
    note: () =>
      'Somebody had this world before. Their towns are ruins, their ground is poisoned, and some of their doors are still shut.',
    world: cfg => ({ ...cfg, make: { ...cfg.make, ashes: cfg.make?.ashes ?? 1.4 } }),
  },
  {
    key: 'among',
    mode: 'gods',
    name: 'Among the gods',
    note: () =>
      'No gods at first. They rise from beasts, graves, storms and rivers that people prayed to. Become one, pay your way, and steal what makes the others gods.',
    prepare: c => ({ ...rivals(c), year: 0, fair: true }),
  },
  {
    key: 'heaven',
    mode: 'gods',
    name: 'Pantheon sandbox',
    note: () =>
      'The same heaven, and you are above it. Raise gods, set them on each other, or cast them down.',
    prepare: c => ({ ...rivals(c), year: c.from }),
  },
  {
    key: 'oracle',
    mode: 'oracle',
    name: 'The Oracle',
    note: () =>
      `Speak prophecies, then bend history until they come true. ${store.best() > 0 ? `Your best is ${store.best()} renown.` : 'Eight chapters, three candles.'}`,
    look: 'alt',
  },
];
/** Opens a world in one of the ways to play. */
export function begin(s: Start, cfg: MapConfig, c: Choices) {
  E.start({ v: 1, cfg: s.world?.(cfg) ?? cfg, acts: [], year: 0, mode: s.mode, ...s.prepare?.(c) }, 'play');
}

/** Kinds of world that are one press away. The first ones are natures, the last is a place. */
export const setupOf = (
  seed: number,
  shape: Shape,
  size: number,
  nature: string,
  off: number,
): MapConfig => ({
  ...makeSave(seed, shape, size, 'sandbox').cfg,
  ...(nature ? { nature: nature as MapConfig['nature'] } : {}),
  ...(off ? { off } : {}),
});
/** A seed may be a number or any words. */
export function seedOf(text: string): number {
  const n = Number(text);
  if (Number.isFinite(n) && text.trim()) return Math.abs(Math.floor(n)) >>> 0;
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
export const anySeed = () => String(Math.floor(Math.random() * 1e6));
