// What a game mode bends for the sake of play. The story engine is meant to be true to life, so none of this is in the
// laws: a bend belongs to one mode, is set when that mode opens, and is absent everywhere else. The Sandbox, watching a
// world, and everything a writer would take a history from, know nothing of it. See handbook/vision.md.
import type { World } from './types';

export interface Bend {
  /** Read on the page of laws. */ says: string;
  /** Laws with other numbers, in the form of World.rules. The player's own changes go before them. */ laws: Record<string, number>;
  /** How much more worship moves a god whose share is small, and less one whose share is large. 0 is fair to life. */ underdog?: number;
  /** How many times as often somebody asks the player something. */ asks?: number;
}
export const BENDS = {
  pantheon: {
    says: 'In this game people change their faith sooner, more goes wrong that a god could mend, people pray for help more often, and a small god is heard better than a large one.',
    laws: { 'belief.odds': 1.35, 'calamities.odds': 1.4, 'skies.odds': 1.3, 'intrigue.odds': 1.25 },
    underdog: 0.5,
    asks: 1.8,
  },
} satisfies Record<string, Bend>;
export type BendKey = keyof typeof BENDS;
export const bendOf = (w: World): Bend | undefined => (w.bend ? BENDS[w.bend] : undefined);
/** Years to wait for the next question to the player, in a mode that likes to ask. */
export const soon = (w: World, years: number): number => Math.round(years / (bendOf(w)?.asks ?? 1));
/** How well a god of this share is heard, when the mode is kind to whoever is behind. */
export function heardAs(w: World, share: number, gods: number): number {
  const by = bendOf(w)?.underdog ?? 0;
  if (!by) return 1;
  // At an even share nothing changes. A god with nothing gets the whole help, a god with everything loses as much.
  const even = 1 / Math.max(1, gods);
  return share < even ? 1 + by * (1 - share / even) : 1 - (by * (share - even)) / (1 - even);
}
