// Finds the moves of today's world and does one of them.
import { index } from '../core';
import type { World } from '../types';
import type { Move } from './moves';
import { pathMoves } from './paths';
import { shadowMoves } from './shadow';
import { streamMoves } from './stream';

/** Everything the player can do here that would make no sense in another world. */
export const movesOf = (w: World): Move[] => [...shadowMoves(w), ...pathMoves(w), ...streamMoves(w)];
/** Does a move. Gives back why it could not be done, or nothing. */
export function makeMove(w: World, key: string, id: number): string {
  index(w);
  const move = movesOf(w).find(m => m.key === key);
  if (!move) return 'That cannot be done here today.';
  if (move.picks && !move.picks.some(p => p[0] === id)) return 'Somebody or something else has to be picked for that.';
  return move.does(w, id);
}
