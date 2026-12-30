// Worlds of fiction. Each is one file of data and one line in this list: take out both and the world is gone. They are
// unofficial, made by people who like the books, and every sentence in them was written for this game.
import type { MapConfig } from '../terrain';
import type { Pack, Speech } from './pack';
import { MIDDLE_EARTH } from './middle-earth';
import { MYSTERIES } from './mysteries';
import { OMNISCIENT } from './omniscient';

export const PACKS = {
  'middle-earth': MIDDLE_EARTH,
  mysteries: MYSTERIES,
  omniscient: OMNISCIENT,
} satisfies Record<string, Pack>;
export type FictionKey = keyof typeof PACKS;
export const FICTIONS = Object.keys(PACKS) as FictionKey[];
/** Said wherever these worlds are offered or explained. */
export const UNOFFICIAL =
  'An unofficial fan world. It is not made, endorsed or approved by the author, the publishers or anybody else who holds rights in the work.';

/** The pack that a world was opened from, or nothing. */
export const packOf = (c: Pick<MapConfig, 'fiction'>): Pack | undefined =>
  c.fiction && Object.hasOwn(PACKS, c.fiction) ? PACKS[c.fiction] : undefined;
/** Reads the setting from a link. */
export const cleanFiction = (x: unknown): FictionKey | undefined =>
  typeof x === 'string' && Object.hasOwn(PACKS, x) ? (x as FictionKey) : undefined;

const speeches: Record<string, Speech> = Object.assign(
  {},
  ...Object.values(PACKS).map((p: Pack) => p.speech ?? {}),
);
/** First names and town endings of a people of fiction. */
export const speechOf = (key: string): Speech | undefined =>
  Object.hasOwn(speeches, key) ? speeches[key] : undefined;

/** The settings that a new world of this pack begins with. The plan gives the map its proportions. */
export function openingOf(key: FictionKey): Partial<MapConfig> {
  return { fiction: key, ...PACKS[key].setup };
}
/** Map sizes by the proportions of the plan. */
export function sizeOf(key: FictionKey, size: number): { w: number; h: number } {
  const { width, height } = PACKS[key].land;
  const w = [126, 158, 196][size];
  return { w, h: Math.round((w * height) / width) };
}
