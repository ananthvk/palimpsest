// Questions the panels can ask the simulation, beyond the built-in ones in sim.worker.ts. Each system adds one line.
// The interface asks with E.ask<T>('name', ref). An answer is read off the world and must never change it.
import { cityHeight } from './heights';
import type { World } from '../sim/types';
import { cityNames, peopleNames, realmNames } from './names';
export type Answer = (w: World, ref: number) => unknown;
export const ANSWERS: Record<string, Answer> = {
  realmNames,
  cityHeight,
  cityNames,
  peopleNames,
};
