// What a player can do in a world of fiction that fits how that world works. Each law of such a world offers its own moves,
// and says for each what can be picked. A move is a deed like any other: it is written down, and replayed.
import type { World } from '../types';

export interface Move {
  key: string;
  name: string;
  /** What it does, and what may come of it. */ says: string;
  /** What it can be done to. Without this it needs no choice. */ picks?: [id: number, label: string][];
  /** What the player is asked to pick. */ ask?: string;
  /** Does it. Gives back why it could not, or nothing. */ does: (w: World, id: number) => string;
}
/** A realm by its bare name, for a list to pick from. */
export const realmPicks = (w: World, but = 0): [number, string][] =>
  w.alive
    .filter(id => id !== but)
    .map(id => w.pol[id])
    .sort((a, b) => b.pop - a.pop || a.id - b.id)
    .slice(0, 40)
    .map(p => [p.id, p.name]);
